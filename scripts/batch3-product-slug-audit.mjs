// Audit: does each product's slug agree with its name/description/category?
import { query } from "./db.mjs";

const GENERIC = new Set([
  "acrylic","custom","display","box","boxes","stand","stands","holder","holders",
  "case","cases","rack","racks","sign","signs","product","products","the","for",
  "and","with","new","of","a","an","to","in","on","by","panel","cover","storage",
]);

const CATEGORY_HINT = {
  "acrylic-displays": ["display","stand","holder","rack","plinth","pedestal","risers","base","organizer"],
  "acrylic-boxes":    ["box","boxes","case","cases","container","tray","package","packaging"],
  "acrylic-signs":    ["sign","signs","plate","name-plate","logo","directional","wayfinding"],
  "acrylic-trays-shelves": ["tray","trays","shelf","shelves","rack"],
  "protective-products-2": ["guard","shield","screen","cover","barrier","visor","protection","protective"],
  "acrylic-furniture": ["furniture","table","desk","chair","stool","shelf","wall"],
  "acrylic-trophies": ["trophy","trophies","award","plaque","medal","memento"],
  "acrylic-accessories": ["holder","organizer","accessory","accessories","stand","box","tray"],
  "custom-acrylic-products": [],
};

function tokens(s) {
  return (s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean);
}
function contentTokens(s) {
  return tokens(s).filter((t) => !GENERIC.has(t) && t.length > 2);
}

const rows = await query("products", "slug,name,description,category,specs");
console.log("total products:", rows.length);

const bad = [];
for (const p of rows) {
  const st = contentTokens(p.slug);
  const nt = contentTokens(p.name);
  const dt = contentTokens(p.description);
  const nameHit = st.filter((t) => nt.includes(t)).length;
  const descHit = st.filter((t) => dt.includes(t)).length;
  const ok = st.length === 0 || (nameHit / st.length >= 0.5);
  const catTokens = CATEGORY_HINT[p.category] || [];
  const catOk = catTokens.length === 0 || st.some((t) => catTokens.includes(t));
  if (!ok || !catOk) {
    bad.push({
      slug: p.slug,
      name: p.name,
      category: p.category,
      slugTokens: st,
      nameHit, descHit,
      nameMatch: ok,
      categoryMatch: catOk,
      description: (p.description || "").slice(0, 160),
    });
  }
}
console.log("mismatched:", bad.length);
console.log(JSON.stringify(bad, null, 2));

const { writeFileSync, mkdirSync } = await import("node:fs");
mkdirSync("audits/batch3-local", { recursive: true });
writeFileSync(
  "audits/batch3-local/product-mismatch.json",
  JSON.stringify(bad, null, 2),
  "utf8"
);
const nameBad = bad.filter((b) => !b.nameMatch);
writeFileSync(
  "audits/batch3-local/product-name-mismatch.json",
  JSON.stringify(nameBad, null, 2),
  "utf8"
);
console.log("name-mismatched:", nameBad.length);
