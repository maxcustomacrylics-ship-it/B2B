/**
 * Parse SEO-Management/batch3-products.sql into a slug → {name, description,
 * category} map.
 *
 * The SQL was written on 2026-11-28 and has never been run: the live table
 * still carries the names and descriptions of the original import, and for 19
 * products those describe a completely different product than the URL does
 * (/en/products/menu-holder serving "Acrylic Tissue Box").
 *
 * The corrections can be applied through the site's own admin API, which
 * avoids asking the user to paste 19 KB of SQL into the Supabase dashboard.
 */
import fs from "fs";
import path from "path";

export function parseBatch3() {
  const SQL = fs.readFileSync(
    path.join(process.cwd(), "SEO-Management", "batch3-products.sql"),
    "utf-8",
  );

  // Statements are separated by the WHERE clause. Stage 0.2 renames a slug
  // and sets no name/description, so it is skipped.
  const stmtRe = /UPDATE\s+products\s+SET([\s\S]*?)WHERE\s+slug\s*=\s*'([^']+)'/gi;

  const field = (body, key) => {
    const quoted = new RegExp(`(?:^|[,\\s])${key}\\s*=\\s*'((?:[^']|'')*)'`, "i");
    const q = body.match(quoted);
    return q ? q[1].replace(/''/g, "'").trim() : undefined;
  };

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
  return map;
}
