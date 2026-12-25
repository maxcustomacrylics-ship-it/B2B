/**
 * Products withdrawn from the public catalogue without deleting their rows.
 *
 * 2026-12-25, Phase 0 of the keyword-ownership plan: three generic product
 * pages — "Custom Acrylic Display", "Custom Acrylic Sign", "Custom Acrylic
 * Box" — were built around the same head terms as the category pages
 * (custom acrylic displays / signs / boxes). GSC had them at 3–10 impressions
 * each while the category pages carried 140–726, so they only competed with
 * the page that should own the term.
 *
 * Each slug now 301s to its category (see src/lib/legacy-redirects.mjs). The
 * rows are left in the `products` table untouched; they are hidden here so
 * that nothing links to a redirecting URL any more:
 *   - category grids and related-product lists (`getProducts` filters them),
 *   - the sitemap (built from `getProducts`),
 *   - direct lookups by slug (`getProductBySlug` reads through `getProducts`).
 * The product pages themselves, when requested by an old URL, are answered by
 * the 301 in the redirect table before any route renders.
 *
 * To restore one: remove its slug here, delete its 301 rule, and its row is
 * back in the catalogue exactly as it was.
 */
export const RETIRED_PRODUCT_SLUGS: ReadonlySet<string> = new Set([
  "custom-acrylic-display",
  "custom-acrylic-sign",
  "custom-acrylic-box",
]);
