/**
 * Verify how many backlinks actually point at maxcustomacrylics.com.
 *
 * The tracking table in SEO-Management/backlink-tracking.md is empty, and no
 * directory submission has been done, so the only places a link could exist
 * are the pages we contacted. This script fetches every candidate page from
 * the opportunity / outreach / directory docs and reports whether the page
 * really contains a link to our domain.
 *
 * Read-only: it fetches public pages and greps the HTML. It submits nothing,
 * sends nothing, and writes nothing to any third-party system.
 */
import fs from "fs";

const DOMAIN = "maxcustomacrylics.com";

/** Candidate pages, taken from the three backlink docs. */
const CANDIDATES = [
  ["acrylicfabworks.com", "https://acrylicfabworks.com/blog/acrylic-manufacturers-china/"],
  ["kingscope.com", "https://kingscope.com/top-10-acrylic-sheet-manufacturers-and-suppliers-in-the-uk"],
  ["kingscope.com", "https://kingscope.com/how-to-choose-an-acrylic-sheet-manufacturer-in-china/"],
  ["toplinktec.com", "https://toplinktec.com/resources/custom-acrylic-display-stand-cost/"],
  ["toplinktec.com", "https://toplinktec.com/resources/acrylic-sheet-thickness-guide/"],
  ["toplinktec.com", "https://toplinktec.com/resources/custom-acrylic-manufacturer-china/"],
  ["toplinktec.com", "https://toplinktec.com/resources/custom-acrylic-without-molds/"],
  ["customacrylicproduct.com", "https://customacrylicproduct.com/shaping-light-the-engineers-guide-to-acrylic-fabrication/"],
  ["clearmaxpro.com", "https://clearmaxpro.com/blogs/acrylic-knowledge-center/how-to-source-custom-acrylic-products-from-china-a-complete-buyer-s-guide"],
  ["apacrylic.com", "https://apacrylic.com/top-5-acrylic-display-stand-manufacturers-usa/"],
  ["longwindisplay.com", "https://longwindisplay.com/top-10-acrylic-display-stand-manufacturers-in-china.html"],
  ["kokoquest.com", "https://www.kokoquest.com/companies/chemicals-materials/acrylic-sheet-manufacturers"],
  ["popai.co.uk", "https://popai.co.uk/members"],
  ["cnplasacrylic.com", "https://cnplasacrylic.com/article/top-large-acrylic-display-stands-manufacturers.html"],
  ["sourcifychina.com", "https://sourcifychina.com/acrylic-manufacturers"],
  ["newstardisplay.com", "https://newstardisplay.com/info/acrylic-fabrication-cutting-bending-103665739.html"],
  ["midlandplastics.com", "https://midlandplastics.com/blog/acrylic-sheet-finished-part-how-custom-plastic-fabrication-works"],
];

const UA =
  "Mozilla/5.0 (compatible; BacklinkAudit/1.0; +https://www.maxcustomacrylics.com)";

const found = [];
const checked = [];

for (const [host, url] of CANDIDATES) {
  let status = 0;
  let hits = [];
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/html" },
      signal: ctrl.signal,
      redirect: "follow",
    });
    clearTimeout(timer);
    status = res.status;
    const html = await res.text();
    // Any href pointing at our domain, with or without www / protocol.
    const re = new RegExp(
      `href=["']([^"']*${DOMAIN.replace(/\./g, "\\.")}[^"']*)["']`,
      "gi",
    );
    const seen = new Set();
    let m;
    while ((m = re.exec(html))) {
      const href = m[1];
      if (!seen.has(href)) {
        seen.add(href);
        hits.push(href);
      }
    }
  } catch (e) {
    status = 0;
  }
  checked.push({ host, url, status, hits: hits.length });
  if (hits.length) found.push({ host, url, hits });
  const mark = hits.length ? "✅ HAS LINK" : "· no link";
  console.log(`${mark}  [${status || "ERR"}] ${host.padEnd(26)} ${url}`);
  for (const h of hits.slice(0, 5)) console.log(`        → ${h}`);
}

console.log("\n══════ SUMMARY ══════");
console.log(`pages checked : ${checked.length}`);
console.log(`pages w/ link : ${found.length}`);
console.log(`total links   : ${found.reduce((n, f) => n + f.hits.length, 0)}`);

const byHost = {};
for (const f of found) byHost[f.host] = (byHost[f.host] || 0) + f.hits.length;
console.log("referring hosts:", Object.keys(byHost).length);

const errs = checked.filter((c) => !c.status);
if (errs.length) {
  console.log(`\nunreachable (${errs.length}):`);
  errs.forEach((e) => console.log(`  ${e.host} ${e.url}`));
}

fs.writeFileSync(
  ".tmp-backlinks.json",
  JSON.stringify({ checked, found }, null, 2),
);
console.log("\nraw result → .tmp-backlinks.json");
