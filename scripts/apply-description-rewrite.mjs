/**
 * Rewrite the product meta descriptions that carried a lead-time claim.
 *
 * Why: the batch-3 copy (batch3-products.sql, applied on 2026-12-02) ended
 * most descriptions with "Flexible MOQ, 15-20-day lead time" and similar.
 * That contradicts the site's own lead-time policy in src/lib/supply-policy.ts
 * — "Samples 3-5 days - Production 10-18 business days" — so a product page
 * told the buyer one thing in its description and another in its FAQ. The
 * description is also rendered visibly under the H1, so the contradiction is
 * on the page, not just in the meta tag.
 *
 * The replacement descriptions drop the lead-time clause entirely and say
 * something true and product-specific instead. Lead time stays on the page,
 * in one place, where it is stated by the same policy the FAQ quotes.
 *
 * Only `description` is written. The admin API merges the body into the
 * existing row (`{ ...row, ...body, slug }`), so every other column is
 * untouched.
 *
 * Usage:
 *   node scripts/apply-description-rewrite.mjs --dry-run   # default
 *   node scripts/apply-description-rewrite.mjs --apply
 */
import fs from "fs";
import https from "https";
import dns from "dns";

const SITE_HOST = "www.maxcustomacrylics.com";
const SITE = `https://${SITE_HOST}`;
const APPLY = process.argv.includes("--apply");

const NEW = JSON.parse(fs.readFileSync(".tmp/new-descriptions.json", "utf-8"));

// The site's edge addresses are intermittently unreachable from some networks.
// Pin one that answers so the rewrite does not fail halfway through.
const ADDRESSES = ["66.33.60.34", "76.76.21.164", "76.76.21.21", "66.33.60.129"];
let pinned = null;
try {
  const answers = await dns.promises.resolve4(SITE_HOST);
  pinned = answers[0];
} catch {
  /* fall back to the list */
}
const PINNED = pinned || ADDRESSES[0];

/** request() with a pinned DNS answer and retries across the edge list. */
function request(path, { method = "GET", body, cookie, tries = 12 } = {}) {
  return new Promise((resolve) => {
    let attempt = 0;
    const run = () => {
      attempt++;
      const req = https.request(
        {
          host: SITE_HOST,
          path,
          method,
          servername: SITE_HOST,
          headers: {
            "Content-Type": "application/json",
            ...(cookie ? { Cookie: cookie } : {}),
          },
          lookup: (_h, _o, cb) => cb(null, PINNED, 4),
          timeout: 25000,
        },
        (res) => {
          let data = "";
          res.on("data", (c) => (data += c));
          res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, text: data }));
        },
      );
      req.on("timeout", () => { req.destroy(); retry(); });
      req.on("error", () => retry());
      if (body) req.write(body);
      req.end();
    };
    const retry = () => {
      if (attempt >= tries) return resolve({ status: 0, headers: {}, text: "unreachable" });
      setTimeout(run, 1500);
    };
    run();
  });
}

if (!process.env.ADMIN_PASSWORD) throw new Error("ADMIN_PASSWORD is not set");

const auth = await request("/api/admin/auth", {
  method: "POST",
  body: JSON.stringify({ password: process.env.ADMIN_PASSWORD }),
});
if (auth.status !== 200) throw new Error(`login failed: HTTP ${auth.status}`);
const cookie = (auth.headers["set-cookie"] || [""])[0].split(";")[0];
console.log(`logged in (pinned ${PINNED})\n`);

let changed = 0, unchanged = 0, failed = 0;

for (const [slug, description] of Object.entries(NEW)) {
  const res = await request(`/api/admin/products/${encodeURIComponent(slug)}`, { cookie });
  if (res.status !== 200) {
    console.log(`  ✗ ${slug} — GET HTTP ${res.status}`);
    failed++;
    continue;
  }
  const current = JSON.parse(res.text);
  if (current.description === description) {
    unchanged++;
    continue;
  }
  changed++;
  console.log(`  ${APPLY ? "→" : "•"} ${slug}`);
  console.log(`      旧: ${current.description}`);
  console.log(`      新: ${description}`);
  if (APPLY) {
    const put = await request(`/api/admin/products/${encodeURIComponent(slug)}`, {
      method: "PUT",
      cookie,
      body: JSON.stringify({ description }),
    });
    if (put.status !== 200) {
      console.log(`      ✗ write failed HTTP ${put.status}: ${put.text.slice(0, 200)}`);
      failed++;
    }
  }
}

console.log(`\n${changed} rows need changing, ${unchanged} already correct, ${failed} failed`);
if (!APPLY) console.log("Dry run complete. Re-run with --apply to write.");
