/**
 * Apply the pending batch3 product-data corrections to the live catalogue.
 *
 * Why this exists
 * ---------------
 * `SEO-Management/batch3-products.sql` was written on 2026-11-28 and has
 * never been executed. The live `products` table therefore still holds the
 * names and descriptions from the original import, and for 19 products those
 * describe a completely different product than the URL does:
 *
 *   /en/products/menu-holder    → "Acrylic Tissue Box"
 *   /en/products/logo-sign      → "Acrylic Coin Display Box"
 *   /en/products/donation-box   → "Acrylic Product Display Case"
 *   /en/products/counter-display → "Acrylic Industrial Products"
 *
 * The page title, the H1, the meta description and the whole body all belong
 * to another product. Whatever else we do to the catalogue, this has to be
 * fixed first — writing unique copy for 105 pages while 19 of them are
 * answering the wrong question would be wasted work.
 *
 * How
 * ---
 * The corrections go through the site's own admin API (session cookie from
 * ADMIN_PASSWORD), which upserts by the row's own slug and leaves every
 * other column alone. Dry run by default.
 *
 *   node --env-file=.env.local scripts/apply-batch3-product-data.mjs
 *   node --env-file=.env.local scripts/apply-batch3-product-data.mjs --apply
 */
import { parseBatch3 } from "./lib/batch3-products.mjs";

const SITE = "https://www.maxcustomacrylics.com";
const apply = process.argv.includes("--apply");

async function fetchRetry(url, init = {}, tries = 10) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, init);
      if (res.status >= 500 && i < tries - 1) {
        last = new Error(`HTTP ${res.status}`);
        await new Promise((r) => setTimeout(r, 3000 * (i + 1)));
        continue;
      }
      return res;
    } catch (e) {
      last = e;
      if (i < tries - 1) await new Promise((r) => setTimeout(r, 4000 * (i + 1)));
    }
  }
  throw last;
}

async function login() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) throw new Error("ADMIN_PASSWORD is not set");
  const res = await fetchRetry(`${SITE}/api/admin/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) throw new Error(`login failed: HTTP ${res.status}`);
  const cookie = res.headers.get("set-cookie");
  if (!cookie) throw new Error("login returned no session cookie");
  return cookie.split(";")[0];
}

const map = parseBatch3();
console.log(`MODE: ${apply ? "apply" : "dry run (no writes)"}`);
console.log(`batch3-products.sql covers ${Object.keys(map).length} slugs\n`);

const cookie = apply ? await login() : null;
if (apply) console.log("logged in\n");

let changed = 0, unchanged = 0, failed = 0;

for (const [slug, fix] of Object.entries(map)) {
  const res = await fetchRetry(`${SITE}/api/admin/products/${encodeURIComponent(slug)}`);
  if (!res.ok) {
    console.log(`  ✗ ${slug} — GET HTTP ${res.status}`);
    failed++;
    continue;
  }
  const current = await res.json();
  const body = {};
  for (const key of ["name", "description", "category"]) {
    if (fix[key] !== undefined && fix[key] !== current[key]) body[key] = fix[key];
  }
  if (!Object.keys(body).length) {
    unchanged++;
    continue;
  }
  changed++;
  const preview = Object.keys(body)
    .map((k) => `${k}: "${String(current[k]).slice(0, 42)}" → "${String(body[k]).slice(0, 42)}"`)
    .join("\n        ");
  console.log(`  ${apply ? "→" : "•"} ${slug}\n        ${preview}`);
  if (apply) {
    const put = await fetchRetry(`${SITE}/api/admin/products/${encodeURIComponent(slug)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify(body),
    });
    if (!put.ok) {
      console.log(`        ✗ write failed HTTP ${put.status}: ${(await put.text()).slice(0, 200)}`);
      failed++;
    }
  }
}

console.log(`\n${changed} rows need changing, ${unchanged} already correct, ${failed} failed`);
if (!apply) console.log("Dry run complete. Re-run with --apply to write.");
