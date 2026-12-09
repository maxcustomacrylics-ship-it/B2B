/**
 * Where exactly does the shared text on a product page live?
 *
 * `check-product-duplication.mjs` reports a page-level boilerplate share and
 * a per-section share, but the per-section number is a *ratio* (what fraction
 * of that section is shared), so it cannot be turned into "how many of my
 * 1,477 shared shingles are in this block". This script reports the absolute
 * counts, which is what you need to decide what to rewrite.
 *
 * It caches the fetched HTML under `.work/dup-sections/` so the whole
 * catalogue only has to be fetched once.
 *
 * Usage:
 *   node scripts/analyze-product-sections.mjs                     # production
 *   node scripts/analyze-product-sections.mjs http://localhost:3100
 */
import fs from "fs";
import path from "path";

const BASE = (process.argv[2] || "https://www.maxcustomacrylics.com").replace(/\/$/, "");
const CACHE = ".work/dup-sections";
const SHINGLE = 8;
const BOILERPLATE_RATIO = 0.5;

fs.mkdirSync(CACHE, { recursive: true });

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

async function fetchText(url) {
  const file = path.join(CACHE, url.replace(/[^a-z0-9]+/gi, "_") + ".html");
  // The cache exists so a re-run of the analysis does not re-fetch 116 pages.
  // It has to be bypassable: the filename is derived from the URL, so a
  // local build on the same port would otherwise be measured from the
  // previous build's HTML. `FRESH=1` ignores what is on disk.
  if (!process.env.FRESH && fs.existsSync(file)) return fs.readFileSync(file, "utf8");
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { redirect: "manual" });
      if (res.ok) {
        const html = await res.text();
        fs.writeFileSync(file, html);
        return html;
      }
      if (res.status >= 300 && res.status < 400) return null; // a redirect target
    } catch (e) {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
  return null;
}

/** The product detail URLs, found by walking the category pages. */
async function productUrls() {
  const listing = await fetchText(`${BASE}/en/products`);
  const categories = [...listing.matchAll(/href="\/en\/products\/([a-z0-9-]+)"/g)].map((m) => m[1]);
  const categorySlugs = new Set(categories);
  const seen = new Set();
  for (const cat of categorySlugs) {
    const html = await fetchText(`${BASE}/en/products/${cat}`);
    if (!html) continue;
    for (const m of html.matchAll(/href="\/en\/products\/([a-z0-9-]+)"/g)) {
      if (!categorySlugs.has(m[1])) seen.add(`/en/products/${m[1]}`);
    }
  }
  return [...seen].sort();
}

/**
 * Split a page into sections by its `<h2>` headings.
 *
 * The heading order matters: a section runs from its own `<h2>` to the next
 * `<h2>`, so anything before the first `<h2>` lands in a leading bucket
 * (hero, gallery, quick specifications) and anything after the last one
 * (the inquiry form, if it sits at the bottom) lands in a trailing bucket.
 */
function sectionsOf(html) {
  const body = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ");
  const main = body.match(/<main[\s\S]*?<\/main>/i);
  const scope = main ? main[0] : body;
  const marks = [...scope.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)];
  const out = [];
  if (marks.length === 0) return [{ name: "(no h2)", text: stripHtml(scope) }];
  const before = scope.slice(0, marks[0].index);
  if (stripHtml(before)) out.push({ name: "(before first h2)", text: stripHtml(before) });
  for (let i = 0; i < marks.length; i++) {
    const start = marks[i].index;
    const end = i + 1 < marks.length ? marks[i + 1].index : scope.length;
    const title = stripHtml(marks[i][1]);
    out.push({ name: title, text: stripHtml(scope.slice(start, end)) });
  }
  return out;
}

const urls = await productUrls();
console.log(`Base: ${BASE}`);
console.log(`Product detail pages: ${urls.length}\n`);

const pages = [];
for (const u of urls) {
  const html = await fetchText(BASE + u);
  if (!html) continue;
  pages.push({ url: u, html, sections: sectionsOf(html) });
}

const totalWords = pages.map((p) => stripHtml(p.html).split(" ").filter(Boolean).length);
console.log(`Visible words per page — min ${Math.min(...totalWords)} / median ${totalWords.sort((a, b) => a - b)[Math.floor(totalWords.length / 2)]} / max ${Math.max(...totalWords)}`);

/** Shingle frequency across the whole catalogue. */
const freq = new Map();
for (const p of pages) for (const s of shingles(stripHtml(p.html))) freq.set(s, (freq.get(s) || 0) + 1);
const threshold = Math.floor(pages.length * BOILERPLATE_RATIO);

/** Absolute shared-shingle counts per section. */
const stat = new Map();
let pageTotals = [];
for (const p of pages) {
  const all = shingles(stripHtml(p.html));
  let shared = 0;
  for (const s of all) if (freq.get(s) > threshold) shared++;
  pageTotals.push(shared / (all.size || 1));
  for (const sec of p.sections) {
    const sh = shingles(sec.text);
    let sharedHere = 0;
    for (const s of sh) if (freq.get(s) > threshold) sharedHere++;
    const key = sec.name;
    if (!stat.has(key)) stat.set(key, { total: 0, shared: 0, pages: 0 });
    const e = stat.get(key);
    e.total += sh.size;
    e.shared += sharedHere;
    e.pages++;
  }
}

const med = pageTotals.sort((a, b) => a - b)[Math.floor(pageTotals.length / 2)];
console.log(`\nBoilerplate share — median ${(med * 100).toFixed(1)}%  (threshold: shingle on >${threshold} of ${pages.length} pages)`);
console.log(`\nPer-section absolute counts (sorted by shared shingles, biggest first):`);
console.log("  shared shingles   total   %of section   pages   section");
const rows = [...stat.entries()].sort((a, b) => b[1].shared - a[1].shared);
for (const [name, e] of rows) {
  const pct = e.total ? (e.shared / e.total) * 100 : 0;
  console.log(`  ${String(e.shared).padStart(8)}   ${String(e.total).padStart(8)}   ${pct.toFixed(0).padStart(6)}%   ${String(e.pages).padStart(5)}   ${name.slice(0, 60)}`);
}
