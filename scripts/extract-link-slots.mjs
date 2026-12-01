/**
 * Extract the *link slots* on each candidate page: every outbound external
 * link with its anchor text and the surrounding sentence.
 *
 * The question that decides outreach viability is not "how many links does
 * this page have" but "what kind of link does this editor already make,
 * and to whom?" If they cite standards bodies (astm.org, iso.org) we can
 * propose material data. If they list suppliers (a competitor's guide),
 * we can propose our guide. That evidence comes from the anchor + context.
 */
import fs from "fs";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const PAGES = [
  ["sanait.com", "https://www.sanait.com/what-is-acrylic/"],
  ["sundayknight.com", "https://www.sundayknight.com/how-to-choose-acrylic-manufacturer/"],
  ["creatorsandmakers.com", "https://www.creatorsandmakers.com/blog/visual-merchandising-trends-2026/"],
  ["west-af.net", "https://www.west-af.net/retail-display-manufacturer-guide-what-to-look-for-in-2026"],
  ["ukpackchina.com", "https://www.ukpackchina.com/cosmetic-packaging-materials/"],
  ["globetv.app", "https://globetv.app/news/custom-retail-display-stands-a-procurement-guide-for-retail-buyers"],
  ["htnxt.com", "https://www.htnxt.com/page/Metal-vs-Metal-and-Wood-Display-Fixtures-Buyer-Comparison.html"],
  ["apexstoresolutions.com", "https://www.apexstoresolutions.com/news/sustainable-display-fixtures-a-strategic-guide-for-long-term-retail-excellence/"],
  ["luxeshowcases.com", "https://www.luxeshowcases.com/museum-display-case-requirements.html"],
  ["bishopfixtures.com", "https://www.bishopfixtures.com/sustainable-fixture-design-in-retail-stores"],
  ["partsmastery.com", "https://partsmastery.com/?p=8072/"],
  ["alpine-mold.com", "https://www.alpine-mold.com/pmma-plastic.html"],
  ["clarwe.com", "https://www.clarwe.com/materials/cnc-machining/acrylic"],
  ["leadmachinery.net", "https://leadmachinery.net/acrylic-vs-plastic-for-b2b-buyers-smart-sourcing/"],
];

const stripTags = (s) =>
  s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

const out = [];

for (const [host, url] of PAGES) {
  const rec = { host, url, title: "", slots: [], bodyExcerpts: [] };
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 25000);
    const res = await fetch(url, {
      headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9" },
      signal: ctrl.signal,
      redirect: "follow",
    });
    clearTimeout(t);
    if (!res.ok) { rec.error = `http ${res.status}`; out.push(rec); continue; }
    const html = await res.text();
    const tm = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    rec.title = tm ? stripTags(tm[1]) : "";

    const selfHost = new URL(res.url).hostname.replace(/^www\./, "");

    // Each anchor with its surrounding text
    const anchors = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)];
    for (const m of anchors) {
      const attrs = m[1];
      const inner = m[2];
      const hm = attrs.match(/href=["']([^"']+)["']/i);
      if (!hm) continue;
      let href = hm[1];
      if (!/^https?:/i.test(href)) continue;
      let h;
      try { h = new URL(href).hostname.replace(/^www\./, ""); } catch { continue; }
      // Skip the site's own domain INCLUDING language subdomains
      if (selfHost === h || selfHost.endsWith("." + h) || h.endsWith("." + selfHost)) continue;
      if (h.includes("maxcustomacrylics.com")) continue;

      // Context: 160 chars before and after the anchor
      const idx = m.index;
      const before = stripTags(html.slice(Math.max(0, idx - 320), idx)).slice(-260);
      const after = stripTags(html.slice(idx + m[0].length, idx + m[0].length + 260)).slice(0, 260);

      rec.slots.push({
        host: h,
        href,
        anchor: stripTags(inner).slice(0, 120),
        context: `${before} [${stripTags(inner).slice(0, 90)}] ${after}`.trim(),
      });
    }

    // Body passages that mention us-relevant topics
    const text = stripTags(html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " "));
    const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z"'(])/).map((s) => s.trim());
    const strong = /\b(acrylic|PMMA|perspex|plexiglass|CNC|laser cut|diamond polish|extruded|cast acrylic|polycarbonate)\b/i;
    const ctx = /\b(supplier|manufacturer|source|sourc|procure|buy|pick|choose|select|vendor|quote|sample|prototype|tolerance|quality control|lead time|MOQ|certif|standard|guide|checklist|spec)/i;
    rec.bodyExcerpts = sentences
      .filter((s) => s.length > 80 && s.length < 500 && strong.test(s) && ctx.test(s))
      .slice(0, 10);
  } catch (e) {
    rec.error = String(e.message).slice(0, 60);
  }
  out.push(rec);
}

fs.mkdirSync("audits/linking-opportunities", { recursive: true });
fs.writeFileSync(
  "audits/linking-opportunities/link-slots-2026-12-01.json",
  JSON.stringify(out, null, 2),
);

for (const r of out) {
  if (r.error) { console.log(`❌ ${r.host} — ${r.error}`); continue; }
  const hosts = [...new Set(r.slots.map((s) => s.host))];
  console.log(`\n${"═".repeat(76)}\n${r.host} — ${r.title.slice(0, 70)}`);
  console.log(`  外部链接 ${r.slots.length} 条 → ${hosts.length} 个域`);
  const byHost = {};
  r.slots.forEach((s) => { byHost[s.host] = (byHost[s.host] || 0) + 1; });
  console.log("  " + Object.entries(byHost).sort((a, b) => b[1] - a[1]).map(([h, n]) => `${h}×${n}`).join("  "));
  r.slots.slice(0, 4).forEach((s) => {
    console.log(`   ▸ [${s.host}] anchor="${s.anchor.slice(0, 70)}"`);
    console.log(`     …${s.context.slice(0, 200)}…`);
  });
}
