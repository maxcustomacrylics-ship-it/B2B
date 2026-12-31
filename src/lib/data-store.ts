import "server-only";
import fs from "fs";
import path from "path";
import { getSupabase, getSupabaseAdmin, hasSupabase } from "@/lib/supabase";
import { cached, TAGS } from "@/lib/data-cache";
import { revalidateTag } from "next/cache";
import { BLOG_SLUG_RENAMES, PRODUCT_SLUG_RENAMES, pendingSlug } from "@/lib/slug-renames";
import { RETIRED_PRODUCT_SLUGS } from "@/lib/retired-products";
import { BLOG_TITLE_OVERRIDES } from "@/lib/blog-title-overrides";
import { applyBlogContentOverrides } from "@/lib/blog-content-overrides";
import type { Product, Service, CaseStudy, CaseDocument, BlogPost, Guide, Testimonial, PricingConfig } from "@/lib/types";

// ─── Seed data ───
import { products as seedProducts } from "@/data/products";
import { services as seedServices } from "@/data/services";
import { caseStudies as seedCaseStudies } from "@/data/cases";
import caseDetailsJson from "@/data/case-details.json";
import { blogPosts as seedBlogPosts } from "@/data/blogs";
import { seedGuides } from "@/data/guides";
import { testimonials as seedTestimonials } from "@/data/testimonials";
import defaultPricing from "@/data/pricing";

// ─── Config ───
// Vercel read-only FS: use /tmp; local dev: use src/data
const DATA_DIR = process.env.VERCEL ? "/tmp/data" : path.join(process.cwd(), "src", "data");
const MSG_DIR = process.env.VERCEL ? "/tmp/messages" : path.join(process.cwd(), "src", "messages");

/** Options accepted by the read functions the sitemap depends on. */
export type ReadOptions = { strict?: boolean };

/**
 * Refuse to hand seed data to a crawler.
 *
 * The seed catalogues exist so `next dev` works without a database. In
 * production they must never reach Google. On 2026-12-09 the sitemap was
 * generated entirely from this fallback — 35 seed products instead of the 125
 * live ones — which hid 85 product pages and 13 blog posts from the sitemap
 * and advertised 4 seed-only URLs that 404. Nothing failed loudly, because
 * every fallback here swallows its own error and the sitemap was being
 * statically baked at build time.
 *
 * Only the sitemap asks for strict reads. Page rendering keeps the fallback
 * on purpose: a visitor seeing a short catalogue during a database blip is a
 * better outcome than a 500 on every URL.
 */
function refuseSeedData(what: string): never {
  throw new Error(
    `[data-store] ${what}: the database read failed and no usable local mirror exists. ` +
      `Refusing to serve seed data to a crawler.`,
  );
}

// ─── Types ───
export type Settings = Record<string, string>;

/** Structured case content, keyed by case slug. See src/data/case-details.json. */
type CaseDetails = CaseDocument & { image?: string };
const caseDetails = caseDetailsJson as Record<string, CaseDetails>;

/**
 * A row of the `case_documents` table — the editable long-form content of
 * one project page, plus an optional uploaded hero image.
 */
type CaseDocRow = {
  slug: string;
  content: CaseDocument | null;
  image: string | null;
};

const defaultSettings: Settings = {
  companyName: "Max Custom Acrylics",
  phone: "+86 178-5692-9026",
  email: "info@maxcustomacrylics.com",
  address: "Room 403, Floor 4, Building 2, Phase 3 E-Commerce Industry Park, No. 1201 Wenshui Road, Shushan Economic Development Zone, Shushan District, Hefei, Anhui 230061, China",
  whatsapp: "8617856929026",
  businessHours: "Mon-Fri: 8:00 AM - 6:00 PM (CST)",
  heroHeadline: "Custom Acrylic Fabrication & Sourcing Solutions",
  heroSubheadline: "We help businesses develop custom acrylic products by connecting engineering expertise, qualified manufacturing partners and strict quality control into one reliable project workflow.",
  heroBadge: "Trusted by 200+ Businesses Worldwide",
  ctaTitle: "Ready to Start Your Custom Acrylic Project?",
  ctaSubtitle: "Get a free quote within 24 hours. No minimum order required.",
  ctaButton: "Request a Quote",
  sbTitle: "Small Batch? No Problem.",
  sbSub: "From one-piece prototypes to small production runs — no minimum order barriers, the same engineering and quality control. Sample fees are credited toward your first bulk order.",
  sb1Num: "1+", sb1Label: "Minimum Order Qty",
  sb2Num: "7", sb2Label: "Days Rapid Prototype",
  sb3Num: "10-18", sb3Label: "Days Batch Production",
  sb4Num: "24h", sb4Label: "Quote Response",
  sbCta: "Get Your Small-Batch Quote",
  isoCertNumber: "", isoCertValidUntil: "",
  heroImg1: "", heroImg2: "", heroImg3: "", heroImg4: "",
  whyChooseImg1: "", whyChooseImg2: "", whyChooseImg3: "", whyChooseImg4: "",
  whyChooseImg5: "", whyChooseImg6: "", whyChooseImg7: "", whyChooseImg8: "",
  factoryImg1: "", factoryImg2: "", factoryImg3: "", factoryImg4: "", factoryImg5: "",
  statYears: "15+", statArea: "1,000+", statCountries: "30+", statProducts: "200+",
  heroBtnPrimaryUrl: "/contact", heroBtnSecondaryUrl: "/products",
  factoryTitle: "How We Deliver Your Project", factoryDesc: "From initial inquiry to final delivery — a proven process backed by engineering review, quality inspection, and reliable logistics.",
  blogTitle: "Industry Insights", blogDesc: "Expert articles on acrylic manufacturing, material selection, and industry best practices.",
  rfqTitle: "Request a Free Quote", rfqDesc: "Tell us about your project and receive a detailed quotation within 24 hours. No minimum order — we handle prototypes to mass production.", rfqSuccess: "Thank you! We will get back to you within 24 hours.",
  catImg1: "", catImg2: "", catImg3: "", catImg4: "", catImg5: "", catImg6: "", catImg8: "", catImg9: "", catImg10: "", catImg11: "",
  capImg1: "", capImg2: "", capImg3: "", capImg4: "", capImg5: "",
};

const defaultPricingConfig: PricingConfig = defaultPricing;

// ─── Helpers ───
function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function snakeToCamel(record: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(record)) {
    // snake_case to camelCase
    const camel = k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    out[camel] = v;
  }
  return out;
}

/** Convert image column (old JSON array or new JSON object) to images + faq — for blog posts only */
function blogImageToArray(record: Record<string, unknown>): Record<string, unknown> {
  if ("image" in record) {
    const raw = record.image;
    delete record.image;
    if (typeof raw === "string" && raw.trim().startsWith("{")) {
      // New format: {"i":[...],"f":[...]}
      try {
        const parsed = JSON.parse(raw as string);
        (record as any).images = Array.isArray(parsed.i) ? parsed.i : [];
        (record as any).faq = Array.isArray(parsed.f) ? parsed.f : [];
      } catch { (record as any).images = []; (record as any).faq = []; }
    } else if (typeof raw === "string" && raw.trim().startsWith("[")) {
      // Old format: JSON array of image URLs
      try { (record as any).images = JSON.parse(raw as string); } catch { (record as any).images = raw ? [raw as string] : []; }
      (record as any).faq = [];
    } else if (typeof raw === "string" && raw.trim()) {
      (record as any).images = [raw as string];
      (record as any).faq = [];
    } else {
      (record as any).images = [];
      (record as any).faq = [];
    }
  }
  if (!(record as any).images) (record as any).images = [];
  if (!(record as any).faq) (record as any).faq = [];
  return record;
}

function camelToSnake(record: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(record)) {
    // camelCase to snake_case, skip app-level fields not in Supabase
    if (k === "createdAt" || k === "updatedAt" || k === "sort") continue;
    const snake = k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
    out[snake] = v;
  }
  return out;
}

/** Convert images + faq to image JSON — for blog posts only (Supabase uses text column) */
function blogImagesToSnake(record: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  let images: unknown = [];
  let faq: unknown = [];
  for (const [k, v] of Object.entries(record)) {
    if (k === "createdAt" || k === "updatedAt" || k === "sort") continue;
    if (k === "images") { images = v; continue; }
    if (k === "faq") { faq = v; continue; }
    const snake = k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
    out[snake] = v;
  }
  // Encode images + faq into single image column as {"i":[...],"f":[...]}
  out.image = JSON.stringify({ i: images, f: faq });
  return out;
}

// ═══════════════════════════════════════════
//  PRODUCTS
// ═══════════════════════════════════════════

async function readProducts(opts: ReadOptions = {}): Promise<Product[]> {
  // Try Supabase REST API first
  const supabaseUrl = SUPABASE_URL;
  const supabaseKey = SUPABASE_ANON_KEY;
  if (supabaseUrl && supabaseKey) {
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/products?select=*&order=id.desc`, {
        headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` },
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) {
          return (data.map((r: any) => snakeToCamel(r) as unknown as Product)).filter(
            (p: Product) => !RETIRED_PRODUCT_SLUGS.has(p.slug),
          );
        }
      }
    } catch {}
  }

  // A crawler is asking: the local mirror and the seed catalogue are both
  // development conveniences and neither reflects the live database.
  if (opts.strict) refuseSeedData("products");

  // Read local JSON (the retired-product filter also applies to this mirror,
  // see src/lib/retired-products.ts)
  const fp = path.join(DATA_DIR, "products.json");
  try {
    if (fs.existsSync(fp)) {
      const local = JSON.parse(fs.readFileSync(fp, "utf-8")) as Product[];
      return local.filter((p) => !RETIRED_PRODUCT_SLUGS.has(p.slug));
    }
  } catch {}

  return seedProducts.filter((p) => !RETIRED_PRODUCT_SLUGS.has(p.slug));
}

export const getProducts = cached(readProducts, "getProducts", TAGS.products);

async function readProductBySlug(slug: string): Promise<Product | undefined> {
  const all = await getProducts();
  // The route hands over the raw path segment, which is still percent-encoded.
  // Compare against both forms so a slug containing "&" or a space resolves.
  let decoded = slug;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    // Malformed escape sequence — fall back to the raw value.
  }
  const direct =
    all.find((p) => p.slug === slug) ||
    all.find((p) => p.slug === decoded) ||
    all.find((p) => encodeURIComponent(p.slug) === slug);
  if (direct) return direct;

  // The slug this record will carry once the Batch 2 / Batch 3 migration has
  // run. Until then the database still holds the old one, and the 301 that
  // points at the new slug would land on a 404.
  const legacy = pendingSlug(decoded, PRODUCT_SLUG_RENAMES) ?? pendingSlug(slug, PRODUCT_SLUG_RENAMES);
  if (!legacy) return undefined;
  return (
    all.find((p) => p.slug === legacy) ||
    all.find((p) => encodeURIComponent(p.slug) === legacy)
  );
}

export const getProductBySlug = cached(readProductBySlug, "getProductBySlug", TAGS.products);

export async function saveProducts(products: Product[]): Promise<void> {
  // Sync to Supabase: PATCH existing (by slug) → if not found, POST new
  await saveWithLocalMirror("products.json", products, () =>
    supabaseUpsert(
      "products",
      products.map((p) => camelToSnake(p as unknown as Record<string, unknown>)),
      "slug",
    ));

// The read cache has to be dropped here, or the admin panel
// would keep showing the old content until the time-based revalidation.
revalidateTag(TAGS.products);
}

/**
 * Update a single product in Supabase and the local JSON file.
 *
 * `saveProducts` rewrites every row, which turns a one-product edit into
 * 200+ HTTP requests and times out the serverless function once the
 * catalogue grows. This path touches only the row being changed.
 */
export async function saveProduct(product: Product): Promise<void> {
  ensureDir(DATA_DIR);
  const fp = path.join(DATA_DIR, "products.json");
  let all: Product[] = [];
  try {
    all = fs.existsSync(fp) ? JSON.parse(fs.readFileSync(fp, "utf-8")) : [];
  } catch (e) { console.error("[products] Local read failed:", e); }
  const idx = all.findIndex((p: Product) => p.slug === product.slug);
  if (idx >= 0) all[idx] = product;
  else all.push(product);

  await saveWithLocalMirror("products.json", all, () =>
    supabaseUpsert(
      "products",
      [camelToSnake(product as unknown as Record<string, unknown>)],
      "slug",
    ));

// The read cache has to be dropped here, or the admin panel
// would keep showing the old content until the time-based revalidation.
revalidateTag(TAGS.products);
}

// ═══════════════════════════════════════════
//  SHARED HELPERS
// ═══════════════════════════════════════════

const SUPABASE_URL = "https://xwchzipgujhughzngolj.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3Y2h6aXBndWpodWdoem5nb2xqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExNTM5NDMsImV4cCI6MjA5NjcyOTk0M30.JSAINuIET8-j_e_c8oxXNxP-cLxp60q2fwiXgOcXBZQ";

/**
 * Key used for WRITE operations against Supabase.
 *
 * Writes must never fall back to the public anon key — that key is embedded
 * in the client bundle, so anyone could otherwise write to the database
 * directly. Returns null when no service-role key is configured, which makes
 * the caller skip the sync instead of performing an unauthorised write.
 */
function getSupabaseWriteKey(): string | null {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || null;
}

/**
 * A Supabase service-role key is a JWT: three dot-separated base64url
 * segments. The header segment decodes to a JSON object starting with
 * {"alg":...,"typ":"JWT"}, so it always begins with "eyJ".
 */
function looksLikeServiceKey(key: string): boolean {
  if (!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key)) return false;
  return key.startsWith("eyJ");
}

/** Encode a value for safe use in a PostgREST query filter. */
function eqFilter(value: unknown): string {
  return encodeURIComponent(String(value));
}

function getSupabaseHeaders() {
  return { url: SUPABASE_URL, key: SUPABASE_ANON_KEY };
}

async function supabaseGet(table: string): Promise<any[] | null> {
  const h = getSupabaseHeaders();
  if (!h) return null;
  try {
    const res = await fetch(`${h.url}/rest/v1/${table}?select=*`, {
      headers: { apikey: h.key, Authorization: `Bearer ${h.key}` },
      cache: "no-store",
    });
    if (res.ok) return await res.json();
  } catch {}
  return null;
}

/**
 * The columns each table actually has, per supabase/schema.sql.
 *
 * PostgREST rejects an entire request if it names a column the table does
 * not have ("Could not find the 'sort' column of 'products'"). Several
 * records carry fields the table has no column for:
 *
 *   - `products` rows have `sort` (display order, used by the admin list)
 *   - `case_studies` rows pick up `client_type`, `sections`,
 *     `process_steps`, `spec_table`, `gallery`, `related_products`,
 *     `related_services`, `related_cases`, `word_count`, `meta_description`,
 *     `image_width` and `image_height` from src/data/case-details.json
 *
 * Those are deliberately kept in the repository (see mergeCaseDetails), so
 * the write path has to drop them rather than send them to the database.
 */
const TABLE_COLUMNS: Record<string, string[]> = {
  products: [
    "slug", "name", "category", "description", "long_description",
    "specs", "applications", "images", "featured",
    // Optional SEO fields (see SEO-Management/product-seo-fields-migration.sql).
    // Older rows have '' / [] defaults; the read path falls back to legacy
    // fields so the existing 116 products render exactly as before.
    "primary_keyword", "secondary_keywords", "long_tail_keywords",
    "search_intent", "target_customer", "main_application", "keyword_notes",
    "seo_title", "meta_description", "h1", "image_alt_override",
  ],
  services: ["slug", "title", "icon", "description", "long_description", "features"],
  case_studies: [
    "slug", "title", "client", "industry", "challenge", "solution",
    "results", "image", "featured",
  ],
  blog_posts: [
    "slug", "title", "excerpt", "content", "category", "author", "date", "image",
  ],
  testimonials: ["id", "name", "company", "role", "content", "rating"],
  case_documents: ["slug", "content", "image"],
};

/**
 * Keep only the columns the table has, and drop undefined values.
 *
 * `id` and `created_at` are server-managed: the slug-keyed tables assign
 * `id` on insert, and `created_at` keeps its original value on update.
 */
function toTableRow(
  table: string,
  row: Record<string, unknown>,
): Record<string, unknown> {
  const allowed = TABLE_COLUMNS[table];
  if (!allowed) return row;
  // SEO columns are optional. Before the migration runs they do not exist in
  // the database, so an empty SEO value must not be sent to PostgREST —
  // naming a missing column fails the whole request. Skip empty SEO values;
  // a filled value still fails loudly, which is the correct "run the
  // migration first" signal.
  const seoColumns = new Set([
    "primary_keyword", "secondary_keywords", "long_tail_keywords",
    "search_intent", "target_customer", "main_application", "keyword_notes",
    "seo_title", "meta_description", "h1", "image_alt_override",
  ]);
  const out: Record<string, unknown> = {};
  for (const col of allowed) {
    const value = row[col];
    if (value === undefined) continue;
    if (seoColumns.has(col)) {
      if (value === "" || value === null) continue;
      if (Array.isArray(value) && value.length === 0) continue;
      if (value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0) continue;
    }
    out[col] = value;
  }
  return out;
}

/**
 * Write the local JSON mirror and the database as one unit.
 *
 * The local file is written first so that a machine with no database
 * configured still works. If the database write then fails, the local file
 * is rolled back: otherwise the two copies drift apart, and the next read
 * (which prefers the database) shows content that was never saved.
 */
async function saveWithLocalMirror(
  fileName: string,
  data: unknown,
  writeDb: () => Promise<void>,
): Promise<void> {
  ensureDir(DATA_DIR);
  const fp = path.join(DATA_DIR, fileName);
  const previous = fs.existsSync(fp) ? fs.readFileSync(fp, "utf-8") : null;
  fs.writeFileSync(fp, JSON.stringify(data, null, 2), "utf-8");
  try {
    await writeDb();
  } catch (err) {
    try {
      if (previous === null) fs.rmSync(fp, { force: true });
      else fs.writeFileSync(fp, previous, "utf-8");
    } catch (e) {
      console.error(`[data-store] could not roll back ${fileName}:`, e);
    }
    throw err;
  }
}

/**
 * Thrown when a write to Supabase did not actually reach the database.
 *
 * The admin UI has to be able to tell the difference between "saved" and
 * "the request was accepted but nothing was written". Every write path
 * therefore fails loudly instead of logging to the server console and
 * returning success.
 */
export class SupabaseWriteError extends Error {
  readonly table: string;
  readonly status?: number;
  readonly detail?: string;

  constructor(table: string, message: string, status?: number, detail?: string) {
    super(message);
    this.name = "SupabaseWriteError";
    this.table = table;
    this.status = status;
    this.detail = detail;
  }
}

async function supabaseUpsert(
  table: string,
  rows: Record<string, unknown>[],
  conflictKey: string,
): Promise<void> {
  const url = SUPABASE_URL;
  const key = getSupabaseWriteKey();
  if (!key) {
    throw new SupabaseWriteError(
      table,
      "SUPABASE_SERVICE_ROLE_KEY is not set — the database was not written.",
    );
  }
  if (!looksLikeServiceKey(key)) {
    // The placeholder that shipped in .env.local is a 16-character Chinese
    // string. It is truthy, so it used to sail past the check above and then
    // blow up inside fetch() with "Cannot convert argument to a ByteString",
    // which says nothing about the cause. A service-role key is a JWT: three
    // dot-separated base64url segments.
    throw new SupabaseWriteError(
      table,
      "SUPABASE_SERVICE_ROLE_KEY does not look like a valid service-role key " +
        "(expected a JWT) — the database was not written. Set it in .env.local " +
        "and in the Vercel environment variables.",
    );
  }
  if (!url) {
    throw new SupabaseWriteError(table, "SUPABASE_URL is not set — the database was not written.");
  }

  for (const row of rows) {
    const r = { ...toTableRow(table, row), updated_at: new Date().toISOString() };
    const val = (r as any)[conflictKey];
    // Check if exists
    const check = await fetch(`${url}/rest/v1/${table}?${conflictKey}=eq.${eqFilter(val)}&select=${conflictKey}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!check.ok) {
      const detail = (await check.text()).slice(0, 300);
      throw new SupabaseWriteError(
        table,
        `Could not look up "${val}" in ${table}.`,
        check.status,
        detail,
      );
    }
    const data = await check.json();
    const method = data && Array.isArray(data) && data.length > 0 ? "PATCH" : "POST";
    const url_ =
      method === "PATCH"
        ? `${url}/rest/v1/${table}?${conflictKey}=eq.${eqFilter(val)}`
        : `${url}/rest/v1/${table}`;
    const res = await fetch(url_, {
      method,
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(r),
    });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      throw new SupabaseWriteError(
        table,
        method === "PATCH"
          ? `Could not update "${val}" in ${table}.`
          : `Could not insert "${val}" into ${table}.`,
        res.status,
        detail,
      );
    }
  }
}

// ═══════════════════════════════════════════
//  SERVICES
// ═══════════════════════════════════════════

async function readServices(): Promise<Service[]> {
  const supabase = await supabaseGet("services");
  if (supabase) return supabase.map((r) => snakeToCamel(r) as unknown as Service);
  const fp = path.join(DATA_DIR, "services.json");
  try { if (fs.existsSync(fp)) return JSON.parse(fs.readFileSync(fp, "utf-8")); } catch {}
  return seedServices;
}

export const getServices = cached(readServices, "getServices", TAGS.services);

export async function saveServices(services: Service[]): Promise<void> {
  await saveWithLocalMirror("services.json", services, () =>
    supabaseUpsert("services", services.map((s) => camelToSnake(s as unknown as Record<string, unknown>)), "slug"));

// The read cache has to be dropped here, or the admin panel
// would keep showing the old content until the time-based revalidation.
revalidateTag(TAGS.services);
}

// ═══════════════════════════════════════════
//  CASE STUDIES
// ═══════════════════════════════════════════

function readSeedCaseStudies(): CaseStudy[] {
  const fp = path.join(DATA_DIR, "cases.json");
  try { if (fs.existsSync(fp)) return JSON.parse(fs.readFileSync(fp, "utf-8")); } catch {}
  return seedCaseStudies;
}

async function readCaseStudies(opts: ReadOptions = {}): Promise<CaseStudy[]> {
  const supabase = await supabaseGet("case_studies");
  if (!supabase && opts.strict) refuseSeedData("case_studies");
  const list: CaseStudy[] = supabase
    ? supabase.map((r) => snakeToCamel(r) as unknown as CaseStudy)
    : readSeedCaseStudies();
  // Only the image is needed here: the listing pages show the hero, the full
  // document is fetched for the one page that is actually being rendered.
  const docImages = await getCaseDocImages();
  return list.map((c) => mergeCaseDetails(c, { slug: c.slug, content: null, image: docImages.get(c.slug) ?? null }));
}

export const getCaseStudies = cached(readCaseStudies, "getCaseStudies", TAGS.cases);

/**
 * Read rows from the `case_documents` table.
 *
 * Returns null when the table does not exist yet (the migration in
 * SEO-Management/case-documents-table.sql has not been run) so that callers
 * can fall back to the repository copy of the content.
 *
 * Until the table exists, every read is a 404 — one wasted round trip per
 * page that lists the projects. The "missing" state is therefore remembered
 * for a minute, so the site pays for one probe instead of one per page.
 * The window is short so that running the migration takes effect without a
 * redeploy.
 */
let caseDocsMissingUntil = 0;
const CASE_DOCS_PROBE_MS = 60_000;

async function supabaseGetCaseDocs(query: string): Promise<CaseDocRow[] | null> {
  const h = getSupabaseHeaders();
  if (!h) return null;
  if (Date.now() < caseDocsMissingUntil) return null;
  try {
    const res = await fetch(`${h.url}/rest/v1/case_documents?${query}`, {
      headers: { apikey: h.key, Authorization: `Bearer ${h.key}` },
      cache: "no-store",
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      if (/PGRST205|does not exist/i.test(text)) {
        caseDocsMissingUntil = Date.now() + CASE_DOCS_PROBE_MS;
      }
      return null;
    }
    const rows = await res.json();
    return Array.isArray(rows) ? (rows as CaseDocRow[]) : [];
  } catch {
    return null;
  }
}

/** slug → uploaded hero image, for the pages that only show the image. */
async function getCaseDocImages(): Promise<Map<string, string>> {
  const rows = await supabaseGetCaseDocs("select=slug,image");
  const map = new Map<string, string>();
  for (const row of rows ?? []) {
    if (row?.image) map.set(row.slug, row.image);
  }
  return map;
}

/** The editable document of one project, or null when there is none yet. */
async function readCaseDocument(slug: string): Promise<CaseDocRow | null> {
  const rows = await supabaseGetCaseDocs(`slug=eq.${eqFilter(slug)}&select=slug,content,image`);
  return rows?.[0] ?? null;
}

export const getCaseDocument = cached(readCaseDocument, "getCaseDocument", TAGS.cases);

/**
 * Write the long-form document of one project.
 *
 * The table is created by SEO-Management/case-documents-table.sql. Until that
 * migration has been run this throws with a message that says so — a silent
 * no-op would look like a successful save while the content stayed in the
 * repository copy.
 */
export async function saveCaseDocument(
  slug: string,
  content: CaseDocument,
  image?: string | null,
): Promise<void> {
  const row: Record<string, unknown> = { slug, content };
  if (image !== undefined) row.image = image;
  try {
    await supabaseUpsert("case_documents", [row], "slug");
  } catch (e) {
    const detail = e instanceof SupabaseWriteError ? (e.detail ?? "") : "";
    const missingTable =
      e instanceof SupabaseWriteError &&
      /does not exist|not found|PGRST205|42P01/i.test(detail);
    if (missingTable) {
      throw new SupabaseWriteError(
        "case_documents",
        "The case_documents table does not exist yet — the project body was NOT saved. " +
          "Run SEO-Management/case-documents-table.sql in the Supabase SQL Editor, then save again.",
        e.status,
        detail,
      );
    }
    throw e;
  }

// The read cache has to be dropped here, or the admin panel
// would keep showing the old content until the time-based revalidation.
revalidateTag(TAGS.cases);
}

/**
 * Structured case content (long-form sections, the real process route, the
 * spec table, related links) comes from two places:
 *
 *   1. `src/data/case-details.json` — the copy that ships with the repo.
 *   2. The `case_documents` table — what the admin area writes.
 *
 * The database wins, field by field, so a case that has never been edited
 * renders exactly as it did before and a case that has been edited renders
 * what the editor saved.
 */
function mergeCaseDetails(c: CaseStudy, doc?: CaseDocRow | null): CaseStudy {
  const repo = caseDetails[c.slug];
  const details: CaseDetails = { ...(repo ?? {}), ...(doc?.content ?? {}) };
  return {
    ...c,
    client_type: details.client_type ?? c.client_type,
    sections: details.sections ?? c.sections,
    process_steps: details.process_steps ?? c.process_steps,
    spec_table: details.spec_table ?? c.spec_table,
    gallery: details.gallery ?? c.gallery,
    related_products: details.related_products ?? c.related_products,
    related_services: details.related_services ?? c.related_services,
    related_cases: details.related_cases ?? c.related_cases,
    hidden_sections: details.hidden_sections ?? c.hidden_sections,
    word_count: details.word_count ?? c.word_count,
    meta_description: details.meta_description ?? c.meta_description,
    // The repo ships a compressed copy of the hero image. Using it here means
    // the page no longer pulls a 4 MB file out of the storage bucket. An
    // image uploaded from the admin area takes precedence over both.
    image: doc?.image || details.image || c.image,
    image_width: details.image_width ?? c.image_width,
    image_height: details.image_height ?? c.image_height,
  };
}

async function readCaseBySlug(slug: string): Promise<CaseStudy | undefined> {
  // The single project is fetched without the image lookup that
  // getCaseStudies() does for the listing pages — the document of this one
  // slug carries the image anyway.
  const supabase = await supabaseGet("case_studies");
  const list: CaseStudy[] = supabase
    ? supabase.map((r) => snakeToCamel(r) as unknown as CaseStudy)
    : readSeedCaseStudies();
  const found = list.find((c) => c.slug === slug);
  if (!found) return undefined;
  const doc = await getCaseDocument(slug);
  return mergeCaseDetails(found, doc);
}

export const getCaseBySlug = cached(readCaseBySlug, "getCaseBySlug", TAGS.cases);

/**
 * Save one project row.
 *
 * Only the nine columns of `case_studies` are written; the long-form body
 * lives in `case_documents` and is written by saveCaseDocument().
 */
export async function saveCaseStudy(c: CaseStudy): Promise<void> {
  await supabaseUpsert(
    "case_studies",
    [camelToSnake(c as unknown as Record<string, unknown>)],
    "slug",
  );

// The read cache has to be dropped here, or the admin panel
// would keep showing the old content until the time-based revalidation.
revalidateTag(TAGS.cases);
}

export async function saveCaseStudies(cases: CaseStudy[]): Promise<void> {
  await saveWithLocalMirror("cases.json", cases, () =>
    supabaseUpsert("case_studies", cases.map((c) => camelToSnake(c as unknown as Record<string, unknown>)), "slug"));

// The read cache has to be dropped here, or the admin panel
// would keep showing the old content until the time-based revalidation.
revalidateTag(TAGS.cases);
}

// ═══════════════════════════════════════════
//  BLOG POSTS
// ═══════════════════════════════════════════

function applyBlogTitleOverrides(posts: BlogPost[]): BlogPost[] {
  return applyBlogContentOverrides(
    posts.map((p) => {
      const override = BLOG_TITLE_OVERRIDES[p.slug];
      return override
        ? {
            ...p,
            ...(override.title ? { title: override.title } : {}),
            ...(override.excerpt ? { excerpt: override.excerpt } : {}),
          }
        : p;
    }),
  );
}

async function readBlogPosts(opts: ReadOptions = {}): Promise<BlogPost[]> {
  const supabase = await supabaseGet("blog_posts");
  if (supabase) {
    return applyBlogTitleOverrides(
      supabase.map((r) => blogImageToArray(snakeToCamel(r)) as unknown as BlogPost),
    );
  }
  if (opts.strict) refuseSeedData("blog_posts");
  const fp = path.join(DATA_DIR, "blogs.json");
  try {
    if (fs.existsSync(fp)) return applyBlogTitleOverrides(JSON.parse(fs.readFileSync(fp, "utf-8")));
  } catch {}
  return applyBlogTitleOverrides(seedBlogPosts);
}

export const getBlogPosts = cached(readBlogPosts, "getBlogPosts", TAGS.blog);

async function readBlogBySlug(slug: string): Promise<BlogPost | undefined> {
  const all = await getBlogPosts();
  const direct = all.find((b) => b.slug === slug);
  if (direct) return direct;

  // See getProductBySlug — the new slug is what the 301 points at, but the
  // database keeps the old one until the migration runs.
  const legacy = pendingSlug(slug, BLOG_SLUG_RENAMES);
  return legacy ? all.find((b) => b.slug === legacy) : undefined;
}

export const getBlogBySlug = cached(readBlogBySlug, "getBlogBySlug", TAGS.blog);

export async function saveBlogPosts(posts: BlogPost[]): Promise<void> {
  await saveWithLocalMirror("blogs.json", posts, () =>
    supabaseUpsert("blog_posts", posts.map((p) => blogImagesToSnake(p as unknown as Record<string, unknown>)), "slug"));

// The read cache has to be dropped here, or the admin panel
// would keep showing the old content until the time-based revalidation.
revalidateTag(TAGS.blog);
}

// ═══════════════════════════════════════════
//  GUIDES (Featured Guides)
// ═══════════════════════════════════════════

async function readGuides(opts: ReadOptions = {}): Promise<Guide[]> {
  // Try Supabase settings table (shared across Vercel instances)
  const supabaseUrl = SUPABASE_URL;
  const supabaseKey = SUPABASE_ANON_KEY;
  if (supabaseUrl && supabaseKey) {
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/settings?key=eq.guides_data&select=value`, {
        headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` },
        cache: "no-store",
      });
      if (res.ok) {
        const rows = await res.json();
        if (rows && rows.length > 0 && rows[0].value) {
          const parsed = JSON.parse(rows[0].value);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed as Guide[];
        }
      }
    } catch {}
  }

  if (opts.strict) refuseSeedData("guides");

  // Fall back to local JSON
  const fp = path.join(DATA_DIR, "guides.json");
  try { if (fs.existsSync(fp)) return JSON.parse(fs.readFileSync(fp, "utf-8")); } catch {}

  return seedGuides;
}

export const getGuides = cached(readGuides, "getGuides", TAGS.guides);

/**
 * When the guides blob was last written.
 *
 * All featured guides live in one `settings` row (`key = 'guides_data'`), so
 * the row's `updated_at` is the only honest timestamp the guides have — the
 * guide objects themselves carry no date. The sitemap uses it as `lastmod`
 * for the guide pages instead of stamping them with the request time.
 */
async function readGuidesUpdatedAt(): Promise<string | undefined> {
  const supabaseUrl = SUPABASE_URL;
  const supabaseKey = SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return undefined;
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/settings?key=eq.guides_data&select=updated_at`, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` },
      cache: "no-store",
    });
    if (!res.ok) return undefined;
    const rows = await res.json();
    const value = rows?.[0]?.updated_at;
    return typeof value === "string" ? value : undefined;
  } catch {
    return undefined;
  }
}

export const getGuidesUpdatedAt = cached(readGuidesUpdatedAt, "getGuidesUpdatedAt", TAGS.guides);

async function readGuideBySlug(slug: string): Promise<Guide | undefined> {
  const all = await getGuides();
  return all.find((g) => g.slug === slug);
}

export const getGuideBySlug = cached(readGuideBySlug, "getGuideBySlug", TAGS.guides);

export async function saveGuides(guides: Guide[]): Promise<void> {
  // Always save to local JSON
  ensureDir(DATA_DIR);
  fs.writeFileSync(path.join(DATA_DIR, "guides.json"), JSON.stringify(guides, null, 2), "utf-8");

  // Sync to Supabase settings (shared storage across Vercel instances)
  const supabaseUrl = SUPABASE_URL;
  const supabaseKey = getSupabaseWriteKey();
  if (!supabaseUrl || !supabaseKey) {
    throw new SupabaseWriteError(
      "settings",
      "SUPABASE_SERVICE_ROLE_KEY is not set — the guides were not written to the database.",
    );
  }
  const res = await fetch(`${supabaseUrl}/rest/v1/settings`, {
    method: "POST",
    headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({ key: "guides_data", value: JSON.stringify(guides), updated_at: new Date().toISOString() }),
  });
  if (!res.ok) {
    throw new SupabaseWriteError(
      "settings",
      "Could not save the featured guides.",
      res.status,
      (await res.text()).slice(0, 300),
    );
  }

// The read cache has to be dropped here, or the admin panel
// would keep showing the old content until the time-based revalidation.
revalidateTag(TAGS.guides);
}

// ═══════════════════════════════════════════
//  TESTIMONIALS
// ═══════════════════════════════════════════

async function readTestimonials(): Promise<Testimonial[]> {
  const supabase = await supabaseGet("testimonials");
  if (supabase) return supabase.map((r) => snakeToCamel(r) as unknown as Testimonial);
  const fp = path.join(DATA_DIR, "testimonials.json");
  try { if (fs.existsSync(fp)) return JSON.parse(fs.readFileSync(fp, "utf-8")); } catch {}
  return seedTestimonials;
}

export const getTestimonials = cached(readTestimonials, "getTestimonials", TAGS.testimonials);

export async function saveTestimonials(testimonials: Testimonial[]): Promise<void> {
  await saveWithLocalMirror("testimonials.json", testimonials, () =>
    supabaseUpsert("testimonials", testimonials.map((t) => camelToSnake(t as unknown as Record<string, unknown>)), "id"));

// The read cache has to be dropped here, or the admin panel
// would keep showing the old content until the time-based revalidation.
revalidateTag(TAGS.testimonials);
}

// ═══════════════════════════════════════════
//  SETTINGS
// ═══════════════════════════════════════════

async function readSettings(): Promise<Settings> {
  let result: Settings = { ...defaultSettings };

  // Local JSON first — LOWER precedence. It is the offline fallback written by
  // saveSettings(); on Vercel it lives in /tmp and is wiped by a cold start.
  const sp = path.join(DATA_DIR, "settings.json");
  try { if (fs.existsSync(sp)) { const local = JSON.parse(fs.readFileSync(sp, "utf-8")); result = { ...result, ...local }; } } catch {}

  // Supabase second — HIGHER precedence. The database is the source of truth:
  // changes made in the admin panel *or* directly in the DB must win over the
  // local mirror. (Previously the local file was merged last, so it silently
  // shadowed the database until the container was recycled.)
  const supabaseUrl = SUPABASE_URL;
  const supabaseKey = SUPABASE_ANON_KEY;
  if (supabaseUrl && supabaseKey) {
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/settings?select=*`, {
        headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` },
        cache: "no-store",
      });
      if (res.ok) {
        const rows = await res.json();
        for (const row of rows) result[row.key] = row.value;
      }
    } catch { /* keep local values */ }
  }

  return result;
}

export const getSettings = cached(readSettings, "getSettings", TAGS.settings);

export async function saveSettings(settings: Settings): Promise<void> {
  // Always try local file first (/tmp on Vercel, src/data locally)
  try {
    ensureDir(DATA_DIR);
    const fp = path.join(DATA_DIR, "settings.json");
    fs.writeFileSync(fp, JSON.stringify(settings, null, 2), "utf-8");
  } catch (e) { console.error("[settings] Local save failed:", e); }

  // Sync to Supabase using direct REST API with UPSERT
  const supabaseUrl = SUPABASE_URL;
  const supabaseKey = getSupabaseWriteKey();
  if (!supabaseUrl || !supabaseKey) {
    throw new SupabaseWriteError(
      "settings",
      "SUPABASE_SERVICE_ROLE_KEY is not set — the settings were not written to the database.",
    );
  }
  const entries = Object.entries(settings);
  for (let i = 0; i < entries.length; i += 50) {
    const batch = entries.slice(i, i + 50).map(([key, value]) => ({
      key, value, updated_at: new Date().toISOString(),
    }));
    // UPSERT: update if exists, insert if not
    const res = await fetch(`${supabaseUrl}/rest/v1/settings`, {
      method: "POST",
      headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify(batch),
    });
    if (!res.ok) {
      throw new SupabaseWriteError(
        "settings",
        "Could not save the site settings.",
        res.status,
        (await res.text()).slice(0, 300),
      );
    }
  }

// The read cache has to be dropped here, or the admin panel
// would keep showing the old content until the time-based revalidation.
revalidateTag(TAGS.settings);
}

// ═══════════════════════════════════════════
//  PRICING
// ═══════════════════════════════════════════

const PRICING_SETTINGS_KEY = "pricing_config";

async function readPricingConfig(): Promise<PricingConfig> {
  // The pricing config lives in the generic `settings` key/value table as a
  // JSON value string. This avoids a dedicated table that was never created.
  const supabaseUrl = SUPABASE_URL;
  const supabaseKey = SUPABASE_ANON_KEY;
  if (supabaseUrl && supabaseKey) {
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/settings?key=eq.${PRICING_SETTINGS_KEY}&select=value`,
        { headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }, cache: "no-store" },
      );
      if (res.ok) {
        const rows = await res.json();
        if (rows?.length && rows[0].value) {
          const stored = typeof rows[0].value === "string" ? JSON.parse(rows[0].value) : rows[0].value;
          return { ...defaultPricingConfig, ...stored } as PricingConfig;
        }
      }
    } catch { /* fall back to defaults */ }
  }
  return defaultPricingConfig;
}

export const getPricingConfig = cached(readPricingConfig, "getPricingConfig", TAGS.pricing);

export async function savePricingConfig(config: PricingConfig): Promise<void> {
  // Store the whole config as one JSON value in the generic `settings` table.
  // Writes must use the service-role key — the anon key must never write.
  const supabaseUrl = SUPABASE_URL;
  const writeKey = getSupabaseWriteKey();
  if (!supabaseUrl || !writeKey) {
    throw new SupabaseWriteError(
      "pricing_config",
      "SUPABASE_SERVICE_ROLE_KEY is not set — the pricing config was not written.",
    );
  }
  const res = await fetch(`${supabaseUrl}/rest/v1/settings`, {
    method: "POST",
    headers: {
      apikey: writeKey,
      Authorization: `Bearer ${writeKey}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify([{
      key: PRICING_SETTINGS_KEY,
      value: JSON.stringify(config),
      updated_at: new Date().toISOString(),
    }]),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new SupabaseWriteError(
      "pricing_config",
      "Could not save the pricing config.",
      res.status,
      (await res.text()).slice(0, 300),
    );
  }

  // The read cache has to be dropped here, or the admin panel
  // would keep showing the old content until the time-based revalidation.
  revalidateTag(TAGS.pricing);
}

// ═══════════════════════════════════════════
//  MESSAGES (i18n)
// ═══════════════════════════════════════════

type Messages = Record<string, unknown>;

async function readMessagesData(locale: string): Promise<Messages> {
  if (hasSupabase()) {
    const key = `messages_${locale}`;
    const { data, error } = await getSupabase()!.from("messages").select("*").eq("key", key).single();
    if (error || !data) return {};
    return data.value as Messages;
  }

  const fp = path.join(MSG_DIR, `${locale}.json`);
  try {
    if (fs.existsSync(fp)) return JSON.parse(fs.readFileSync(fp, "utf-8"));
  } catch {}
  return {};
}

const cachedMessagesData = cached(readMessagesData, "messages-data", TAGS.messages);

/** Read the editable copy for one locale. */
export async function getMessagesData(locale = "en"): Promise<Messages> {
  return cachedMessagesData(locale);
}

export async function saveMessagesData(messages: Messages, locale = "en"): Promise<void> {
  // Writes must use the service-role client — the anon client must never write.
  const admin = getSupabaseAdmin();
  if (!admin) {
    // No service-role key: fall back to the local file so a developer machine
    // still works, but say so — on Vercel this path is the silent-failure
    // case that made the admin look like it saved when it had not.
    ensureDir(MSG_DIR);
    fs.writeFileSync(path.join(MSG_DIR, `${locale}.json`), JSON.stringify(messages, null, 2), "utf-8");
    throw new SupabaseWriteError(
      "messages",
      "SUPABASE_SERVICE_ROLE_KEY is not set — the translations were written to the local file only, not to the database.",
    );
  }
  const key = `messages_${locale}`;
  const { error } = await admin.from("messages").upsert({ key, value: messages, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) {
    throw new SupabaseWriteError("messages", `Could not save the translations: ${error.message}`);
  }

// The read cache has to be dropped here, or the admin panel
// would keep showing the old content until the time-based revalidation.
revalidateTag(TAGS.messages);
}
