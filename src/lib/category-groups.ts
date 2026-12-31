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
  { slug: "custom-acrylic-keychain", title: "Custom Acrylic Keychain", oldCats: ["acrylic-keychains"] },
  { slug: "custom-acrylic-parts", title: "Custom Acrylic Parts", oldCats: [] },
];

/**
 * Products shown on /en/products/custom-acrylic-parts.
 *
 * The catalogue has no "parts" category column: rows are grouped by finished
 * product type (displays, boxes, signs, ...). This explicit whitelist keeps
 * the parts landing page honest — only the four engineered industrial acrylic
 * parts created from E:\独立站\亚克力盒子\亚克力零件 appear here, not the
 * existing catalogue's covers, shields or plates. The full customisable index
 * lives on /en/products instead.
 *
 * Slugs are the exact values stored in the products table. Two differ from the
 * original upload checklist because admin derives the slug from Product Name
 * verbatim (`name.toLowerCase().replace(/\s+/g, "-")`): a trailing space on
 * "Custom Acrylic Tube Sleeve Component " and "Parts" in the name of the square
 * & hex nut product. Clean URLs are 301-redirected to these in
 * legacy-redirects.mjs; do not edit the slugs here unless the rows are recreated.
 */
export const PART_PRODUCT_SLUGS: ReadonlySet<string> = new Set([
  "custom-acrylic-air-shaft-stop-disc",
  "custom-acrylic-tube-sleeve-component-",
  "custom-acrylic-square-and-hex-nut-parts",
  "custom-acrylic-heat-bent-cover",
]);
