import type { Product, ProductCategory } from "@/lib/types";

let sortCounter = 0;
const p = (slug: string, name: string, category: ProductCategory, description: string): Product => ({
  slug, name, category, description,
  longDescription: description,
  specs: [
    { label: "Material", value: "Cast & Extruded Acrylic" },
    { label: "Thickness", value: "1mm – 25mm" },
    { label: "Finish", value: "Diamond Polished / Flame Polished" },
    { label: "Customization", value: "Size, Color, Printing, Logo" },
    { label: "MOQ", value: "Flexible" },
    { label: "Lead Time", value: "10–18 business days" },
  ],
  applications: [],
  images: [],
  featured: false,
  sort: ++sortCounter,
});

export const products: Product[] = [
  // ═══ 1. Custom Acrylic Products ═══
  p("custom-acrylic-display", "Custom Acrylic Display", "custom-acrylic", "Fully customized acrylic display manufactured to your exact drawings and specifications."),
  p("custom-acrylic-box", "Custom Acrylic Box", "custom-acrylic", "Bespoke acrylic box designed and fabricated according to your requirements."),
  p("custom-acrylic-sign", "Custom Acrylic Sign", "custom-acrylic", "Custom acrylic sign manufactured to your design with logo printing and finishing."),
  p("acrylic-led-neon-sign", "Acrylic LED Neon Sign", "acrylic-signage", "Custom acrylic LED neon sign with a transparent backing panel, cut to the shape of your lettering or logo and edge-lit for a warm glow."),
  p("custom-acrylic-cover", "Custom Acrylic Cover", "custom-acrylic", "Custom-fabricated acrylic protective cover manufactured to your specifications."),
  p("acrylic-partition-wall", "Acrylic Partition Wall", "acrylic-furniture", "Custom acrylic partition wall combining clear panels with tinted translucent inserts for modern office and interior space division."),

  // ═══ 2. Acrylic Displays ═══
  p("display-stand", "Display Stand", "acrylic-displays", "Premium custom acrylic display stand for retail, exhibition and commercial presentation."),
  p("acrylic-retail-display-stand", "Acrylic Retail Display Stand", "acrylic-displays", "Acrylic retail display stand with a lit back panel and product trays for countertop product presentation."),
  p("display-shelf", "Display Shelf", "acrylic-displays", "Custom acrylic display shelf for product presentation in retail environments."),
  p("counter-display", "Counter Display", "acrylic-displays", "Acrylic counter-top display for cosmetics, jewelry and premium product presentation."),
  p("display-riser", "Display Riser", "acrylic-displays", "Custom acrylic display riser to elevate products and create visual hierarchy."),

  // ═══ 3. Acrylic Boxes ═══
  p("display-box", "Display Box", "acrylic-boxes", "Crystal-clear acrylic display box for premium product presentation and protection."),
  p("acrylic-grid-display-rack", "Acrylic Grid Display Rack", "acrylic-displays", "Custom acrylic grid display rack with open compartments for retail product display and merchandising."),
  p("acrylic-suggestion-box", "Acrylic Suggestion Box", "acrylic-boxes", "Acrylic suggestion box with custom slot and branding for customer feedback."),
  p("storage-box", "Storage Box", "acrylic-boxes", "Custom acrylic storage box for organized display and commercial applications."),
  p("packaging-box", "Packaging Box", "acrylic-boxes", "Custom acrylic packaging box for luxury products, gifts and brand presentation."),

  // ═══ 4. Acrylic Signs ═══
  p("logo-sign", "Logo Sign", "acrylic-signage", "Custom acrylic logo sign with UV printing for corporate branding and reception areas."),
  p("acrylic-drawer-organizer", "Acrylic Drawer Organizer", "acrylic-home-office", "Custom acrylic drawer organizer with carved or printed detail and a pull-out tray for tidy desk storage."),
  p("name-plate", "Name Plate", "acrylic-signage", "Custom acrylic name plate for desks, doors and professional identification."),
  p("acrylic-tissue-box", "Acrylic Tissue Box", "acrylic-home-office", "Custom acrylic tissue box with a top dispensing slot for home, office and hospitality use."),
  p("acrylic-pen-holder", "Acrylic Pen Holder", "acrylic-home-office", "Custom acrylic pen holder made from bonded clear panels with polished edges."),
  p("acrylic-card-holder", "Acrylic Card Holder", "acrylic-accessories", "Acrylic card holder with a front slot for business cards, in clear and a range of colors."),

  // ═══ 5. Acrylic Trays & Shelves ═══
  p("serving-tray", "Serving Tray", "acrylic-home-office", "Elegant acrylic serving tray for hospitality, catering and premium presentation."),
  p("jewelry-tray", "Jewelry Tray", "acrylic-home-office", "Custom acrylic jewelry tray with compartments for organized display and storage."),
  p("cosmetic-tray", "Cosmetic Tray", "acrylic-home-office", "Acrylic cosmetic organizer tray for makeup display and beauty retail."),
  p("organizer-tray", "Organizer Tray", "acrylic-home-office", "Multi-purpose acrylic organizer tray for desk, counter and office use."),
  p("acrylic-equipment-cover", "Acrylic Equipment Cover", "acrylic-protective", "Custom transparent acrylic equipment cover with hinged access for lab and medical instruments."),
  p("thermostat-protective-cover", "Thermostat Protective Cover", "acrylic-protective", "Transparent acrylic protective cover with a locking clip for wall-mounted thermostats."),

  // ═══ 6. Protective Products ═══
  p("sneeze-guard", "Sneeze Guard", "acrylic-protective", "Custom acrylic sneeze guard and protective barrier for commercial counters."),
  p("acrylic-face-shield", "Acrylic Face Shield", "acrylic-protective", "Full-face acrylic protective face shield with an adjustable headband for splash and droplet protection."),
  p("protective-shield", "Protective Shield", "acrylic-protective", "Custom acrylic protective shield for commercial, retail and public spaces."),
  p("acrylic-barrier", "Acrylic Barrier", "acrylic-protective", "Freestanding acrylic barrier panel for reception desks and service counters."),
  p("acrylic-sphere-display", "Acrylic Sphere Display", "acrylic-displays", "Custom acrylic sphere display assembled from two joined hemispheres for showcasing products and models."),
  p("acrylic-dome-cover", "Acrylic Dome Cover", "acrylic-protective", "Custom thermoformed acrylic dome cover in a curved profile for protecting and displaying equipment and models."),
];

export const getProductsByCategory = (category: ProductCategory) => products.filter((p) => p.category === category);
export const getProductBySlug = (slug: string) => products.find((p) => p.slug === slug);
export const getProductCategories = () => Array.from(new Set(products.map((p) => p.category)));
export const getFeaturedProducts = () => products.filter((p) => p.featured);
