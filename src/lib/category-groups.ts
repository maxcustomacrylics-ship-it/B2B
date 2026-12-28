/**
 * Single source of truth for the product-category groups used by:
 *   - the category landing pages (src/app/[locale]/products/[slug]/page.tsx)
 *   - the full customisable index on /en/products
 *   - sitemap lastmod propagation (src/app/sitemap.ts)
 *
 * `oldCats` is the legacy `products.category` column value behind each
 * landing page. The parts page is intentionally excluded: it is driven by an
 * explicit product whitelist, not by a category column.
 */
export const CATEGORY_GROUPS: ReadonlyArray<{
  slug: string;
  title: string;
  oldCats: string[];
}> = [
  { slug: "acrylic-displays-2", title: "Custom Acrylic Displays", oldCats: ["acrylic-displays"] },
  { slug: "acrylic-boxes-2", title: "Custom Acrylic Boxes", oldCats: ["acrylic-boxes"] },
  { slug: "acrylic-signs-2", title: "Custom Acrylic Signs", oldCats: ["acrylic-signage"] },
  { slug: "acrylic-trays-shelves", title: "Custom Acrylic Shelves & Trays", oldCats: ["acrylic-home-office"] },
  { slug: "protective-products-2", title: "Custom Acrylic Protective Products", oldCats: ["acrylic-protective"] },
  { slug: "acrylic-furniture", title: "Acrylic Furniture", oldCats: ["acrylic-furniture"] },
  { slug: "acrylic-trophies", title: "Custom Acrylic Trophies", oldCats: ["acrylic-trophies"] },
  { slug: "acrylic-accessories", title: "Custom Acrylic Accessories", oldCats: ["acrylic-accessories"] },
  { slug: "custom-acrylic-parts", title: "Custom Acrylic Parts", oldCats: [] },
];

/**
 * Products shown on /en/products/custom-acrylic-parts.
 *
 * The catalogue has no "parts" category column: rows are grouped by finished
 * product type (displays, boxes, signs, ...). This explicit whitelist keeps
 * the parts landing page honest — only engineered components, covers, guards
 * and plates that a B2B buyer would specify from a drawing appear here, not
 * the entire 120-item catalogue. The full customisable index lives on
 * /en/products instead.
 */
export const PART_PRODUCT_SLUGS: ReadonlySet<string> = new Set([
  "custom-acrylic-cover",
  "acrylic-large-machine-protective-cover",
  "acrylic-protective-cover-for-mechanical-equipment",
  "acrylic-waterproof-cover-plate-for-socket",
  "protective-shield",
  "thermostat-protective-cover",
  "acrylic-dome-cover",
  "name-plate",
]);
