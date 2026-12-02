/**
 * Build one brief file per category for the per-product content writers.
 *
 * Each brief lists the products in a category with:
 *   · the slug — the ground truth for what the product is
 *   · the name the page should use
 *   · the current database description, as background
 *   · a flag when the live name/description describe a different product
 *     (the original import wrote them to the wrong rows; the corrections in
 *     batch3-products.sql have not been applied yet)
 *
 * Output: .tmp/brief-<file>.json
 */
import fs from "fs";
import { parseBatch3 } from "./lib/batch3-products.mjs";

const raw = JSON.parse(fs.readFileSync(".tmp/products-raw.json", "utf-8"));
const fix = parseBatch3();

// Which live pages get a 301 and are therefore not written at all.
const REDIRECTED = new Set(["lockable-box"]);

const GROUPS = {
  "custom-acrylic": (ps) => ps.slice(0, 11),
  "acrylic-boxes": (ps) => ps.slice(0, 16),
  "acrylic-boxes-b": (ps) => ps.slice(16, 31),
  "acrylic-displays": (ps) => ps.slice(0, 14),
  "acrylic-displays-b": (ps) => ps.slice(14, 28),
  "acrylic-home-office": (ps) => ps.slice(0, 13),
  "acrylic-awards-gifts": (ps) => ps.slice(0, 10),
  "acrylic-signage": (ps) => ps.slice(0, 9),
  "acrylic-furniture": (ps) => ps.slice(0, 6),
  "acrylic-trophies": (ps) => ps.slice(0, 4),
  "acrylic-accessories": (ps) => ps.slice(0, 3),
};

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const byCat = {};
for (const p of raw) {
  if (REDIRECTED.has(p.slug)) continue;
  (byCat[p.category] = byCat[p.category] || []).push(p);
}

fs.mkdirSync(".tmp", { recursive: true });

for (const [group, pick] of Object.entries(GROUPS)) {
  const cat = group.replace(/-b$/, "");
  const list = pick(byCat[cat] || []);
  const products = list.map((p) => {
    const f = fix[p.slug] || {};
    const liveName = p.name;
    const wantedName = f.name || liveName;
    const nameIsWrong = norm(liveName) !== norm(wantedName);
    return {
      slug: p.slug,
      name: wantedName,
      category: f.category || p.category,
      live_name: liveName,
      live_description: p.description,
      live_description_is_wrong: nameIsWrong,
    };
  });
  fs.writeFileSync(`.tmp/brief-${group}.json`, JSON.stringify(products, null, 2));
  console.log(`${group.padEnd(22)} ${products.length} products → .tmp/brief-${group}.json`);
}
