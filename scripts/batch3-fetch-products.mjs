import { query } from "./db.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
const rows = await query("products", "slug,name,description,category,specs", "&order=slug");
mkdirSync("audits/batch3-local", { recursive: true });
writeFileSync("audits/batch3-local/products-full.json", JSON.stringify(rows, null, 2), "utf8");
console.log("rows:", rows.length);
