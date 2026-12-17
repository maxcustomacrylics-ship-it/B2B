/**
 * Slug renames that the Batch 2 / Batch 3 database migrations apply.
 *
 * The 301 rules for these slugs already ship in `src/lib/legacy-redirects.mjs`,
 * but the database still holds the old slugs until the migration is run by
 * hand in the Supabase SQL editor. Until then the new URLs resolve to nothing,
 * so every one of these pages 404s through its own redirect.
 *
 * These maps close that gap. The data store falls back to the old slug when
 * the new one is missing, so both spellings serve the page while the
 * migration is pending. Once the migration has run the new slug is found
 * directly and the fallback is never consulted.
 *
 * Keep these in sync with:
 *   - SEO-Management/batch2-db-migration.sql  (7 blog slugs, 1 product slug)
 *   - SEO-Management/batch3-products.sql      (1 product slug)
 */

/** old slug in the database → the slug the migration moves it to. */
export const BLOG_SLUG_RENAMES: Record<string, string> = {
  "he-complete-guide-to-custom-acrylic-products":
    "acrylic-vs-polycarbonate-for-custom-displays",
  "a-complete-guide-to-acrylic-cutting-methods-choosing-the-best-process-for-every-project-meta-description":
    "a-complete-guide-to-acrylic-cutting-methods",
  "acrylic-sustainability-recycling": "uv-resistant-acrylic-board-buying-guide",
  "cast-vs-extruded-acrylic": "uv-resistant-vs-standard-acrylic-difference",
  "choosing-the-right-acrylic-thickness": "acrylic-vs-pvc-sheet-differences",
  "maximizing-roi-custom-acrylic-displays": "acrylic-vs-glass-for-custom-displays",
  "why-acrylic-is-the-future-of-retail-displays": "acrylic-vs-petg-differences",
};

/** old slug in the database → the slug the migration moves it to. */
export const PRODUCT_SLUG_RENAMES: Record<string, string> = {
  // Batch 3, phase 0.2 — the numeric slug is not routable.
  "1": "acrylic-shoe-box",
  // Batch 2, phase 4.1 — a raw "&" in the URL splits it into path + query.
  "acrylic-&-wood-trophy": "acrylic-and-wood-trophy",
  // Batch 4, phase 1 — a raw "," in the URL. Commas are legal in a path but
  // they are never quoted in a link, they get truncated by some feeds and
  // they are not a valid slug character under SEO-RULES §5.1.
  "acrylic-ladder-display-stand,-multi-layer-display-stand":
    "acrylic-ladder-display-stand-multi-layer-display-stand",
  "transparent-acrylic-inclined-display-rack,-multi-layer-display-rack":
    "transparent-acrylic-inclined-display-rack-multi-layer-display-rack",
  // Batch 5 — product names corrected to match their actual images.
  // The old slugs were reassigned to unrelated products during a bulk import,
  // so the name and the picture disagreed. Each old slug now 301s to the
  // renamed product (see legacy-redirects.mjs for the matching rules).
  "custom-acrylic-tray": "acrylic-led-neon-sign",
  "menu-holder": "acrylic-tissue-box",
  "table-sign": "acrylic-pen-holder",
  "wall-sign": "acrylic-drawer-organizer",
  "directional-sign": "acrylic-card-holder",
  "machine-guard": "acrylic-face-shield",
  "safety-screen": "acrylic-sphere-display",
  "protective-cover": "acrylic-dome-cover",
  "donation-box": "acrylic-grid-display-rack",
  "brochure-holder": "acrylic-retail-display-stand",
  "acrylic-heat-bending-stand": "acrylic-certificate-frame",
  "display-shelf-2": "acrylic-equipment-cover",
  "wall-shelf": "thermostat-protective-cover",
  "acrylic-ornament-display-rack": "acrylic-display-box",
  "oem-acrylic-product": "acrylic-partition-wall",
};

/** The slug a record should be reachable at once the migration has run. */
export function canonicalSlug(
  slug: string,
  renames: Record<string, string>
): string {
  return renames[slug] ?? slug;
}

/**
 * The slug a record still carries in the database while the migration is
 * pending — i.e. the reverse lookup of `canonicalSlug`.
 */
export function pendingSlug(
  slug: string,
  renames: Record<string, string>
): string | undefined {
  for (const [oldSlug, newSlug] of Object.entries(renames)) {
    if (newSlug === slug) return oldSlug;
  }
  return undefined;
}
