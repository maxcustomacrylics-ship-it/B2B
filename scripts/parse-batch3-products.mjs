/**
 * Parse SEO-Management/batch3-products.sql into a slug → {name, description,
 * category} map, so the pending product-data corrections can be applied
 * through the admin API instead of a hand-copied SQL run.
 *
 * The SQL was written on 2026-11-28 and has never been run: the live table
 * still carries the names and descriptions of the original import, and for 19
 * products those describe a completely different product than the URL does
 * (/en/products/menu-holder serving "Acrylic Tissue Box").
 *
 * Output: .tmp/batch3-products-map.json
 */
import fs from "fs";
import path from "path";

const SQL = fs.readFileSync(
  path.join(process.cwd(), "SEO-Management", "batch3-products.sql"),
  "utf-8",
);

// Statements are separated by the WHERE clause; the body may also contain
// the slug rename in stage 0.2, which is handled separately.
const stmtRe = /UPDATE\s+products\s+SET([\s\S]*?)WHERE\s+slug\s*=\s*'([^']+)'/gi;

function field(body, key) {
  // A quoted SQL string, with '' as the escaped quote.
  const quoted = new RegExp(`(?:^|[,\\s])${key}\\s*=\\s*'((?:[^']|'')*)'`, "i");
  const q = body.match(quoted);
  if (q) return q[1].replace(/''/g, "'").trim();
  return undefined;
}

const map = {};
let m;
while ((m = stmtRe.exec(SQL))) {
  const body = m[1];
  const slug = m[2].trim();
  const name = field(body, "name");
  const description = field(body, "description");
  const category = field(body, "category");
  if (!name && !description) continue; // the stage 0.2 slug rename
  if (!map[slug]) map[slug] = {};
  if (name) map[slug].name = name;
  if (description) map[slug].description = description;
  if (category) map[slug].category = category;
}

fs.mkdirSync(".tmp", { recursive: true });
fs.writeFileSync(".tmp/batch3-products-map.json", JSON.stringify(map, null, 2));

const names = Object.values(map).filter((v) => v.name).length;
const descs = Object.values(map).filter((v) => v.description).length;
const cats = Object.values(map).filter((v) => v.category).length;
console.log(`parsed ${Object.keys(map).length} slugs — name ${names}, description ${descs}, category ${cats}`);

const raw = JSON.parse(fs.readFileSync(".tmp/products-raw.json", "utf-8"));
let nameCh = 0, descCh = 0, catCh = 0, missing = 0;
for (const p of raw) {
  const e = map[p.slug];
  if (!e) { missing++; continue; }
  if (e.name && e.name !== p.name) nameCh++;
  if (e.description && e.description !== p.description) descCh++;
  if (e.category && e.category !== p.category) catCh++;
}
console.log(`vs live table — name would change ${nameCh}, description ${descCh}, category ${catCh}; slugs not in the SQL: ${missing}`);
const lens = Object.values(map).map((v) => v.description?.length).filter(Boolean).sort((a, b) => a - b);
console.log(`description length min ${lens[0]} / median ${lens[Math.floor(lens.length / 2)]} / max ${lens[lens.length - 1]}`);
console.log(`outside 110–160: ${lens.filter((x) => x < 110 || x > 160).length}`);
