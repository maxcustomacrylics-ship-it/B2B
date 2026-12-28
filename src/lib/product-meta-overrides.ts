/**
 * Meta description length overrides (2026-12-28).
 *
 * Ten product descriptions stored in Supabase ran 163–184 characters, so Google
 * truncated them in the SERP. They cannot be written from this checkout (no
 * service_role key), so the shortened copy is applied at render time for the
 * `<meta name="description">`, Open Graph, Twitter card and Product JSON-LD.
 * The visible product description on the page is left untouched.
 *
 * Each entry keeps the product's own wording and specifications; only the
 * trailing clause is trimmed so every description sits in the 145–160 range.
 */
export const PRODUCT_META_OVERRIDES: Record<string, string> = {
  "acrylic-led-neon-sign":
    "Custom acrylic LED neon sign with a clear backing panel cut to your lettering or logo and edge-lit for a warm glow. Ideal for storefronts and events.",
  "acrylic-face-shield":
    "Full-face acrylic face shield with an adjustable headband for clear splash and droplet protection in workplaces and clinics. Custom thickness and fit.",
  "acrylic-tissue-box":
    "Custom acrylic tissue box with a top dispensing slot, bonded from clear, frosted or coloured panels for home, office and hospitality use. Built to your size.",
  "acrylic-watch-display-stand":
    "Custom acrylic watch display stand made to your size and finish — three graduated C-shaped cradles for retail counters. Bulk orders and worldwide shipping.",
  "acrylic-sphere-display":
    "Custom acrylic sphere display assembled from two joined hemispheres on a support base, for showcasing products, models or decor. Made to your diameter.",
  "acrylic-partition-wall":
    "Custom acrylic partition wall combining clear panels with tinted translucent inserts for office and interior space division. Made to your layout and fixings.",
  "custom-acrylic-square-and-hex-nut-parts":
    "Clear acrylic square and hex nut parts machined from solid PMMA to your bore and across-flats dimensions. Non-conductive, corrosion-free fasteners.",
  "acrylic-retail-display-stand":
    "Acrylic retail display stand with a lit back panel and product trays for countertop presentation in stores. Custom size, lighting and tray layout.",
  "custom-acrylic-tube-sleeve-component-":
    "Custom machined translucent acrylic tube sleeves to your bore, wall thickness and end profile. Non-conductive PMMA cylindrical parts for equipment.",
  "acrylic-clutch-purse-display-rack":
    "Wholesale acrylic clutch purse display rack with stepped inclined tiers in clear and glossy black. Custom racks for boutiques and leather goods stores.",
};
