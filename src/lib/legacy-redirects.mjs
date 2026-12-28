/**
 * Legacy URL redirects.
 *
 * A site redesign moved the old product/category/service/material URLs to new
 * ones. Google Search Console reported 56 of these old URLs still returning
 * 404, so each one is mapped here to the closest existing page and served as
 * a permanent (301) redirect.
 *
 * Each entry is expanded into two rules — with and without the "/en" locale
 * prefix — because next-intl serves every page under a mandatory locale
 * prefix, and the middleware would otherwise bounce the bare path with a
 * 307 before the redirect could apply.
 */

const LEGACY_REDIRECTS = [
  // ── Products ──
  ["/products/acrylic-souvenir", "/products/custom-acrylic-trophy"],
  ["/products/desk-organizer", "/products/acrylic-makeup-organizer"],
  ["/products/photo-frame", "/products/acrylic-keychain"],
  ["/products/acrylic-light-boxes", "/products/acrylic-light-box"],
  ["/products/makeup-organizer", "/products/acrylic-makeup-organizer"],
  ["/products/ballot-box", "/products/acrylic-ballot-box"],
  ["/products/lock-box", "/products/acrylic-storage-box"],
  ["/products/acrylic-award", "/products/custom-acrylic-trophy"],
  ["/products/acrylic-display-stands", "/products/acrylic-display-rack-for-electronic-products"],
  ["/products/acrylic-ring-display", "/products/acrylic-jewelry-box"],
  ["/products/uv-filtering-display-vitrine", "/products/acrylic-specimen-display-window"],
  ["/products/wall-mounted-exhibition-case", "/products/acrylic-creative-display-window"],
  ["/products/traveling-exhibition-enclosure", "/products/acrylic-pet-enclosure-box"],
  ["/products/seamless-bonded-artifact-case", "/products/dustproof-acrylic-display-case"],
  ["/products/clear-acrylic-sheets", "/products/oem-acrylic-product"],
  ["/products/acrylic-decorative-panels", "/products/acrylic-ornaments"],
  ["/products/museum-grade-display-pedestal", "/products/high-grade-acrylic-table"],
  ["/products/interpretation-signage-panel", "/products/acrylic-guide-sign"],
  ["/products/premium-jewelry-stand", "/products/acrylic-jewelry-tray"],
  ["/products/custom-acrylic-award", "/products/custom-acrylic-trophy"],
  ["/products/branded-promotional-item", "/products/branded-desktop-sign"],
  ["/products/employee-recognition-plaque", "/products/name-plate"],
  ["/products/event-souvenir-product", "/products/acrylic-ornaments"],
  ["/products/earring-display-rack", "/products/acrylic-cosmetic-display-rack"],
  // Both of these used to land on the generic /products/custom-acrylic-*
  // pages. Those are now folded into their category (see the Phase 0 block
  // below), so pointing at the old target would leave a second hop.
  ["/products/custom-illuminated-display", "/products/acrylic-displays-2"],
  ["/products/luxury-brand-pedestal", "/products/counter-display"],
  ["/products/personalized-photo-frame", "/products/acrylic-keychain"],
  ["/products/personalized-trophy", "/products/custom-shaped-acrylic-trophy"],
  ["/products/acrylic-device-display-stand", "/products/acrylic-display-rack-for-electronic-products"],
  ["/products/cable-management-organizer", "/products/acrylic-candy-boxes"],
  ["/products/precision-cut-protective-cover", "/products/protective-cover"],
  ["/products/cnc-machined-enclosure-part", "/products/acrylic-pet-enclosure-box"],
  ["/products/branded-retail-display-fixture", "/products/acrylic-retail-shelves"],
  ["/products/interactive-display-component", "/products/acrylic-color-swatch-display-rack"],
  ["/products/school-wayfinding-signage", "/products/acrylic-wayfinding-signs"],
  ["/products/library-display-case", "/products/acrylic-baseball-display-case"],
  ["/products/custom-classroom-door-sign", "/products/acrylic-signs-2"],
  ["/products/laboratory-equipment-enclosure", "/products/machine-guard"],
  ["/products/reception-protective-barrier", "/products/acrylic-barrier"],
  ["/products/notice-board-cover", "/products/acrylic-specimen-display-window"],
  ["/products/qr-code-sign", "/products/acrylic-sign"],
  ["/products/retail-display-stand", "/products/pop-display"],
  ["/products/trophy", "/products/custom-acrylic-trophy"],

  // ── Batch 5: product names corrected to match their images (2026-12) ──
  ["/products/custom-acrylic-tray", "/products/acrylic-led-neon-sign"],
  ["/products/menu-holder", "/products/acrylic-tissue-box"],
  ["/products/table-sign", "/products/acrylic-pen-holder"],
  ["/products/wall-sign", "/products/acrylic-drawer-organizer"],
  ["/products/directional-sign", "/products/acrylic-card-holder"],
  ["/products/machine-guard", "/products/acrylic-face-shield"],
  ["/products/safety-screen", "/products/acrylic-sphere-display"],
  ["/products/protective-cover", "/products/acrylic-dome-cover"],
  ["/products/donation-box", "/products/acrylic-grid-display-rack"],
  ["/products/brochure-holder", "/products/acrylic-retail-display-stand"],
  ["/products/acrylic-heat-bending-stand", "/products/acrylic-certificate-frame"],
  ["/products/display-shelf-2", "/products/acrylic-equipment-cover"],
  ["/products/wall-shelf", "/products/thermostat-protective-cover"],
  ["/products/acrylic-ornament-display-rack", "/products/acrylic-display-box"],
  ["/products/oem-acrylic-product", "/products/acrylic-partition-wall"],
  // pop-display was deleted (the image was a microfluidic chip, unrelated to
  // acrylic); redirect to the closest surviving display product.
  ["/products/pop-display", "/products/acrylic-grid-display-rack"],

  // ── Legacy category pages (renamed with a "-2" suffix) ──
  ["/products/acrylic-displays", "/products/acrylic-displays-2"],
  ["/products/acrylic-boxes", "/products/acrylic-boxes-2"],
  ["/products/acrylic-signage", "/products/acrylic-signs-2"],
  ["/products/acrylic-awards-gifts", "/products/protective-products-2"],
  ["/products/acrylic-home-office", "/products/acrylic-trays-shelves"],

  // ── Services / manufacturing ──
  ["/services/thermoforming", "/services/bonding-assembly"],
  ["/services/flame-polishing", "/services/diamond-polishing"],
  ["/manufacturing/hot-bending", "/services/bonding-assembly"],
  ["/manufacturing/assembly", "/services/bonding-assembly"],

  // ── Service slugs that were listed on /en/manufacturing and
  //    /en/custom-solutions/fabrication but never had a detail page.
  //    src/data/services.ts advertises 10 services; only 6 routes exist, so
  //    these five links were live 404s on two public pages (found by the
  //    2026-11-30 link crawl). Same pattern as the two rules above —
  //    each points at the closest surviving capability page.
  ["/services/silk-screen-printing", "/services/uv-printing"],
  ["/services/hot-bending", "/services/bonding-assembly"],
  ["/services/bonding", "/services/bonding-assembly"],
  ["/services/assembly", "/services/bonding-assembly"],
  ["/services/packaging", "/services/bonding-assembly"],

  // ── Materials (now a single page) ──
  ["/materials/abs", "/materials"],
  ["/materials/cast-acrylic", "/materials"],
  ["/materials/extruded-acrylic", "/materials"],
  ["/materials/petg", "/materials"],
  ["/materials/pvc-foam-board", "/materials"],

  // ── Duplicate content (both copies returned 200 with self-referencing
  //    canonicals, so they competed with each other) ──
  ["/cases", "/projects"],
  ["/products/1", "/products/acrylic-shoe-box"],
  // NOTE: "/products/display-shelf-2" is deliberately NOT redirected.
  // It was assumed to be a duplicate of "/products/display-shelf", but the two
  // are different products: display-shelf is an acrylic display shelf and
  // display-shelf-2 is a separate shelf panel (both renamed in Batch 3).
  // Redirecting them merged two product pages into one.

  // ── The slug contains a raw "&", which the route cannot decode ──
  // The product itself is distinct ("Acrylic & Wood Trophy" — acrylic with a
  // wooden backboard) from "Custom-Shaped Acrylic Trophy", so it keeps its own
  // URL once the slug is encoded in the database.
  ["/products/acrylic-&-wood-trophy", "/products/acrylic-and-wood-trophy"],

  // ── The slug contains a raw "," ──
  // Commas are legal in a path segment but they are not a valid slug
  // character (SEO-RULES §5.1): they are dropped by some feeds and are
  // never written into a link by a human. The product name keeps the comma;
  // only the URL is cleaned up.
  ["/products/acrylic-ladder-display-stand,-multi-layer-display-stand", "/products/acrylic-ladder-display-stand-multi-layer-display-stand"],
  ["/products/transparent-acrylic-inclined-display-rack,-multi-layer-display-rack", "/products/transparent-acrylic-inclined-display-rack-multi-layer-display-rack"],

  // ── Blog slugs that no longer match the article title ──
  // Corrected 2026-12-25: the previous targets pointed to unrelated articles
  // (e.g. cast-vs-extruded → UV vs Standard), which sent ranking signals and
  // visitors to the wrong topic. Each old URL now points to the article that
  // actually covers its subject; retired topics go to the pillar guide.
  ["/blog/he-complete-guide-to-custom-acrylic-products", "/blog/complete-guide-to-custom-acrylic-products"],
  ["/blog/a-complete-guide-to-acrylic-cutting-methods-choosing-the-best-process-for-every-project-meta-description", "/blog/a-complete-guide-to-acrylic-cutting-methods"],
  ["/blog/acrylic-sustainability-recycling", "/blog/complete-guide-to-custom-acrylic-products"],
  ["/blog/cast-vs-extruded-acrylic", "/blog/cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose"],
  ["/blog/choosing-the-right-acrylic-thickness", "/blog/how-to-choose-acrylic-thickness-for-your-project"],
  ["/blog/maximizing-roi-custom-acrylic-displays", "/blog/complete-guide-to-custom-acrylic-products"],
  ["/blog/why-acrylic-is-the-future-of-retail-displays", "/blog/complete-guide-to-custom-acrylic-products"],
  // 2026-12-25: UV buying guide merged into the UV vs Standard article to
  // stop keyword cannibalization. Deploy this rule AFTER the merged copy is
  // published on the destination article.
  ["/blog/uv-resistant-acrylic-board-buying-guide", "/blog/uv-resistant-vs-standard-acrylic-difference"],

  // ── Phase 0 keyword ownership (2026-12-25): generic "custom acrylic X"
  // product pages folded into their category page. Three product rows were
  // built to target the same head terms as the category (custom acrylic
  // displays / signs / boxes) with a single product photo; GSC showed 3–10
  // impressions each while the category pages hold 140–726. A 301 passes
  // whatever signal they earned to the category and removes the duplicate
  // from every product grid at once. The rows stay in the products table but
  // are hidden from the catalogue by RETIRED_PRODUCT_SLUGS
  // (src/lib/retired-products.ts) — keep the two lists in sync.
  ["/products/custom-acrylic-display", "/products/acrylic-displays-2"],
  ["/products/custom-acrylic-sign", "/products/acrylic-signs-2"],
  ["/products/custom-acrylic-box", "/products/acrylic-boxes-2"],

  // ── Phase 1 follow-up (2026-12-28): the custom-parts landing page was
  // previously /products/custom-acrylic-products, which doubled as the full
  // site-wide catalogue index. Its primary keyword is now "custom acrylic
  // parts" (GSC: 184 impressions, position 13.14), so the URL follows the
  // keyword and the all-products index moved to /en/products.
  ["/products/custom-acrylic-products", "/products/custom-acrylic-parts"],

  // ── Four industrial parts (2026-12-28): admin generated two slugs with a
  // trailing "-" / "-parts" suffix because Product Name had a trailing space
  // and included "Parts". Route the clean checklist URLs to the live rows so
  // no 404 is published; the parts page whitelist uses the exact DB slugs.
  ["/products/custom-acrylic-tube-sleeve-component", "/products/custom-acrylic-tube-sleeve-component-"],
  ["/products/custom-acrylic-square-and-hex-nut", "/products/custom-acrylic-square-and-hex-nut-parts"],

  // ── Duplicate product: same name and category as acrylic-storage-box ──
  ["/products/lockable-box", "/products/acrylic-storage-box"],

  // ── Industries section retired (2026-11-30) ──
  // The /en/industries hub, its 20 detail pages and /en/custom-solutions/industries
  // were removed from the site. Every one of those URLs was published in the
  // sitemap and indexed, so each needs a permanent redirect to the closest
  // surviving page — a hard 404 would throw away the ranking and any inbound
  // links. See SEO-Management/internal-link-approved.md § A-015.
  ["/industries", "/products"],
  ["/custom-solutions/industries", "/custom-solutions"],
  ["/industries/retail-display", "/products/acrylic-displays-2"],
  ["/industries/cosmetics-display", "/products/acrylic-displays-2"],
  ["/industries/luxury-retail", "/products/acrylic-displays-2"],
  ["/industries/jewelry-display", "/products/acrylic-displays-2"],
  ["/industries/food-display", "/products/acrylic-trays-shelves"],
  ["/industries/restaurant-hospitality", "/products/acrylic-signs-2"],
  ["/industries/hotel-hospitality", "/products/acrylic-signs-2"],
  ["/industries/medical-healthcare", "/products/protective-products-2"],
  ["/industries/pharmaceutical", "/products/protective-products-2"],
  ["/industries/electronics-industry", "/products/acrylic-displays-2"],
  ["/industries/industrial-equipment", "/products/protective-products-2"],
  ["/industries/advertising-signage", "/products/acrylic-signs-2"],
  ["/industries/exhibition-trade-show", "/products/acrylic-displays-2"],
  ["/industries/museum-art-gallery", "/products/acrylic-displays-2"],
  ["/industries/education-schools", "/products/acrylic-signs-2"],
  ["/industries/real-estate", "/products/acrylic-signs-2"],
  ["/industries/automotive", "/products/acrylic-displays-2"],
  ["/industries/packaging-branding", "/products/acrylic-boxes-2"],
  ["/industries/office-corporate", "/products/acrylic-accessories"],
  ["/industries/custom-gifts", "/products/acrylic-trophies"],
];

/**
 * Path-pattern redirects, applied alongside the exact-match list.
 * ":slug" is a Next.js path parameter.
 */
const LEGACY_REDIRECT_PATTERNS = [
  // /cases/{slug} duplicated /projects/{slug} — same data, same content.
  ["/cases/:slug", "/projects/:slug"],
];

export function getLegacyRedirects() {
  const rules = [];

  for (const [source, destination] of LEGACY_REDIRECTS) {
    rules.push({ source, destination, statusCode: 301 });
    // Locale-prefixed variant — next-intl redirects /x → /en/x, so the
    // explicit rule is needed for /en/x to reach the target directly.
    // Guard against "/en/en/..." when a destination already carries the
    // locale prefix.
    const enDestination = destination.startsWith("/en/") || destination === "/en"
      ? destination
      : `/en${destination}`;
    rules.push({ source: `/en${source}`, destination: enDestination, statusCode: 301 });
  }

  for (const [source, destination] of LEGACY_REDIRECT_PATTERNS) {
    rules.push({ source, destination, statusCode: 301 });
    rules.push({ source: `/en${source}`, destination: `/en${destination}`, statusCode: 301 });
  }

  return rules;
}
