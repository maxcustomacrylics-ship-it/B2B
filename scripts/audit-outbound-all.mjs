/**
 * Exhaustive outbound-link audit over every URL in the sitemap.
 *
 * The recursive crawl earlier stopped at its page cap, so this walks the
 * sitemap directly instead. Reports external hosts, separating the WhatsApp
 * click-to-chat links (a CTA, not an editorial citation) from real citations.
 */
const SITEMAP = "https://www.maxcustomacrylics.com/sitemap.xml";
const UA =
  "Mozilla/5.0 (compatible; OutboundAudit/2.0; +https://www.maxcustomacrylics.com)";

const smRes = await fetch(SITEMAP, { headers: { "User-Agent": UA } });
const sm = await smRes.text();
const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
console.log(`sitemap urls: ${urls.length}\n`);

const hosts = new Map(); // host -> {n, nofollow, editorial:[], sample}
let pagesOk = 0;
let pagesFail = 0;
let editorialTotal = 0;

for (const url of urls) {
  let html;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 20000);
    const res = await fetch(url, {
      headers: { "User-Agent": UA },
      signal: ctrl.signal,
      redirect: "follow",
    });
    clearTimeout(t);
    if (!res.ok) {
      pagesFail++;
      continue;
    }
    html = await res.text();
    pagesOk++;
  } catch {
    pagesFail++;
    continue;
  }

  const aRe = /<a\b([^>]*)>/gi;
  let m;
  while ((m = aRe.exec(html))) {
    const attrs = m[1];
    const hm = attrs.match(/href\s*=\s*["']([^"']+)["']/i);
    if (!hm) continue;
    let href = hm[1];
    if (!/^https?:/i.test(href)) continue;
    let host;
    try {
      host = new URL(href).hostname.replace(/^www\./, "");
    } catch {
      continue;
    }
    if (host.includes("maxcustomacrylics.com")) continue;

    const nofollow = /rel\s*=\s*["'][^"']*nofollow/i.test(attrs);
    const rec = hosts.get(host) || { n: 0, nofollow: 0, sample: href, pages: new Set() };
    rec.n++;
    if (nofollow) rec.nofollow++;
    rec.pages.add(url);
    hosts.set(host, rec);
  }
}

const isWhatsApp = (h) => h === "wa.me" || h.endsWith(".whatsapp.com");
const wa = [...hosts.entries()].filter(([h]) => isWhatsApp(h));
const editorial = [...hosts.entries()].filter(([h]) => !isWhatsApp(h));

console.log("══════ EXTERNAL HOSTS (all sitemap pages) ══════");
console.log(`pages fetched ok : ${pagesOk}`);
console.log(`pages failed     : ${pagesFail}`);
console.log(`total external <a> : ${[...hosts.values()].reduce((n, r) => n + r.n, 0)}`);
console.log(`unique hosts        : ${hosts.size}`);
console.log("");
console.log(`WhatsApp CTA links : ${wa.reduce((n, [, r]) => n + r.n, 0)} across ${wa.length} host(s)`);
console.log(`EDITORIAL outlinks  : ${editorial.reduce((n, [, r]) => n + r.n, 0)} across ${editorial.length} host(s)`);
console.log("");

if (editorial.length === 0) {
  console.log("⚠️  ZERO editorial outbound links — no page cites an external source.");
} else {
  for (const [host, r] of editorial.sort((a, b) => b[1].n - a[1].n)) {
    console.log(`  ${String(r.n).padStart(4)}  ${host}`);
    console.log(`        nofollow:${r.nofollow}  on ${r.pages.size} page(s)`);
    console.log(`        e.g. ${r.sample}`);
  }
}
