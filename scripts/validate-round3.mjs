/**
 * Round 3 validation — the strongest candidates surfaced by the citation-
 * habit searches.
 *
 * The filter that matters: an editor who links to astm.org / iso.org /
 * regulations is making *editorial* citations, and will accept a technical
 * source. A site whose only outbound links are its own nav has no link slot
 * no matter how good the topic fit.
 */
import fs from "fs";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const NOISE = /facebook|instagram|twitter|^x\.com$|tiktok|pinterest|youtube|linkedin|wa\.me|whatsapp|calendly|cdn\.|themes\.shopify|apps\.shopify|amazon\.com|ebay|^g\.co$|beian|google-analytics|doubleclick|^shopify\.com$|livechat|customerportal|trustpilot|reddit|^dmca\.com$|socialarks/i;

/** Competitors: sell custom acrylic fabricated parts. */
const COMPETITORS = new Set([
  "sanait.com", "sundayknight.com", "vmdisplaysolution.com", "sk-display.com",
  "s-k.ltd", "yingnet.com", "professionalacrylic.com", "aochuangsign.com",
  "plastifab.com.au", "acrplas.com", "vigodisplay.com", "iyubocustom.com",
  "wowpopdisplay.com", "samtop.com", "precisionretailgroup.com", "jtpcsheet.com",
  "allaboutacrylic.com", "advent.com.sg", "eathealthy365.com", "zigpac.com",
  "toyinltd.com", "wetopacrylic.com", "flacrylic.com", "apacrylic.com",
  "acrylicfabworks.com", "bocegifts.com", "jayiacrylic.com", "toylandeu.com",
  "customacrylicproducts.com", "acrylic-displays.com", "pop82.com",
  "popdisplaycr.com", "hqacrylic.com", "rpplexiglass.com", "akrylixpress.com",
  "ttpasticland.com", "lexiodisplay.com", "sunzendisplay.com", "heycalico.com",
  "longwindisplay.com", "toplinktec.com", "customacrylicproduct.com",
  "chinovdisplays.com", "popdisplaystands.com", "cnplasacrylic.com", "kingscope.com",
  "wowpopdisplay.com", "greatacrylics.com", "youlianzsdisplay.com", "youmarts.com",
  "huaxindisplay.com", "hicodisplay.com", "zsysdisplay.com", "mabolodisplay.com",
  "akrylix.com", "geminibuildsit.com", "museoshowcase.com", "lbfshowcase.com",
  "toylandeu.com", "grandviewacrylic.com", "szcrealink.com", "qingyumai.com",
  "custom-displays.com", "displayinchina.com", "xmqunyi.com", "sourcingally.com",
  "epicsourcing.co", "ukpackchina.com", "leadmachinery.net", "luxeshowcases.com",
  "bishopfixtures.com", "clarwe.com", "globetv.app", "zsguanyi.com",
  "htnxt.com", "west-af.net", "aapex.cn", "apexstoresolutions.com",
]);

const SEEN = new Set([
  "kingscope.com", "acrylicfabworks.com", "toplinktec.com", "clearmaxpro.com",
  "longwindisplay.com", "customacrylicproduct.com", "apacrylic.com",
  "kokoquest.com", "popai.co.uk", "cnplasacrylic.com", "sourcifychina.com",
  "newstardisplay.com", "midlandplastics.com", "bizator.com", "scubefixtures.com",
  "toylandeu.com", "glass-cabinets.com", "chinamakershub.com",
  "digital-marketing-for-manufacturers.com", "lbfshowcase.com", "thepocketprice.com",
  "wowpopdisplay.com",
]);

const CANDIDATES = [
  ["crispsign.com", "https://crispsign.com/blog/storefront-sign-materials-comparison"],
  ["cherubox.com", "https://www.cherubox.com/posts/packaging-inserts-guide"],
  ["mufeedpack.com", "https://mufeedpack.com/?p=5239"],
  ["gmsindustries.com", "https://gmsindustries.com/feeds/blog/design-custom-product-inserts-packaging"],
  ["packccp.com", "https://packccp.com/?p=21079/"],
  ["winpackprinting.com", "https://www.winpackprinting.com/blog/how-custom-packaging-inserts-grow-e-commerce-brands.html"],
  ["gdmrfoundation.com", "https://www.gdmrfoundation.com/how-to-choose-the-best-sign-fabrication-provider-in-kerala"],
  ["pom-material.com", "https://pom-material.com/blog/material-pmma-guide"],
  ["alpine-mold.com", "https://www.alpine-mold.com/pmma-plastic.html"],
  ["partsmastery.com", "https://partsmastery.com/?p=8072/"],
  ["clarwe.com", "https://www.clarwe.com/materials/cnc-machining/acrylic"],
  ["creatorsandmakers.com", "https://www.creatorsandmakers.com/blog/visual-merchandising-trends-2026/"],
  ["sourcingally.com", "https://sourcingally.com/en/blog/sourcing-retail-display-fixtures-from-china"],
  ["sanait.com", "https://www.sanait.com/what-is-acrylic/"],
  ["sundayknight.com", "https://www.sundayknight.com/how-to-choose-acrylic-manufacturer/"],
  ["west-af.net", "https://www.west-af.net/retail-display-manufacturer-guide-what-to-look-for-in-2026"],
  ["luxeshowcases.com", "https://www.luxeshowcases.com/museum-display-case-requirements.html"],
  ["apexstoresolutions.com", "https://www.apexstoresolutions.com/news/sustainable-display-fixtures-a-strategic-guide-for-long-term-retail-excellence/"],
];

const stripTags = (s) =>
  s.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&rsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"').replace(/\s+/g, " ").trim();

const AUTHORITIES = /^(iso\.org|astm\.org|www\.astm\.org|en\.wikipedia\.org|www\.wikipedia\.org|fda\.gov|www\.fda\.gov|ons\.gov\.uk|deloitte\.com|www\.deloitte\.com|europa\.eu|ec\.europa\.eu|gov\.uk|www\.gov\.uk|canada\.ca|nist\.gov|ptonline\.com|thomasnet\.com|ul\.com|iisd\.org|pmda\.gov\.uk|bsigroup\.com|nist\.gov|sgs\.com|intertek\.com|tuv\.com|rei\.org|cci-canada\.gc\.ca|canada\.ca|nationalarchives\.gov\.uk|collectionstrust\.org\.uk|americanhistory\.si\.edu|si\.edu|w3\.org|scholar\.google\.com|researchgate\.net|semanticscholar\.org|doi\.org|sciencedirect\.com|springer\.com|nature\.com|wiley\.com|tandfonline\.com|mdpi\.com|nist\.gov|energy\.gov|epa\.gov|cpsc\.gov|fcc\.gov|ftc\.gov|ftc\.gov|uspto\.gov|iso\.org)$/i;

const results = [];

for (const [host, url] of CANDIDATES) {
  const rec = { host, url, status: 0, finalUrl: "", title: "", editorial: 0, authority: 0,
                editorialHosts: [], authorityHosts: [], selfLinks: 0, compLinks: 0,
                evidence: [], skip: null };

  if (COMPETITORS.has(host)) { rec.skip = "competitor"; results.push(rec); console.log(`⛔ ${host} — competitor`); continue; }
  if (SEEN.has(host)) { rec.skip = "already seen"; results.push(rec); console.log(`⛔ ${host} — already seen`); continue; }

  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 25000);
    const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" }, signal: ctrl.signal, redirect: "follow" });
    clearTimeout(t);
    rec.status = res.status; rec.finalUrl = res.url;
    if (!res.ok) { rec.skip = `http ${res.status}`; results.push(rec); console.log(`❌ [${res.status}] ${host}`); continue; }
    const html = await res.text();
    rec.title = stripTags((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [, ""])[1]).slice(0, 170);

    const selfHost = new URL(res.url).hostname.replace(/^www\./, "");
    const ed = new Map();
    for (const m of html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)) {
      let href = m[1];
      if (!/^https?:/i.test(href)) continue;
      let h;
      try { h = new URL(href).hostname.replace(/^www\./, ""); } catch { continue; }
      if (h.includes("maxcustomacrylics.com")) continue;
      if (selfHost === h || selfHost.endsWith("." + h) || h.endsWith("." + selfHost)) { rec.selfLinks++; continue; }
      if (NOISE.test(h)) continue;
      ed.set(h, (ed.get(h) || 0) + 1);
    }
    rec.editorial = [...ed.values()].reduce((a, b) => a + b, 0);
    rec.editorialHosts = [...ed.entries()].sort((a, b) => b[1] - a[1]).map(([h, n]) => `${h}×${n}`);
    rec.authority = [...ed.keys()].filter((h) => AUTHORITIES.test(h)).length;
    rec.authorityHosts = [...ed.keys()].filter((h) => AUTHORITIES.test(h));

    const text = stripTags(html);
    const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z"'(])/).map((s) => s.trim());
    const strong = /\b(acrylic|PMMA|perspex|plexiglass|CNC|laser cut|diamond polish|extruded|cast acrylic|polycarbonate)\b/i;
    const ctx = /\b(supplier|manufacturer|source|sourc|procure|buy|pick|choose|select|vendor|quote|sample|prototype|tolerance|quality|lead time|MOQ|certif|standard|guide|checklist|spec|material)/i;
    rec.evidence = sentences.filter((s) => s.length > 80 && s.length < 480 && strong.test(s) && ctx.test(s)).slice(0, 12);

    results.push(rec);
    console.log(`✅ [${rec.status}] ${host.padEnd(24)} editorial=${String(rec.editorial).padStart(3)} authority=${String(rec.authority).padStart(2)} self=${String(rec.selfLinks).padStart(3)} | ${rec.title.slice(0, 54)}`);
    if (rec.authorityHosts.length) console.log(`      权威外链: ${rec.authorityHosts.join(", ")}`);
    else if (rec.editorialHosts.length) console.log(`      编辑外链: ${rec.editorialHosts.slice(0, 8).join(", ")}`);
  } catch (e) {
    rec.skip = String(e.message).slice(0, 60); results.push(rec);
    console.log(`❌ [ERR] ${host} — ${rec.skip}`);
  }
}

fs.mkdirSync("audits/linking-opportunities", { recursive: true });
fs.writeFileSync("audits/linking-opportunities/round3-2026-12-01.json", JSON.stringify(results, null, 2));
console.log("\n── rank by editorial citation habit ──");
results.filter((r) => !r.skip && r.status === 200)
  .sort((a, b) => b.editorial - a.editorial)
  .forEach((r) => console.log(`  ${String(r.editorial).padStart(3)} ed / ${String(r.authority).padStart(2)} auth  ${r.host.padEnd(24)} ${r.title.slice(0, 52)}`));
