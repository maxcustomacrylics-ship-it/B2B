/**
 * Contextual internal-link boost: 27 necessary + 25 conversion-path links.
 * Keyed by the source page path; rendered by <InternalLinkBoost /> in the
 * locale layout so links land inside <main>. Generated from
 * SEO-Management/internal-link-recommendations.csv on 2026-12-15.
 */
export type BoostLink = { href: string; anchor: string };

const INTERNAL_LINK_BOOST: Record<string, BoostLink[]> = {
  "/en/blog": [
    { href: "/en/blog/guides", anchor: "Acrylic Sourcing & Fabrication Guides" },
  ],
  "/en/blog/acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends": [
    { href: "/en/products/acrylic-certificate-frame", anchor: "Custom Acrylic Certificate Frame | Built to Your Drawings" },
  ],
  "/en/blog/acrylic-signs-types-benefits-applications-and-customization-guide": [
    { href: "/en/products/acrylic-table-signs", anchor: "Custom Acrylic Table Signs | Built to Your Drawings" },
    { href: "/en/products/acrylic-3d-letter-sign", anchor: "Acrylic 3D Letter Sign | Dimensional Logo & Branding Sign" },
  ],
  "/en/blog/acrylic-vs-glass-for-custom-displays": [
    { href: "/en/products/boxed-product-acrylic-display-rack", anchor: "Custom Acrylic Display Rack For Boxed Products" },
    { href: "/en/products/transparent-acrylic-inclined-display-rack-multi-layer-display-rack", anchor: "Custom Inclined Acrylic Display Rack" },
  ],
  "/en/blog/acrylic-vs-polycarbonate-for-custom-displays": [
    { href: "/en/products/acrylic-partition-wall", anchor: "Custom Acrylic Partition Wall | Built to Your Drawings" },
    { href: "/en/products/boxed-product-acrylic-display-rack", anchor: "Custom Acrylic Display Rack For Boxed Products" },
  ],
  "/en/blog/anti-static-acrylic-board-for-electronics-and-cleanroom-applications": [
    { href: "/en/products/electronic-component-semiconductor-acrylic-magnetic-display-stand", anchor: "Custom Acrylic Magnetic Display Stand For Electronics" },
    { href: "/en/products/acrylic-display-rack-for-electronic-products", anchor: "Custom Acrylic Display Rack For Electronics" },
  ],
  "/en/blog/developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype": [
    { href: "/en/blog/guides/design-ideas", anchor: "Custom Acrylic Design Ideas" },
    { href: "/en/products/storage-box", anchor: "Custom Acrylic Cosmetic Display Box | Built to Your Drawings" },
    { href: "/en/products/acrylic-grid-display-rack", anchor: "Custom Acrylic Grid Display Rack | Built to Your Drawings" },
  ],
  "/en/blog/everything-you-need-to-know-about-acrylic-display-boxes": [
    { href: "/en/products/transparent-acrylic-inclined-display-rack-multi-layer-display-rack", anchor: "Custom Inclined Acrylic Display Rack" },
    { href: "/en/products/storage-box", anchor: "Custom Acrylic Cosmetic Display Box | Built to Your Drawings" },
    { href: "/en/products/magnetic-acrylic-box", anchor: "Magnetic Acrylic Box | Custom Display & Storage Box" },
  ],
  "/en/blog/guides": [
    { href: "/en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist", anchor: "How to Choose an Acrylic Display Manufacturer in China: A Sourcing Agent’s Checklist" },
  ],
  "/en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist": [
    { href: "/en/products/custom-acrylic-display", anchor: "Custom Acrylic Display | Manufacturer & Supplier" },
    { href: "/en/products/transparent-acrylic-inclined-display-rack-multi-layer-display-rack", anchor: "Custom Inclined Acrylic Display Rack" },
  ],
  "/en/blog/how-to-find-the-right-custom-acrylic-manufacturer-in-china": [
    { href: "/en/products/custom-acrylic-trophy", anchor: "Custom Acrylic Trophy | Manufacturer & Supplier" },
    { href: "/en/products/custom-acrylic-display", anchor: "Custom Acrylic Display | Manufacturer & Supplier" },
    { href: "/en/products/acrylic-award-brushed-metal-base", anchor: "Acrylic Award with Brushed Metal Base | Corporate Trophy" },
  ],
  "/en/blog/acrylic-vs-petg-differences": [
    { href: "/en/products/acrylic-bakery-display-case", anchor: "Acrylic Bakery Display Case | Countertop Showcase" },
    { href: "/en/products/acrylic-watch-display-stand", anchor: "Acrylic Watch Display Stand | Custom Retail Display" },
  ],
  "/en/blog/uv-resistant-acrylic-board-buying-guide": [
    { href: "/en/blog/guides/buying-guides", anchor: "Custom Acrylic Buying Guides" },
  ],
  "/en/capabilities": [
    { href: "/en/products", anchor: "Custom Acrylic Products" },
    { href: "/en/custom-solutions/fabrication", anchor: "Custom Acrylic Fabrication Services" },
  ],
  "/en/custom-solutions": [
    { href: "/en/about", anchor: "About Us" },
    { href: "/en/blog/how-to-find-the-right-custom-acrylic-manufacturer-in-china", anchor: "How to Find the Right Custom Acrylic Manufacturer in China" },
  ],
  "/en/manufacturing": [
    { href: "/en/capabilities", anchor: "Acrylic Processing Capabilities & Equipment" },
  ],
  "/en/materials": [
    { href: "/en/products", anchor: "Custom Acrylic Products" },
    { href: "/en/blog/guides", anchor: "Acrylic Sourcing & Fabrication Guides" },
    { href: "/en/blog/uv-resistant-vs-standard-acrylic-difference", anchor: "The Difference Between UV-Resistant Acrylic and Standard Acrylic: Which One Should You Choose?" },
  ],
  "/en/products": [
    { href: "/en/quote", anchor: "Smart Quote Calculator" },
  ],
  "/en/products/acrylic-boxes-2": [
    { href: "/en/blog/everything-you-need-to-know-about-acrylic-display-boxes", anchor: "Everything You Need to Know About Acrylic Display Boxes" },
    { href: "/en/products/magnetic-acrylic-box", anchor: "Magnetic Acrylic Box | Custom Display & Storage Box" },
  ],
  "/en/products/acrylic-signs-2": [
    { href: "/en/blog/acrylic-signs-types-benefits-applications-and-customization-guide", anchor: "Acrylic Signs: Types, Benefits, Applications, and Customization Guide" },
    { href: "/en/products/acrylic-3d-letter-sign", anchor: "Acrylic 3D Letter Sign | Dimensional Logo & Branding Sign" },
  ],
  "/en/products/custom-acrylic-products": [
    { href: "/en/blog/developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype", anchor: "Developing a Custom Acrylic Map Display: From Design Drawings to the First Prototype" },
  ],
  "/en/products/protective-products-2": [
    { href: "/en/blog/acrylic-vs-glass-for-custom-displays", anchor: "Acrylic vs Glass: Which Material Is Better for Custom Display Products?" },
    { href: "/en/blog/acrylic-vs-polycarbonate-for-custom-displays", anchor: "Acrylic vs Polycarbonate: Which Material Is Better for Custom Displays and Commercial Products?" },
  ],
  "/en/products/acrylic-displays-2": [
    { href: "/en/products/acrylic-watch-display-stand", anchor: "Acrylic Watch Display Stand | Custom Retail Display" },
    { href: "/en/products/acrylic-bakery-display-case", anchor: "Acrylic Bakery Display Case | Countertop Showcase" },
    { href: "/en/products/acrylic-led-display-tower", anchor: "Cylindrical Acrylic LED Display Tower | Illuminated Showcase" },
  ],
  "/en/products/acrylic-trays-shelves": [
    { href: "/en/products/amber-acrylic-bookshelf", anchor: "Amber Acrylic Bookshelf | Minimalist Storage Shelving" },
    { href: "/en/products/acrylic-reading-stand", anchor: "Acrylic Reading Stand | Desktop Book & Document Holder" },
  ],
  "/en/products/acrylic-furniture": [
    { href: "/en/products/amber-acrylic-document-rack", anchor: "Amber Acrylic Document Rack | Office Organizer" },
  ],
  "/en/products/acrylic-trophies": [
    { href: "/en/products/acrylic-award-brushed-metal-base", anchor: "Acrylic Award with Brushed Metal Base | Corporate Trophy" },
  ],
  "/en/products/acrylic-accessories": [
    { href: "/en/products/acrylic-flowing-sand-bear-keychain", anchor: "Acrylic Flowing Sand Bear Keychain | Novelty Pendant" },
    { href: "/en/products/acrylic-christmas-ornaments", anchor: "Acrylic Christmas Hanging Ornaments | Holiday Decor" },
  ],
  "/en/projects": [
    { href: "/en/about", anchor: "About Us" },
  ],
  "/en/projects/cosmetics-brand-retail-displays": [
    { href: "/en/products/transparent-acrylic-inclined-display-rack-multi-layer-display-rack", anchor: "Custom Inclined Acrylic Display Rack" },
    { href: "/en/products/storage-box", anchor: "Custom Acrylic Cosmetic Display Box | Built to Your Drawings" },
  ],
  "/en/projects/exhibition-stand-acrylic-construction": [
    { href: "/en/products/electronic-component-semiconductor-acrylic-magnetic-display-stand", anchor: "Custom Acrylic Magnetic Display Stand For Electronics" },
    { href: "/en/products/display-stand", anchor: "Custom Acrylic Display Stand | Built to Your Drawings" },
  ],
  "/en/projects/luxury-hotel-acrylic-feature-wall": [
    { href: "/en/products/acrylic-partition-wall", anchor: "Custom Acrylic Partition Wall | Built to Your Drawings" },
    { href: "/en/products/thermostat-protective-cover", anchor: "Custom Thermostat Protective Cover | Built to Your Drawings" },
  ],
  "/en/projects/retail-chain-display-system": [
    { href: "/en/products/transparent-acrylic-inclined-display-rack-multi-layer-display-rack", anchor: "Custom Inclined Acrylic Display Rack" },
    { href: "/en/products/storage-box", anchor: "Custom Acrylic Cosmetic Display Box | Built to Your Drawings" },
  ],
  "/en/projects/robot-shaped-acrylic-connector-sample-boards-for-amphenol": [
    { href: "/en/products/custom-shaped-acrylic-trophy", anchor: "Custom Shaped Acrylic Trophy | Built to Your Drawings" },
  ],
  "/en/quote": [
    { href: "/en/contact", anchor: "Contact Us — Custom Acrylic Solutions" },
  ],
  "/en/services": [
    { href: "/en/capabilities", anchor: "Acrylic Processing Capabilities & Equipment" },
    { href: "/en/quote", anchor: "Smart Quote Calculator" },
  ],
  "/en/services/cnc-machining": [
    { href: "/en/projects/robot-shaped-acrylic-connector-sample-boards-for-amphenol", anchor: "Robot-Shaped Acrylic Connector Sample Boards for Amphenol" },
  ],
  "/en/services/diamond-polishing": [
    { href: "/en/blog/the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications", anchor: "The Complete Guide to Acrylic Polishing Process: Methods, Benefits, and Applications" },
  ],
  "/en/services/laser-cutting": [
    { href: "/en/blog/a-complete-guide-to-acrylic-cutting-methods", anchor: "A Complete Guide to Acrylic Cutting Methods: Choosing the Best Process for Every Project" },
  ],
  "/en/services/oem-project-support": [
    { href: "/en/blog/acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends", anchor: "Acrylic Hot Bending: Temperature Control Tips for Smooth, Bubble-Free Bends" },
  ],
  "/en/services/uv-printing": [
    { href: "/en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project", anchor: "UV Printing vs. Laser Engraving on Acrylic: Which Is the Better Choice for Your Project?" },
  ],
};

/**
 * The quote calculator is the main conversion tool on the site, so every page
 * that already renders an "Explore more" block should offer it as well.
 * Appending here (instead of editing 30+ map entries) keeps the rule in one
 * place and applies automatically to future entries. The calculator page
 * itself is excluded because it already links out to the contact page.
 */
export function getBoostLinks(pagePath: string): BoostLink[] {
  // Trailing-slash tolerant lookup.
  const key = pagePath.length > 1 ? pagePath.replace(/\/$/, "") : pagePath;
  const links = INTERNAL_LINK_BOOST[key] ?? [];
  if (key === "/en/quote" || links.some((link) => link.href === "/en/quote")) {
    return links;
  }
  return [...links, { href: "/en/quote", anchor: "Smart Quote Calculator" }];
}
