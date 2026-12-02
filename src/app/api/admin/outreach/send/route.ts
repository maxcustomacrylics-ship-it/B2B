import { NextResponse } from "next/server";
import { Resend } from "resend";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Send an outreach email through the site's own Resend account.
 *
 * Why this exists: the production Resend key only lives in Vercel's
 * environment. Without this endpoint, sending outreach would mean either
 * copying that key onto a developer machine or asking the site owner to send
 * every message by hand. This keeps the credential where it belongs — on the
 * server that already has it — and lets `scripts/send-outreach.mjs` drive the
 * send from the reviewed copy in `SEO-Management/backlink-outreach-*.md`.
 *
 * It is admin-gated, exactly like every other write route under /api/admin.
 * The guard rails below keep it from becoming an open relay:
 *
 *   - no recipient on our own domain (no mail loops to ourselves),
 *   - a hard cap on recipients per message,
 *   - a subject and a body are both required.
 *
 * Every send is recorded in Resend's own account, readable through
 * /api/admin/diag/mail (recentSends).
 */
const FROM = "Max Custom Acrylics <info@maxcustomacrylics.com>";
const REPLY_TO = "info@maxcustomacrylics.com";
const MAX_RECIPIENTS = 10;
const OWN_DOMAIN = /@maxcustomacrylics\.com>$/i;

/**
 * GET ?id=<resend-email-id> — the delivery record for one send.
 *
 * Needed because "bounced" on its own does not say why. A recipient that
 * does not exist, a recipient that refuses our sending IP, and a recipient
 * that rejects the content all surface as `bounced`, and each one needs a
 * different response (fix the address, change the channel, change the copy).
 */
export async function GET(request: Request) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "RESEND_API_KEY is not set in this environment." },
      { status: 503 },
    );
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id is required." }, { status: 400 });
  }

  const resend = new Resend(apiKey);
  const res = await resend.emails.get(id);
  if (res?.error) {
    return NextResponse.json(
      { ok: false, error: res.error.message ?? String(res.error) },
      { status: 502 },
    );
  }
  return NextResponse.json({ ok: true, email: res?.data ?? null });
}

export async function POST(request: Request) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "RESEND_API_KEY is not set in this environment." },
      { status: 503 },
    );
  }

  let payload: { to?: unknown; subject?: unknown; text?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON." }, { status: 400 });
  }

  const to = Array.isArray(payload.to) ? payload.to : [payload.to];
  const recipients = to.filter(
    (v): v is string => typeof v === "string" && v.includes("@"),
  );
  const subject = typeof payload.subject === "string" ? payload.subject.trim() : "";
  const text = typeof payload.text === "string" ? payload.text.trim() : "";

  if (!recipients.length) {
    return NextResponse.json({ error: "No valid recipient." }, { status: 400 });
  }
  if (recipients.length > MAX_RECIPIENTS) {
    return NextResponse.json(
      { error: `Too many recipients (max ${MAX_RECIPIENTS}).` },
      { status: 400 },
    );
  }
  if (OWN_DOMAIN.test(recipients.join(" "))) {
    return NextResponse.json(
      { error: "Refusing to send to our own domain." },
      { status: 400 },
    );
  }
  if (!subject || !text) {
    return NextResponse.json(
      { error: "Both subject and text are required." },
      { status: 400 },
    );
  }

  const resend = new Resend(apiKey);
  try {
    const result = await resend.emails.send({
      from: FROM,
      to: recipients,
      replyTo: REPLY_TO,
      subject,
      text,
    });
    if (result.error) {
      return NextResponse.json(
        { ok: false, error: result.error.message ?? String(result.error) },
        { status: 502 },
      );
    }
    return NextResponse.json({
      ok: true,
      id: result.data?.id ?? null,
      to: recipients,
      subject,
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : String(e) },
      { status: 502 },
    );
  }
}
