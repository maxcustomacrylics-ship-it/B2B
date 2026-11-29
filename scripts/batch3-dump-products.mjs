// Dump product slug + name + category for building related-link sets.
import { query } from "./db.mjs";
import { writeFileSync } from "node:fs";

const rows = await query("products", "slug,name,category");
const lines = rows
  .map((r) => `${r.slug}\t${r.category}\t${r.name}`)
  .sort()
  .join("\n");
writeFileSync("audits/batch3-local/product-slugs.tsv", lines, "utf8");
console.log("wrote", rows.length, "products");
