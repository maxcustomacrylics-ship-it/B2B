// Read-only inspection of case_studies + product category distribution.
import { query } from "./db.mjs";
import { writeFileSync, mkdirSync } from "node:fs";

const cats = await query("products", "category");
const dist = {};
for (const c of cats) dist[c.category] = (dist[c.category] || 0) + 1;

const cases = await query("case_studies", "*");
const summary = cases.map((c) => ({
  slug: c.slug,
  title: c.title,
  industry: c.industry,
  client: c.client,
  challenge: c.challenge,
  solution: c.solution,
  results: c.results,
  image: c.image,
  images: c.images,
  specs: c.specs,
  keys: Object.keys(c),
}));

mkdirSync("audits/batch3-local", { recursive: true });
writeFileSync(
  "audits/batch3-local/case-studies.json",
  JSON.stringify(summary, null, 2),
  "utf8"
);
writeFileSync(
  "audits/batch3-local/product-categories.json",
  JSON.stringify(dist, null, 2),
  "utf8"
);

console.log("categories:", JSON.stringify(dist));
console.log("cases:", cases.length);
console.log("case keys:", Object.keys(cases[0] || {}).join(", "));
for (const c of summary) {
  console.log(
    `\n--- ${c.slug}\n    title: ${c.title}\n    industry: ${c.industry}\n    client: ${c.client}\n    challenge: ${String(c.challenge).slice(0, 200)}\n    solution len: ${String(c.solution).length}  results len: ${String(c.results).length}\n    image: ${c.image}\n    images: ${JSON.stringify(c.images)}\n    specs: ${JSON.stringify(c.specs)}`
  );
}
