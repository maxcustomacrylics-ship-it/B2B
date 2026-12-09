/**
 * Measure how much of each product page is duplicated across the catalogue.
 *
 * Why this exists: SEO-RULES §6.3 forbids pages whose content overlaps, and
 * the technical audit flagged the product FAQ as a P0 because the same
 * questions and answers were repeated on all 105 pages. "We fixed it" is not
 * a claim anyone can check — this script turns it into a number.
 *
 * Two numbers are reported:
 *
 *   1. Pairwise similarity — Jaccard overlap of 8-word shingles between every
 *      two pages. Answers "how similar are any two product pages".
 *   2. Boilerplate share — for each page, the fraction of its shingles that
 *      also appear on more than half of the catalogue. Answers "how much of
 *      this page is the same as everywhere else", which is the number that
 *      decides whether a page can rank for its own topic.
 *
 * Usage:
 *   node scripts/check-product-duplication.mjs                       # production
 *   node scripts/check-product-duplication.mjs http://localhost:3100 # a build
 */
const BASE = (process.argv[2] || "https://www.maxcustomacrylics.com").replace(/\/$/, "");
const SHINGLE = 8;
const BOILERPLATE_RATIO = 0.5;

function stripHtml(html) {
  const body = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ");
  const main = body.match(/<main[\s\S]*?<\/main>/i);
  const scope = main ? main[0] : body;
  return scope
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;|&#\d+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function shingles(text, n = SHINGLE) {
  const words = text.split(" ").filter(Boolean);
  const out = new Set();
  for (let i = 0; i + n <= words.length; i++) out.add(words.slice(i, i + n).join(" "));
  return out;
}

async function fetchWithRetry(url, init = {}, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, init);
      if (res.ok) return res;
      last = new Error(`HTTP ${res.status}`);
    } catch (e) {
      last = e;
    }
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
  throw last;
}

/**
 * Collect the product detail URLs by walking the category pages.
 *
 * Detail pages are /en/products/{slug} and category pages are
 * /en/products/{category-slug} — the same depth, so the sitemap cannot tell
 * them apart. The listing page links to the categories, and each category
 * page links to its products, so two hops from /en/products gives exactly the
 * detail URLs without hard-coding a slug list that would rot.
 */
async function productUrls() {
  const seen = new Set();
  const listing = await (await fetchWithRetry(`${BASE}/en/products`)).text();
  const categories = [...listing.matchAll(/href="\/en\/products\/([a-z0-9-]+)"/g)]
    .map((m) => m[1])
    .filter((s) => s !== "");
  const categorySlugs = new Set(categories);
  for (const cat of categorySlugs) {
    const html = await (await fetchWithRetry(`${BASE}/en/products/${cat}`)).text();
    for (const m of html.matchAll(/href="\/en\/products\/([a-z0-9-]+)"/g)) {
      // A category page links to its siblings in the nav as well as to its
      // products, and both sit at /en/products/{slug} — the same depth, so
      // the href alone cannot tell them apart. Excluding every known
      // category slug keeps category pages out of the measurement; they are
      // a different page type with a different template, and counting them
      // here would put a ~470-word page into a set of ~2400-word pages.
      if (!categorySlugs.has(m[1])) seen.add(`/en/products/${m[1]}`);
    }
  }
  return [...seen].sort();
}

const urls = await productUrls();
console.log(`Base: ${BASE}`);
console.log(`Product detail pages: ${urls.length}\n`);

const pages = [];
for (const u of urls) {
  try {
    // redirect: "manual" — a 301 target would otherwise be followed and
    // counted as a second copy of the same page, which showed up as a
    // perfect 1.00 similarity pair.
    const res = await fetchWithRetry(`${BASE}${u}`, { redirect: "manual" });
    if (res.status !== 200) {
      console.log(`  ${res.status} ${u} — skipped (redirect)`);
      continue;
    }
    const html = await res.text();
    // Second guard: a product detail page carries Product JSON-LD. Anything
    // without it is not a product page and must not enter the measurement.
    if (!html.includes('"@type":"Product"')) {
      console.log(`  — ${u} — skipped (no Product schema)`);
      continue;
    }
    const text = stripHtml(html);
    pages.push({ url: u, html, words: text.split(" ").length, shingles: shingles(text) });
  } catch (e) {
    console.log(`  !! ${u} — ${e.message}`);
  }
  process.stdout.write(".");
}
process.stdout.write("\n\n");

// ── 1. page size ────────────────────────────────────────────────────────────
const wordCounts = pages.map((p) => p.words).sort((a, b) => a - b);
const median = wordCounts[Math.floor(wordCounts.length / 2)];
console.log("Visible words per page — min %d / median %d / max %d",
  wordCounts[0], median, wordCounts[wordCounts.length - 1]);

// ── 2. pairwise similarity ──────────────────────────────────────────────────
const pairs = [];
for (let i = 0; i < pages.length; i++) {
  for (let j = i + 1; j < pages.length; j++) {
    const a = pages[i].shingles;
    const b = pages[j].shingles;
    if (!a.size || !b.size) continue;
    let inter = 0;
    const [small, large] = a.size < b.size ? [a, b] : [b, a];
    for (const s of small) if (large.has(s)) inter++;
    pairs.push({ score: inter / (a.size + b.size - inter), a: pages[i].url, b: pages[j].url });
  }
}
pairs.sort((x, y) => y.score - x.score);
const scores = pairs.map((p) => p.score).sort((a, b) => a - b);
console.log("\nPairwise similarity (%d-word shingles) — min %.2f / median %.2f / max %.2f",
  SHINGLE, scores[0], scores[Math.floor(scores.length / 2)], scores[scores.length - 1]);

console.log("\nMost similar pairs:");
for (const p of pairs.slice(0, 12)) {
  console.log(`  ${p.score.toFixed(3)}  ${p.a}\n         ${p.b}`);
}

// ── 3. boilerplate share ────────────────────────────────────────────────────
// How often does a shingle appear? A shingle on more than half the catalogue
// is catalogue-wide boilerplate rather than content about the product.
const freq = new Map();
for (const p of pages) for (const s of p.shingles) freq.set(s, (freq.get(s) || 0) + 1);
const threshold = Math.floor(pages.length * BOILERPLATE_RATIO);
const boiler = new Map();
for (const p of pages) {
  let n = 0;
  for (const s of p.shingles) if (freq.get(s) > threshold) n++;
  boiler.set(p.url, p.shingles.size ? n / p.shingles.size : 0);
}
const shares = [...boiler.values()].sort((a, b) => a - b);
// Node's console.log has no `%.0f` — the precision form is left in the output
// literally — so the percentages are formatted here instead.
const pct = (s) => `${(s * 100).toFixed(1)}%`;
console.log(
  `\nBoilerplate share (shingles also on >${Math.round(BOILERPLATE_RATIO * 100)}% of pages) — min ${pct(shares[0])} / median ${pct(shares[Math.floor(shares.length / 2)])} / max ${pct(shares[shares.length - 1])}`,
);

console.log("\nLeast unique pages:");
for (const [url, s] of [...boiler.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)) {
  console.log(`  ${(s * 100).toFixed(0).padStart(3)}% shared  ${url}`);
}

// ── 4. which section is the boilerplate in? ─────────────────────────────────
// The page-level number says "61% is shared" but not where. Splitting on the
// section headings answers it: a section whose shingles are shared across the
// catalogue is a company-level block that happens to sit on every product
// page, and a section near zero is genuinely about the product.
const SECTION_HEADINGS = [
  "Frequently Asked Questions",
  "Applications & Limitations",
  "Customization Options",
  "How to Order Your",
  "Quality & Compliance",
  "Why Choose Max Custom Acrylics",
  "Our Manufacturing Process",
];

const sectionFreq = new Map();
const sectionTotals = new Map();
for (const p of pages) {
  const html = p.html;
  for (const heading of SECTION_HEADINGS) {
    const at = html.indexOf(`>${heading}`);
    if (at === -1) continue;
    const start = at + heading.length + 2;
    const next = SECTION_HEADINGS.map((h) => html.indexOf(`>${h}`, start)).filter((i) => i !== -1);
    const end = next.length ? Math.min(...next) : html.length;
    const text = stripHtml(html.slice(start, end));
    const s = shingles(text);
    if (!s.size) continue;
    const key = heading.replace("How to Order Your", "How to Order").replace("Max Custom Acrylics", "…");
    sectionTotals.set(key, (sectionTotals.get(key) || 0) + s.size);
    for (const sh of s) {
      if (!sectionFreq.has(sh)) sectionFreq.set(sh, { n: 0, by: new Map() });
      const e = sectionFreq.get(sh);
      e.n++;
      e.by.set(key, (e.by.get(key) || 0) + 1);
    }
  }
}

console.log("\nPer-section shared share (shingles that also appear on >%d%% of pages):",
  Math.round(BOILERPLATE_RATIO * 100));
for (const [key, total] of [...sectionTotals.entries()].sort((a, b) => b[1] - a[1])) {
  let shared = 0;
  for (const [sh, e] of sectionFreq) {
    if (e.n > threshold && e.by.get(key)) shared += e.by.get(key);
  }
  const pct = total ? (shared / total) * 100 : 0;
  console.log(`  ${pct.toFixed(0).padStart(3)}%  ${key}`);
}

