export type ProductCategory =
  | "acrylic-displays"
  | "acrylic-boxes"
  | "acrylic-signage"
  | "acrylic-home-office"
  | "acrylic-protective"
  | "acrylic-furniture"
  | "acrylic-trophies"
  | "acrylic-accessories"
  | "acrylic-keychains"
  | "custom-acrylic";

export type ProductImageType = "gallery";

export type ProductImage = {
  src: string;
  alt: string;
  title?: string;
  type: ProductImageType;
};

/**
 * Optional SEO fields. All are safe to leave empty: the public product page
 * falls back to the legacy fields (name / description / images[].alt) when a
 * manual value is blank, so the existing 116 products render unchanged.
 */
export type ProductSeoFields = {
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  longTailKeywords?: string[];
  searchIntent?: string;
  targetCustomer?: string;
  mainApplication?: string;
  keywordNotes?: string;
  seoTitle?: string;
  metaDescription?: string;
  h1?: string;
  /** Per-image ALT overrides, keyed by image src; falls back to images[].alt. */
  imageAltOverride?: Record<string, string>;
};

export type Product = ProductSeoFields & {
  slug: string;
  name: string;
  category: ProductCategory;
  description: string;
  longDescription: string;
  specs: { label: string; value: string }[];
  applications: string[];
  images: (string | ProductImage)[];   // string = legacy format, ProductImage = new structured format
  featured: boolean;
  sort: number;
  /** Present on records read from Supabase (snake_case columns → camelCase). */
  createdAt?: string;
  updatedAt?: string;
};

/** Export-market pricing: all rates are CNY; the UI converts to USD for display. */
export type QuoteMaterial = "clear" | "colored" | "frosted" | "mirror" | "fluorescent" | "customColor" | "specialty";

export type QuoteProcess =
  | "laserCutting"
  | "cncMachining"
  | "edgePolish"
  | "diamondPolish"
  | "flamePolish"
  | "bevel"
  | "uvSingle"
  | "uvDouble"
  | "engraving"
  | "heatBending"
  | "assembly";

export type QuoteInput = {
  name: string;
  email: string;
  company: string;
  phone?: string;
  materialType: QuoteMaterial;
  width: number;
  height: number;
  thickness: number;
  quantity: number;
  complexity: "simple" | "moderate" | "complex";
  processes: QuoteProcess[];
  leadTime: "standard" | "express" | "rush";
  message: string;
};

/** Costs are held in CNY. The `*USD` fields are display-only conversions. */
export type QuoteEstimate = {
  area: number;          // m² per piece
  perimeter: number;     // linear metres per piece
  thicknessTier: number; // mm tier used for material pricing
  materialCost: number;  // M — material incl. waste, whole order (CNY)
  wasteCost: number;     // portion of M that is waste (CNY)
  cuttingCost: number;   // laser + CNC, whole order (CNY)
  edgeCost: number;      // edge processes, whole order (CNY)
  surfaceCost: number;   // UV / engraving / heat bend, whole order (CNY)
  assemblyCost: number;  // bonding + assembly, whole order (CNY)
  packagingCost: number; // packaging, whole order (CNY)
  setupCost: number;     // minimum processing fee top-up (CNY)
  subtotalCNY: number;   // M + E + S + A (CNY)
  complexityFactor: number;
  leadTimeFactor: number;
  discountRate: number;
  discountValue: number;
  totalCNY: number;      // final whole-order price (CNY)
  pricePerUnitCNY: number;
  usdRate: number;       // CNY per 1 USD
  total: number;         // USD display — whole order
  pricePerUnit: number;  // USD display — per piece
  minEstimate: number;   // USD display
  maxEstimate: number;   // USD display
  quantity: number;
  requiresReview: boolean;
};

export type Service = {
  slug: string;
  title: string;
  icon: string;
  description: string;
  longDescription: string;
  features: string[];
};

export type CaseStudy = {
  slug: string;
  title: string;
  client: string;
  industry: string;
  challenge: string;
  solution: string;
  results: string;
  image: string;
  featured: boolean;
  /** Anonymised description of the buyer type (e.g. "National retail chain"). */
  client_type?: string;
  /** The real process route for this project — not a shared constant. */
  process_steps?: string[];
  /** Manufacturing parameters shown as a spec table. */
  spec_table?: { label: string; value: string }[];
  /** Structured long-form body sections, rendered under "Project Detail". */
  sections?: { heading: string; body: string }[];
  /** Additional project photos. Currently only one photo per case exists. */
  gallery?: string[];
  /** Word count of the rendered body, kept for the content audit. */
  word_count?: number;
  /** Slugs of products this project produced. */
  related_products?: string[];
  /** Slugs of the service pages involved in this project. */
  related_services?: string[];
  /** Slugs of other case studies in the same family. */
  related_cases?: string[];
  /** Hand-written meta description (110-160 chars) for the page header. */
  meta_description?: string;
  /** Optimised hero image shipped with the repo (replaces the bucket URL). */
  image_width?: number;
  image_height?: number;
  /**
   * Ids of the sections that are switched off on this page.
   *
   * The section list lives in `src/lib/case-sections.ts`; a case that has no
   * entry here shows every section, so existing pages are unaffected.
   */
  hidden_sections?: string[];
  /** Present on records read from Supabase (snake_case columns → camelCase). */
  createdAt?: string;
  updatedAt?: string;
};

/**
 * The editable long-form document of a project page.
 *
 * Stored as JSONB in the `case_documents` table and edited from
 * /en/admin/cases/[slug]. The same shape is shipped in the repo as
 * src/data/case-details.json, which acts as the fallback until a case has
 * been saved from the admin area.
 */
export type CaseDocument = {
  /** Anonymised description of the buyer type. */
  client_type?: string;
  /** The seven narrative sections, matched to the page by heading. */
  sections?: { heading: string; body: string }[];
  /** The real process route for this project — not a shared constant. */
  process_steps?: string[];
  /** Manufacturing parameters shown as a spec table. */
  spec_table?: { label: string; value: string }[];
  /** Additional project photos. */
  gallery?: string[];
  /** Slugs of products this project produced (rendered as internal links). */
  related_products?: string[];
  /** Slugs of the service pages involved (rendered as internal links). */
  related_services?: string[];
  /** Slugs of other case studies in the same family (internal links). */
  related_cases?: string[];
  /** Ids of the sections that are switched off. */
  hidden_sections?: string[];
  /** Word count of the rendered body, kept for the content audit. */
  word_count?: number;
  /** Hand-written meta description (110-160 chars) for the page header. */
  meta_description?: string;
  /** Intrinsic size of the hero image, so next/image can reserve the space. */
  image_width?: number;
  image_height?: number;
};

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  author: string;
  date: string;
  images: string[];
  faq: { question: string; answer: string }[];
  /** Present on records read from Supabase (snake_case columns → camelCase). */
  updatedAt?: string;
};

export type Testimonial = {
  id: number;
  name: string;
  company: string;
  role: string;
  content: string;
  rating: number;
};

export type Guide = {
  slug: string;
  title: string;
  desc: string;
  image: string;
  imageColor: string;
  sections: { heading: string; content: string }[];
};

export type NavItem = {
  label: string;
  href: string;
  children?: NavItem[];
};

export type PricingConfig = {
  /** CNY per 1 USD. Editable in admin; used only for display conversion. */
  usdRate: number;
  /** Cast acrylic sheet, CNY per m². Key = thickness in mm, value = { clear, colored, frosted }. */
  materialRates: Record<string, { clear: number; colored: number; frosted: number }>;
  /** Specialty sheet multipliers vs clear at the same thickness. */
  specialtyMultipliers: Record<string, number>; // mirror / fluorescent / customColor / specialty
  /** Processing rates in CNY, keyed by QuoteProcess. */
  processRates: Record<string, number>;
  complexityRates: Record<string, number>;
  leadTimeMultipliers: Record<string, number>;
  quantityDiscounts: Array<{ min: number; rate: number }>;
  /** Material waste allowance, e.g. 0.15 = +15%. */
  wasteRate: number;
  /** Minimum processing charge per order, CNY. */
  minimumProcessingFee: number;
  /** UV printing minimum charge per order, CNY. */
  uvMinimumFee: number;
  /** Packaging, CNY per piece (placeholder — adjust per size/protection). */
  packagingPerPiece: number;
};
