/**
 * Count the site's own outbound external links.
 *
 * "外链" can mean either direction, so this measures the other one: links on
 * maxcustomacrylics.com that point at other domains. Crawls the live site
 * (read-only) and classifies each <a href> as internal or external.
 */
const BASE = "https://www.maxcustomacrylics.com";
const UA =
  "Mozilla/5.0 (compatible; OutboundAudit/1.0; +https://www.maxcustomacrylics.com)";

const seen = new Set();
const pages = [];
const external = new Map(); // host -> {count, nofollow, sample}
let internalTotal = 0;

function norm(href, pageUrl) {
  try {
    return new URL(href, pageUrl).href;
  } catch {
    return null;
  }
}

async function crawl(url) {
  if (seen.has(url) || seen.size > 160) return;
  seen.add(url);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  let html;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA },
      signal: ctrl.signal,
      redirect: "follow",
    });
    if (!res.ok) return;
    html = await res.text();
  } catch {
    return;
  } finally {
    clearTimeout(t);
  }

  pages.push(url);

  // Anchors
  const aRe = /<a\b([^>]*)>/gi;
  let m;
  while ((m = aRe.exec(html))) {
    const attrs = m[1];
    const hm = attrs.match(/href\s*=\s*["']([^"']*)["']/i);
    if (!hm) continue;
    const abs = norm(hm[1], url);
    if (!abs) continue;
    if (abs.startsWith(BASE) || abs.includes("maxcustomacrylics.com")) {
      internalTotal++;
      continue;
    }
    if (!abs.startsWith("http")) continue;
    const host = new URL(abs).hostname.replace(/^www\./, "");
    const nofollow = /rel\s*=\s*["'][^"']*nofollow/i.test(attrs);
    const rec = external.get(host) || { count: 0, nofollow: 0, sample: abs };
    rec.count++;
    if (nofollow) rec.nofollow++;
    external.set(host, rec);
  }

  // Same-page anchors (hreflang / hash links) are not outlinks.
  // Discover more pages from internal links.
  const linkRe = /href\s*=\s*["'](\/en[^"']*)["']/gi;
  const queue = [];
  while ((m = linkRe.exec(html))) {
    const abs = norm(m[1], url);
    if (abs && !seen.has(abs)) queue.push(abs);
  }
  for (const q of queue.slice(0, 40)) {
    if (seen.size >= 160) break;
    await crawl(q);
  }
}

await crawl(`${BASE}/en`);

console.log("══════ OUTBOUND EXTERNAL LINKS ══════");
console.log(`pages crawled : ${pages.length}`);
console.log(`internal links: ${internalTotal}`);
console.log(`external links: ${[...external.values()].reduce((n, r) => n + r.count, 0)}`);
console.log(`unique hosts  : ${external.size}`);
console.log("");
if (external.size === 0) {
  console.log("⚠️  ZERO outbound external links across the whole crawl.");
} else {
  const rows = [...external.entries()].sort((a, b) => b[1].count - a[1].count);
  for (const [host, r] of rows) {
    console.log(
      `${String(r.count).padStart(4)}  ${host.padEnd(38)} nofollow:${r.nofollow}  ${r.sample}`,
    );
  }
}
