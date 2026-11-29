// Extract evidence passages + outbound links from fetched candidate pages.
import { readFileSync } from "node:fs";

const d = JSON.parse(readFileSync("audits/linking-opportunities/candidate-pages.json", "utf8"));
const KEY = /acrylic|supplier|vendor|manufacturer|fabricat|source|vet|choos|qualif|lead time|MOQ|minimum order|sample|prototype|tolerance|finish|polish/i;

for (const p of d) {
  if (!p.ok || !p.text) continue;
  console.log("\n\n########## " + p.url);
  console.log("TITLE: " + p.title);
  const lines = p.text.split("\n");
  const hits = [];
  for (let i = 0; i < lines.length; i++) {
    if (KEY.test(lines[i]) && lines[i].length > 60) hits.push(i);
  }
  // print up to 25 non-overlapping windows
  let printed = 0;
  let last = -99;
  for (const i of hits) {
    if (printed >= 25) break;
    if (i - last < 3) continue;
    last = i;
    printed++;
    console.log("\n-- [" + i + "] " + lines[i].slice(0, 700));
  }
  const ext = p.links.filter(
    (l) => /^https?:\/\//i.test(l.href) && !/scubefixtures|glass-cabinets|bizator|toylandeu|akrylix|lbfshowcase|digital-marketing|wowpopdisplay|longwindisplay|packwins|chinamakershub|thepocketprice|google|facebook|linkedin|twitter|youtube|instagram|yelp|bing|schema\.org|w3\.org|wordpress|shopify|gstatic|doubleclick|cloudflare/i.test(l.href)
  );
  console.log("\n-- OUTBOUND LINKS (external, non-social): " + ext.length);
  for (const l of ext.slice(0, 40)) console.log("   " + (l.label || "").slice(0, 60) + " -> " + l.href);
}
