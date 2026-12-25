import "server-only";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  createSignedUrl,
  uploadPrivateFile,
  ENQUIRY_BUCKET,
} from "@/lib/storage";

/**
 * Durable enquiry store.
 *
 * The site's only copy of an enquiry used to be an email to
 * info@maxcustomacrylics.com. That address could not receive mail: the
 * domain published no MX record, so every delivery attempt was discarded by
 * the receiving side. A form that depends on mail delivery therefore lost
 * every enquiry it accepted.
 *
 * (Planned fix: publish an MX record for the apex — Resend inbound routing
 * forwarding to the real mailbox — so the displayed address also accepts
 * mail. Until that lands, the displayed address stays info@maxcustomacrylics.com
 * and notifications are delivered to maxcustomacrylics@gmail.com instead.
 * The store still persists first and reports the mail outcome separately,
 * because "the enquiry is safe" and "the notification was delivered" are
 * different facts and only one of them should decide whether a lead survives.)
 *
 * This module persists the enquiry in the database *before* the mail attempt
 * and reports the mail outcome back onto the stored row. The enquiry is then
 * visible in the admin area whether or not the email was delivered.
 *
 * Two backends, in order of preference:
 *   1. Supabase `enquiries` table (service-role client, bypasses RLS).
 *   2. A local append-only JSONL file, used when the table does not exist
 *      yet or the database is unreachable. On Vercel this lives in /tmp and
 *      is therefore only a stopgap until the table is created — but it is
 *      still better than dropping the enquiry.
 */

export { ENQUIRY_BUCKET };

export type EnquirySource = "contact" | "quote";

export type EnquiryInput = {
  source: EnquirySource;
  name: string;
  email: string;
  company?: string;
  phone?: string;
  message?: string;
  productInterest?: string;
  productSlug?: string;
  specs?: Record<string, string>;
  quote?: Record<string, unknown>;
  /** Raw file bytes of an attached drawing, if any (legacy server-side upload path). */
  drawing?: { name: string; type: string; buffer: Buffer } | null;
  /** Storage path of a file already uploaded directly to the private bucket by the browser. */
  drawingPath?: string;
  /** Original file name for a browser-uploaded drawing. */
  drawingName?: string;
};

export type Enquiry = {
  id: number | null;
  /**
   * Stable identifier for rows that live in the local JSONL file (the
   * fallback used before the `enquiries` table exists). Supabase rows are
   * addressed by `id`; local rows have no database id, so they get a random
   * key instead — without it the admin UI cannot address them at all and
   * the "mark handled" action silently does nothing.
   */
  localKey: string | null;
  source: EnquirySource;
  name: string;
  email: string;
  company: string;
  phone: string;
  message: string;
  productInterest: string;
  productSlug: string;
  specs: Record<string, string>;
  quote: Record<string, unknown>;
  drawingName: string;
  /** Storage path of the drawing (private bucket). */
  drawingPath: string;
  /** Time-limited URL the admin can open. */
  drawingUrl: string | null;
  emailDelivered: boolean;
  emailError: string;
  status: "new" | "read" | "handled";
  createdAt: string;
  /** Where the row physically lives. */
  storedIn: "supabase" | "file";
};

const DATA_DIR = process.env.VERCEL
  ? "/tmp/data"
  : path.join(process.cwd(), "src", "data");
const LOCAL_FILE = path.join(DATA_DIR, "enquiries.jsonl");

// ─── local file fallback ───

function ensureDir(dir: string): void {
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  } catch (e) {
    console.error("[enquiries] could not create data dir:", e);
  }
}

function appendLocal(enquiry: Enquiry): void {
  try {
    ensureDir(DATA_DIR);
    const line = JSON.stringify({
      id: enquiry.id,
      localKey: enquiry.localKey,
      source: enquiry.source,
      name: enquiry.name,
      email: enquiry.email,
      company: enquiry.company,
      phone: enquiry.phone,
      message: enquiry.message,
      productInterest: enquiry.productInterest,
      productSlug: enquiry.productSlug,
      specs: enquiry.specs,
      quote: enquiry.quote,
      drawingName: enquiry.drawingName,
      drawingPath: enquiry.drawingPath,
      emailDelivered: enquiry.emailDelivered,
      emailError: enquiry.emailError,
      status: enquiry.status,
      createdAt: enquiry.createdAt,
    });
    fs.appendFileSync(LOCAL_FILE, line + "\n", "utf-8");
  } catch (e) {
    console.error("[enquiries] could not append to local store:", e);
  }
}

/**
 * Record a deletion in the append-only local log.
 *
 * The local file is a log, not a table, so a delete cannot remove a line.
 * Instead a tombstone is appended and the reader skips every row whose key
 * has a tombstone.
 */
function appendTombstone(enquiry: Enquiry): void {
  try {
    ensureDir(DATA_DIR);
    const line = JSON.stringify({
      deleted: true,
      localKey: enquiry.localKey,
      id: enquiry.id,
      deletedAt: new Date().toISOString(),
    });
    fs.appendFileSync(LOCAL_FILE, line + "\n", "utf-8");
  } catch (e) {
    console.error("[enquiries] could not append tombstone:", e);
  }
}

function readLocal(): Enquiry[] {
  try {
    if (!fs.existsSync(LOCAL_FILE)) return [];
    const parsed = fs
      .readFileSync(LOCAL_FILE, "utf-8")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        try {
          return JSON.parse(l) as Enquiry & { deleted?: boolean };
        } catch {
          return null;
        }
      })
      .filter(Boolean) as (Enquiry & { deleted?: boolean })[];

    // Tombstones come last in the log, so collect them first and drop every
    // row they cover.
    const deleted = new Set<string>();
    for (const row of parsed) {
      if (!row.deleted) continue;
      if (row.localKey) deleted.add(`local:${row.localKey}`);
      else if (row.id !== null && row.id !== undefined)
        deleted.add(`id:${row.id}`);
    }

    const rows = parsed.filter((r) => {
      if (r.deleted) return false;
      const key = r.localKey
        ? `local:${r.localKey}`
        : r.id !== null && r.id !== undefined
          ? `id:${r.id}`
          : `key:${r.createdAt}:${r.email}`;
      return !deleted.has(key);
    });

    // Rows written before local keys existed get a deterministic one derived
    // from their timestamp and email, so they stay addressable.
    return rows.map((r) => ({
      ...r,
      localKey:
        r.localKey ||
        `legacy-${r.createdAt}-${r.email}`.replace(/[^a-zA-Z0-9._@-]/g, "_"),
      storedIn: "file" as const,
    }));
  } catch (e) {
    console.error("[enquiries] could not read local store:", e);
    return [];
  }
}

// ─── row mapping ───

function fromRow(row: Record<string, unknown>): Enquiry {
  return {
    id: typeof row.id === "number" ? row.id : Number(row.id ?? 0) || null,
    localKey: row.localKey ? String(row.localKey) : null,
    source: (row.source as EnquirySource) || "contact",
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    company: String(row.company ?? ""),
    phone: String(row.phone ?? ""),
    message: String(row.message ?? ""),
    productInterest: String(row.product_interest ?? ""),
    productSlug: String(row.product_slug ?? ""),
    specs: (row.specs as Record<string, string>) || {},
    quote: (row.quote as Record<string, unknown>) || {},
    drawingName: String(row.drawing_name ?? ""),
    drawingPath: String(row.drawing_path ?? ""),
    drawingUrl: null,
    emailDelivered: row.email_delivered === true,
    emailError: String(row.email_error ?? ""),
    status: (row.status as Enquiry["status"]) || "new",
    createdAt: String(row.created_at ?? new Date().toISOString()),
    storedIn: "supabase",
  };
}

// ─── public API ───

/**
 * Persist an enquiry. Never throws — a failure here is reported through the
 * return value so the caller can decide whether the visitor should be told
 * the enquiry was lost.
 */
export async function saveEnquiry(input: EnquiryInput): Promise<Enquiry> {
  const createdAt = new Date().toISOString();

  // Prefer the path of a file the browser already uploaded directly to
  // Supabase Storage (signed upload URL). Fall back to the legacy server-side
  // upload path when raw bytes are supplied.
  let drawingPath = input.drawingPath || "";
  let drawingName = drawingPath ? input.drawingName || "drawing" : "";
  if (!drawingPath && input.drawing && input.drawing.buffer.length > 0) {
    const safeName = input.drawing.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    drawingName = input.drawing.name;
    const path = `${createdAt.slice(0, 10)}/${Date.now()}-${safeName}`;
    const uploaded = await uploadPrivateFile(
      ENQUIRY_BUCKET,
      path,
      input.drawing.buffer,
      input.drawing.type || "application/octet-stream",
    );
    if (uploaded) {
      drawingPath = uploaded;
    } else {
      console.error("[enquiries] drawing could not be stored");
    }
  }

  const enquiry: Enquiry = {
    id: null,
    localKey: null,
    source: input.source,
    name: input.name,
    email: input.email,
    company: input.company || "",
    phone: input.phone || "",
    message: input.message || "",
    productInterest: input.productInterest || "",
    productSlug: input.productSlug || "",
    specs: input.specs || {},
    quote: input.quote || {},
    drawingName,
    drawingPath,
    drawingUrl: null,
    emailDelivered: false,
    emailError: "",
    status: "new",
    createdAt,
    storedIn: "file",
  };

  const sb = getSupabaseAdmin();
  if (sb) {
    try {
      const { data, error } = await sb
        .from("enquiries")
        .insert({
          source: enquiry.source,
          name: enquiry.name,
          email: enquiry.email,
          company: enquiry.company,
          phone: enquiry.phone,
          message: enquiry.message,
          product_interest: enquiry.productInterest,
          product_slug: enquiry.productSlug,
          specs: enquiry.specs,
          quote: enquiry.quote,
          drawing_name: enquiry.drawingName,
          drawing_path: enquiry.drawingPath,
          email_delivered: false,
          email_error: "",
          status: "new",
          created_at: createdAt,
        })
        .select("id")
        .single();

      if (!error && data) {
        enquiry.id = data.id as number;
        enquiry.storedIn = "supabase";
        return enquiry;
      }
      // "relation does not exist" — the table has not been created yet.
      console.error(
        "[enquiries] Supabase insert failed:",
        error?.message || "unknown error",
      );
    } catch (e) {
      console.error("[enquiries] Supabase insert threw:", e);
    }
  }

  // Fallback: append to the local file. The row has no database id, so give
  // it a stable local key — that is the only handle the admin UI can use to
  // address it until the table exists.
  enquiry.localKey = randomUUID();
  appendLocal(enquiry);
  return enquiry;
}

/** Record the outcome of the mail attempt on the stored enquiry. */
export async function updateEnquiryDelivery(
  enquiry: Enquiry,
  delivered: boolean,
  error: string,
): Promise<void> {
  enquiry.emailDelivered = delivered;
  enquiry.emailError = error;

  if (enquiry.storedIn === "file" || enquiry.id === null) {
    // Local rows are append-only; append the update as a new line and let the
    // reader take the last entry per id.
    appendLocal(enquiry);
    return;
  }

  const sb = getSupabaseAdmin();
  if (!sb) return;
  try {
    await sb
      .from("enquiries")
      .update({ email_delivered: delivered, email_error: error })
      .eq("id", enquiry.id);
  } catch (e) {
    console.error("[enquiries] could not update delivery status:", e);
  }
}

/** All stored enquiries, newest first. */
export async function listEnquiries(): Promise<Enquiry[]> {
  const rows: Enquiry[] = [];
  const sb = getSupabaseAdmin();

  if (sb) {
    try {
      const { data, error } = await sb
        .from("enquiries")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      if (!error && Array.isArray(data)) {
        rows.push(...data.map((r) => fromRow(r as Record<string, unknown>)));
      } else if (error) {
        console.error("[enquiries] could not read Supabase:", error.message);
      }
    } catch (e) {
      console.error("[enquiries] could not read Supabase:", e);
    }
  }

  // Local fallback rows. A local row that was later updated appears twice
  // (append-only log); keep the last entry per key.
  const local = readLocal();
  const lastByKey = new Map<string, Enquiry>();
  for (const row of local) {
    const key = row.localKey
      ? `local:${row.localKey}`
      : row.id !== null
        ? `id:${row.id}`
        : `key:${row.createdAt}:${row.email}`;
    lastByKey.set(key, row);
  }
  const localRows = [...lastByKey.values()];

  // Merge, de-duplicating by id where a row exists in both stores.
  const merged = [...rows];
  for (const l of localRows) {
    if (l.id !== null && merged.some((r) => r.id === l.id)) {
      const idx = merged.findIndex((r) => r.id === l.id);
      merged[idx] = { ...merged[idx], ...l, storedIn: "supabase" };
    } else {
      merged.push(l);
    }
  }

  merged.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  // Sign the drawings so the admin can open them.
  for (const row of merged) {
    if (row.drawingPath) {
      row.drawingUrl = await createSignedUrl(ENQUIRY_BUCKET, row.drawingPath);
    }
  }

  return merged;
}

/**
 * Change the working status of an enquiry.
 *
 * `id` addresses a Supabase row; `localKey` addresses a row in the local
 * JSONL fallback (which has no database id).
 */
export async function setEnquiryStatus(
  id: number | null,
  localKey: string | null,
  status: Enquiry["status"],
): Promise<boolean> {
  if (id !== null && id !== undefined) {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { error } = await sb
          .from("enquiries")
          .update({ status })
          .eq("id", id);
        if (!error) return true;
        console.error("[enquiries] could not update status:", error.message);
      } catch (e) {
        console.error("[enquiries] could not update status:", e);
      }
    }
  }

  // Local store: append an updated copy (the log is append-only).
  if (localKey) {
    const local = readLocal();
    const target = local.find((r) => r.localKey === localKey);
    if (target) {
      target.status = status;
      appendLocal(target);
      return true;
    }
  }

  return false;
}

/**
 * Delete an enquiry.
 *
 * Supabase rows are removed from the table. Rows in the local JSONL fallback
 * are append-only, so a deletion is recorded as a tombstone line and the
 * reader skips tombstoned rows.
 */
export async function deleteEnquiry(
  id: number | null,
  localKey: string | null,
): Promise<boolean> {
  if (id !== null && id !== undefined) {
    const sb = getSupabaseAdmin();
    if (sb) {
      try {
        const { error } = await sb.from("enquiries").delete().eq("id", id);
        if (!error) return true;
        console.error("[enquiries] could not delete:", error.message);
      } catch (e) {
        console.error("[enquiries] could not delete:", e);
      }
    }
  }

  if (localKey) {
    const local = readLocal();
    const target = local.find((r) => r.localKey === localKey);
    if (target) {
      appendTombstone(target);
      return true;
    }
  }

  return false;
}
