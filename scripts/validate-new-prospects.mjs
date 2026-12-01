/**
 * Validate candidate prospect pages for contextual backlink fit — round 2.
 *
 * Key refinement from round 1: raw <a> counts are dominated by nav/footer
 * self-links. The metric that actually predicts "will this editor add a link
 * to us?" is the count of links to OTHER domains, and whether those targets
 * are editorial sources (standards bodies, material suppliers, encyclopedic
 * references) versus pure social/affiliate.
 *
 * Read-only. Fetches public pages, writes a JSON snapshot locally.
 */
import fs from "fs";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

/** Hosts that sell the same thing — excluded on purpose, per the 11-28 rules. */
const COMPETITORS = new Set([
  "wetopacrylic.com", "clearmaxpro.com", "apacrylic.com", "flacrylic.com",
  "acrylicfabworks.com", "bocegifts.com", "jayiacrylic.com", "toyinltd.com",
  "customacrylicproducts.com", "acrylic-displays.com", "pop82.com",
  "popdisplaycr.com", "hqacrylic.com", "acrplas.com", "rpplexiglass.com",
  "akrylixpress.com", "ttpasticland.com", "lexiodisplay.com", "sunzendisplay.com",
  "heycalico.com", "longwindisplay.com", "toplinktec.com", "customacrylicproduct.com",
  "chinovdisplays.com", "popdisplaystands.com", "cnplasacrylic.com", "kingscope.com",
  "wowpopdisplay.com", "greatacrylics.com", "youlianzsdisplay.com", "youmarts.com",
  "huaxindisplay.com", "hicodisplay.com", "zsysdisplay.com", "mabolodisplay.com",
  "akrylix.com", "geminibuildsit.com", "museoshowcase.com", "lbfshowcase.com",
  "toylandeu.com", "grandviewacrylic.com", "szcrealink.com", "qingyumai.com",
  "custom-displays.com", "displayinchina.com", "sk-display.com",
  "xmqunyi.com", "epicsourcing.co", "epicsourcing.ai", "epicsourcing.com.au",
  "epicsourcing.co.nz", "epicsourcing.co.uk", "sourcingally.com",
]);

/** Already contacted on 2026-11-30 or researched on 2026-11-28. */
const SEEN = new Set([
  "kingscope.com", "acrylicfabworks.com", "toplinktec.com", "clearmaxpro.com",
  "longwindisplay.com", "customacrylicproduct.com", "apacrylic.com",
  "kokoquest.com", "popai.co.uk", "cnplasacrylic.com", "sourcifychina.com",
  "newstardisplay.com", "midlandplastics.com", "bizator.com", "scubefixtures.com",
  "toylandeu.com", "glass-cabinets.com", "chinamakershub.com",
  "digital-marketing-for-manufacturers.com", "lbfshowcase.com", "thepocketprice.com",
  "wowpopdisplay.com",
]);

/** Social / affiliate / tracking — not editorial citations. */
const NOISE = /facebook|instagram|twitter|x\.com|tiktok|pinterest|youtube|linkedin|wa\.me|whatsapp|calendly|cdn\.|themes\.shopify|apps\.shopify|amazon\.com|ebay|g\.co|beian|google-analytics|doubleclick|shopify/i;

const CANDIDATES = [
  ["sk-display.com", "https://www.sk-display.com/news/shownews.php?id=654"],
  ["bishopfixtures.com", "https://www.bishopfixtures.com/sustainable-fixture-design-in-retail-stores"],
  ["arxdisplay.com", "https://arxdisplay.com/insights/retail-display-materials-guide/"],
  ["apexstoresolutions.com", "https://www.apexstoresolutions.com/news/sustainable-display-fixtures-a-strategic-guide-for-long-term-retail-excellence"],
  ["creatorsandmakers.com", "https://www.creatorsandmakers.com/?p=6783/"],
  ["luxeshowcases.com", "https://www.luxeshowcases.com/museum-display-case-requirements.html"],
  ["bayleaffm.com", "https://bayleaffm.com/news-and-insights/protecting-surfaces-and-displays-in-galleries-and-museums-in-london"],
  ["partsmastery.com", "https://partsmastery.com/?p=8072/"],
  ["pom-material.com", "https://pom-material.com/blog/pmma-properties"],
  ["clarwe.com", "https://www.clarwe.com/materials/cnc-machining/acrylic"],
  ["rapid-protos.com", "https://www.rapid-protos.com/what-is-acrylic/"],
  ["exlongplastics.com", "https://exlongplastics.com/extruded-pmma-vs-petg-vs-polycarbonate-tubes-for-premium-packaging"],
  ["ukpackchina.com", "https://ukpackchina.com/plastic-cosmetic-packaging-materials"],
  ["ermax-design.com", "https://ermax-design.com/choosing-plastic-beyond-resin-codes-recycling-myths"],
  ["bioplasticsgroup.com", "https://www.bioplasticsgroup.com/blog/guide-to-choosing-clear-plastic-for-projects"],
  ["sanait.com", "https://www.sanait.com/?p=25326"],
  ["hdcmfg.com", "https://hdcmfg.com/?p=43137/"],
  ["alpine-mold.com", "https://www.alpine-mold.com/pmma-plastic.html"],
  ["leadmachinery.net", "https://leadmachinery.net/acrylic-vs-plastic-for-b2b-buyers-smart-sourcing/"],
  ["sourcingally.com", "https://sourcingally.com/en/blog/sourcing-retail-display-fixtures-from-china"],
  ["globetv.app", "https://globetv.app/news/custom-retail-display-stands-a-procurement-guide-for-retail-buyers"],
  ["htnxt.com", "https://www.htnxt.com/page/Metal-vs-Metal-and-Wood-Display-Fixtures-Buyer-Comparison.html"],
  ["sundayknight.com", "https://www.sundayknight.com/how-to-choose-acrylic-manufacturer/"],
  ["west-af.net", "https://www.west-af.net/retail-display-manufacturer-guide-what-to-look-for-in-2026"],
];

const stripTags = (s) =>
  s
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&rsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

const results = [];

for (const [host, url] of CANDIDATES) {
  const rec = {
    host, url, status: 0, finalUrl: "", title: "",
    selfLinks: 0, editorialOutbound: 0, editorialHosts: [],
    competitorOutbound: 0, evidence: [], wordCount: 0, skip: null,
  };

  if (COMPETITORS.has(host)) {
    rec.skip = "competitor — excluded by the 11-28 rules";
    results.push(rec);
    console.log(`⛔ ${host} — skipped (competitor)`);
    continue;
  }
  if (SEEN.has(host)) {
    rec.skip = "already researched or contacted";
    results.push(rec);
    console.log(`⛔ ${host} — skipped (already seen)`);
    continue;
  }

  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 25000);
    const res = await fetch(url, {
      headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" },
      signal: ctrl.signal,
      redirect: "follow",
    });
    clearTimeout(t);
    rec.status = res.status;
    rec.finalUrl = res.url;
    if (!res.ok) {
      rec.skip = `http ${res.status}`;
      results.push(rec);
      console.log(`❌ [${res.status}] ${host}`);
      continue;
    }
    const html = await res.text();

    const tm = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    rec.title = tm ? stripTags(tm[1]).slice(0, 170) : "";

    // Classify every anchor: self vs. editorial vs. competitor vs. noise
    const selfHost = new URL(rec.finalUrl).hostname.replace(/^www\./, "");
    const editorial = new Map();
    let self = 0, comp = 0;
    for (const m of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>/gi)) {
      let href = m[1];
      if (!/^https?:/i.test(href)) continue;
      let h, full;
      try {
        full = new URL(href);
        h = full.hostname.replace(/^www\./, "");
      } catch { continue; }
      if (h.includes("maxcustomacrylics.com")) continue;
      if (h === selfHost) { self++; continue; }
      if (NOISE.test(h)) continue;
      if (COMPETITORS.has(h) || /acrylic|display|fixture|packag|plastic|mold|mould/i.test(h)) { comp++; continue; }
      editorial.set(h, (editorial.get(h) || 0) + 1);
    }
    rec.selfLinks = self;
    rec.editorialOutbound = [...editorial.values()].reduce((a, b) => a + b, 0);
    rec.editorialHosts = [...editorial.entries()].sort((a, b) => b[1] - a[1]).map(([h, n]) => `${h}×${n}`);
    rec.competitorOutbound = comp;

    const text = stripTags(html);
    rec.wordCount = text.split(/\s+/).filter(Boolean).length;
    const sentences = text
      .split(/(?<=[.!?])\s+(?=[A-Z"'(])/)
      .map((s) => s.trim())
      .filter((s) => s.length > 70 && s.length < 460);
    const strong = /\b(acrylic|PMMA|perspex|plexiglass|CNC|laser cut|diamond polish|extruded|cast acrylic|polycarbonate)\b/i;
    const ctx = /\b(supplier|manufacturer|source|sourc|procure|buy|pick|choose|select|vendor|quote|sample|prototype|tolerance|quality control|QC|lead time|MOQ|certif|standard|guide|checklist|spec)\w*/i;
    rec.evidence = sentences.filter((s) => strong.test(s) && ctx.test(s)).slice(0, 14);

    results.push(rec);
    console.log(
      `✅ [${rec.status}] ${host.padEnd(24)} self=${String(self).padStart(3)} editorial=${String(rec.editorialOutbound).padStart(3)} comp=${String(comp).padStart(2)} w=${String(rec.wordCount).padStart(6)} | ${rec.title.slice(0, 56)}`,
    );
  } catch (e) {
    rec.skip = String(e.message).slice(0, 60);
    results.push(rec);
    console.log(`❌ [ERR] ${host} — ${rec.skip}`);
  }
}

fs.mkdirSync("audits/linking-opportunities", { recursive: true });
fs.writeFileSync(
  "audits/linking-opportunities/new-prospects-2026-12-01.json",
  JSON.stringify(results, null, 2),
);
const ok = results.filter((r) => !r.skip && r.status === 200);
console.log(`\nusable: ${ok.length} / ${results.length}`);
console.log("editorial-outbound rank:");
ok.sort((a, b) => b.editorialOutbound - a.editorialOutbound)
  .forEach((r) => console.log(`  ${String(r.editorialOutbound).padStart(3)}  ${r.host.padEnd(24)} ${r.title.slice(0, 58)}`));
