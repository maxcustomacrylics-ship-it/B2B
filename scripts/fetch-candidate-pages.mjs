// Fetch candidate prospect pages and extract main readable text + outbound links.
// Method: raw HTTP GET (server-rendered HTML). No browser rendering.
import { writeFileSync } from "node:fs";

const urls = process.argv.slice(2);
const OUT = "audits/linking-opportunities";

function strip(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ");
}

function textOf(html) {
  return strip(html)
    .replace(/<\/(p|div|h1|h2|h3|h4|li|tr|section|article|br)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#8217;|&rsquo;/g, "'")
    .replace(/&#8211;|&ndash;/g, "-")
    .replace(/[ \t]+/g, " ")
    .split("\n")
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .join("\n");
}

function titleOf(html) {
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (h1) {
    const t = textOf(h1[1]).split("\n")[0];
    if (t) return t;
  }
  const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return t ? textOf(t[1]).split("\n")[0] : "";
}

function linksOf(html) {
  const out = [];
  const re = /<a\s[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const label = textOf(m[2]).split("\n")[0] || "";
    out.push({ href: m[1], label: label.slice(0, 120) });
  }
  return out;
}

const results = [];
for (const url of urls) {
  const rec = { url, ok: false };
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: {
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Safari/537.36",
        accept: "text/html,application/xhtml+xml",
        "accept-language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(30000),
    });
    rec.status = res.status;
    rec.finalUrl = res.url;
    const html = await res.text();
    rec.bytes = html.length;
    rec.title = titleOf(html);
    rec.text = textOf(html);
    rec.links = linksOf(html);
    rec.ok = res.ok;
  } catch (e) {
    rec.error = String(e && e.message ? e.message : e);
  }
  results.push(rec);
  console.log(
    `${rec.ok ? "OK " : "FAIL"} ${rec.status || ""} ${rec.title || rec.error || ""} :: ${url}`
  );
}

import { existsSync, readFileSync } from "node:fs";
const FILE = `${OUT}/candidate-pages.json`;
const merged = new Map();
if (existsSync(FILE)) {
  for (const r of JSON.parse(readFileSync(FILE, "utf8"))) merged.set(r.url, r);
}
for (const r of results) merged.set(r.url, r);
writeFileSync(FILE, JSON.stringify([...merged.values()], null, 2), "utf8");
console.log(`\nwrote ${OUT}/candidate-pages.json (${results.length} pages)`);
