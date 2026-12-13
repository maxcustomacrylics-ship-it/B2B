#!/usr/bin/env node
/**
 * Backfill missing SEO fields on all products from product-seo-copytable.csv.
 * Strategy: ONLY fill fields that are currently blank. Never overwrite values
 * a human already entered (e.g. the gift box product).
 *
 * Modes:
 *   node scripts/seo-backfill.mjs backup   -> dump products table to JSON
 *   node scripts/seo-backfill.mjs check    -> dry run: report what would change
 *   node scripts/seo-backfill.mjs apply    -> perform the PATCH requests
 *   node scripts/seo-backfill.mjs verify   -> re-check all fields populated
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    }),
);
const BASE = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!BASE || !KEY) throw new Error("Missing SUPABASE_URL or SERVICE_ROLE_KEY in .env.local");

const BACKUP = resolve("SEO-Management/products-backup-pre-seo-backfill.json");
const TABLE_CSV = resolve("SEO-Management/product-seo-copytable.csv");
const HEADERS = {
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
  "Content-Type": "application/json",
};

// --- minimal RFC4180 CSV parser (handles quotes, commas, newlines) ---
function parseCSV(text) {
  const out = [];
  let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n") { row.push(cur); out.push(row); row = []; cur = ""; }
    else if (c !== "\r") cur += c;
  }
  if (cur || row.length) { row.push(cur); out.push(row); }
  const head = out.shift();
  return out.filter((r) => r.length === head.length).map((r) =>
    Object.fromEntries(head.map((h, i) => [h, r[i]]))
  );
}

function splitList(s) {
  return (s || "").split(";").map((x) => x.trim()).filter(Boolean);
}

function slugFromUrl(u) {
  const m = (u || "").match(/\/products\/([^/]+)/);
  return m ? m[1] : "";
}

async function fetchAllProducts() {
  const cols = "slug,name,seo_title,meta_description,h1,primary_keyword,secondary_keywords,long_tail_keywords,search_intent,target_customer,main_application,keyword_notes,description,long_description";
  const url = `${BASE}/rest/v1/products?select=${encodeURIComponent(cols)}&limit=2000`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`fetch products ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

const blank = (v) => v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);

// Map CSV columns -> DB snake_case columns
const FIELD_MAP = {
  "SEO Title": "seo_title",
  "Meta Description": "meta_description",
  "H1": "h1",
  "Primary Keyword": "primary_keyword",
  "Secondary Keywords": "secondary_keywords",
  "Long-tail Keywords": "long_tail_keywords",
  "Search Intent": "search_intent",
  "Target Customer": "target_customer",
  "Main Application": "main_application",
};
const LIST_FIELDS = new Set(["secondary_keywords", "long_tail_keywords"]);

function targetValue(col, raw) {
  return LIST_FIELDS.has(col) ? splitList(raw) : (raw || "");
}

async function main() {
  const mode = process.argv[2] || "check";
  const products = await fetchAllProducts();
  const bySlug = new Map(products.map((p) => [p.slug, p]));

  if (mode === "backup") {
    writeFileSync(BACKUP, JSON.stringify(products, null, 2), "utf8");
    console.log(`backed up ${products.length} products -> ${BACKUP}`);
    return;
  }

  const csvRows = parseCSV(readFileSync(TABLE_CSV, "utf8"));
  console.log(`csv rows: ${csvRows.length} | db products: ${products.length}`);

  const plans = [];
  const unmatched = [];
  for (const r of csvRows) {
    const slug = slugFromUrl(r["Product URL"]);
    const prod = bySlug.get(slug);
    if (!prod) { unmatched.push(slug); continue; }
    const patch = {};
    for (const [csvCol, dbCol] of Object.entries(FIELD_MAP)) {
      if (blank(prod[dbCol])) {
        patch[dbCol] = targetValue(dbCol, r[csvCol]);
      }
    }
    if (Object.keys(patch).length) plans.push({ slug, patch });
  }

  console.log(`matched: ${csvRows.length - unmatched.length} | unmatched: ${unmatched.length}`);
  if (unmatched.length) console.log("  unmatched slugs:", unmatched.join(", "));
  console.log(`products to update: ${plans.length}`);
  const colCount = {};
  for (const p of plans) for (const k of Object.keys(p.patch)) colCount[k] = (colCount[k] || 0) + 1;
  console.log("fields to fill:", JSON.stringify(colCount));

  if (mode === "check") {
    console.log("\n--- sample patches ---");
    for (const p of plans.slice(0, 3)) console.log(p.slug, JSON.stringify(p.patch));
    console.log("\n(dry run only; use 'apply' to write)");
    return;
  }

  if (mode === "apply") {
    if (!existsSync(BACKUP)) throw new Error("Backup missing — run 'backup' first");
    let ok = 0, fail = 0;
    for (const p of plans) {
      const url = `${BASE}/rest/v1/products?slug=eq.${encodeURIComponent(p.slug)}`;
      const res = await fetch(url, { method: "PATCH", headers: HEADERS, body: JSON.stringify(p.patch) });
      if (res.ok) ok++;
      else { fail++; console.log(`  FAIL ${p.slug} ${res.status} ${(await res.text()).slice(0, 160)}`); }
    }
    console.log(`\napplied: ${ok} ok, ${fail} failed`);
    return;
  }

  if (mode === "verify") {
    const fields = Object.values(FIELD_MAP);
    for (const prod of products) {
      const missing = fields.filter((f) => blank(prod[f]));
      if (missing.length) console.log(`  ${prod.slug}: still missing ${missing.join(",")}`);
    }
    const full = products.filter((p) => fields.every((f) => !blank(p[f]))).length;
    console.log(`fully populated: ${full}/${products.length}`);
    return;
  }
}

main().catch((e) => { console.error("FATAL", e.message); process.exit(1); });
