/**
 * Fix the blog excerpts that do not match their article title, and the one
 * that was saved empty.
 *
 * Why: `post.excerpt` is the meta description AND the og:description on
 * /en/blog/{slug} (see src/app/[locale]/blog/[slug]/page.tsx). Three posts
 * were carrying an excerpt written for a different article — or none at all —
 * so the search snippet and the AI answer engine's first impression of the
 * page contradicted the headline.
 *
 *   · maximizing-roi-custom-acrylic-displays
 *       title   "Acrylic vs Glass: Which Material Is Better…"
 *       excerpt "How to calculate and maximize return on investment…"  ← ROI article
 *   · cast-vs-extruded-acrylic
 *       title   "The Difference Between UV-Resistant Acrylic and Standard…"
 *       excerpt "Understanding the critical differences between cast and extruded…" ← other article
 *   · the-complete-guide-to-acrylic-polishing-process-…
 *       excerpt ""                                                     ← empty meta description
 *
 * Each new excerpt was written from the article's own body, and is 110–160
 * characters (SEO-RULES §5.2).
 *
 * Writes go through the site's own admin API (session cookie from
 * ADMIN_PASSWORD), which upserts by the row's own slug — the row slugs are
 * still the pre-migration ones.
 *
 *   node --env-file=.env.local scripts/fix-blog-excerpts.mjs          # dry run
 *   node --env-file=.env.local scripts/fix-blog-excerpts.mjs --apply  # write
 */
import fs from "fs";

const SITE = "https://www.maxcustomacrylics.com";

/** row slug in the database → the corrected excerpt */
const FIXES = {
  "maximizing-roi-custom-acrylic-displays":
    "Acrylic vs glass for custom displays: acrylic transmits up to 92% of light, weighs half as much, and is far safer and easier to fabricate than glass.",
  "cast-vs-extruded-acrylic":
    "UV-resistant vs standard acrylic: how yellowing, transparency loss and impact strength differ, and which grade to specify for outdoor displays.",
  "the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications":
    "Acrylic polishing methods compared: wet sanding, flame, diamond-edge, buffing and chemical polishing, with cost, clarity and best-use guidance.",
};

/** The public slug each row is reachable at (used for verification). */
const PUBLIC_SLUG = {
  "maximizing-roi-custom-acrylic-displays":
    "acrylic-vs-glass-for-custom-displays",
  "cast-vs-extruded-acrylic": "uv-resistant-vs-standard-acrylic-difference",
  "the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications":
    "the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications",
};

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
      if (i < tries - 1) {
        await new Promise((r) => setTimeout(r, 4000 * (i + 1)));
        continue;
      }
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

async function main() {
  const apply = process.argv.includes("--apply");
  console.log(apply ? "MODE: apply" : "MODE: dry run (no writes)\n");

  const prepared = [];

  for (const [dbSlug, excerpt] of Object.entries(FIXES)) {
    if (excerpt.length < 110 || excerpt.length > 160) {
      console.log(`✗ ${dbSlug} — excerpt is ${excerpt.length} chars, must be 110–160`);
      process.exit(1);
    }
    const res = await fetchRetry(`${SITE}/api/admin/blogs/${dbSlug}`);
    if (!res.ok) {
      console.log(`✗ ${dbSlug} — fetch HTTP ${res.status}`);
      process.exit(1);
    }
    const post = await res.json();
    console.log(`✓ ${dbSlug}`);
    console.log(`    title:   ${post.title}`);
    console.log(`    excerpt before: ${post.excerpt ? `"${post.excerpt}"` : "(empty)"}`);
    console.log(`    excerpt after:  "${excerpt}" (${excerpt.length} chars)`);
    prepared.push({ dbSlug, excerpt });
  }

  if (!apply) {
    console.log("\nDry run complete. Re-run with --apply to write.");
    return;
  }

  const cookie = await login();
  console.log("\nlogged in, writing…");

  for (const { dbSlug, excerpt } of prepared) {
    const res = await fetchRetry(`${SITE}/api/admin/blogs/${dbSlug}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ excerpt }),
    });
    console.log(`  ${res.ok ? "✓" : "✗"} ${dbSlug} — HTTP ${res.status}`);
    if (!res.ok) console.log(`     ${(await res.text()).slice(0, 300)}`);
  }

  console.log("\nVerifying from the public site…");
  for (const [dbSlug, publicSlug] of Object.entries(PUBLIC_SLUG)) {
    const page = await fetchRetry(`${SITE}/en/blog/${publicSlug}`);
    const html = await page.text();
    const meta = html.match(/name="description" content="([^"]*)"/);
    const ogd = html.match(/property="og:description" content="([^"]*)"/);
    console.log(`  ${publicSlug}: HTTP ${page.status}`);
    console.log(`    meta:  ${meta ? meta[1] : "(none)"}`);
    console.log(`    og:    ${ogd ? ogd[1] : "(none)"}`);
  }
}

await main();
