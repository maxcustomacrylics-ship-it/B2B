/**
 * The homepage FAQ.
 *
 * One list, used in three places:
 *   - the visible accordion on the homepage
 *   - the homepage FAQPage schema
 *   - src/components/home/FAQSection.tsx
 *
 * Keeping them on one list is what guarantees the structured data and the
 * text on the page cannot drift apart (SEO-RULES §5.3: 博客/首页类页面的
 * FAQPage 必须和页面上看得见的问答一致).
 *
 * Four of the questions are editable from the admin area (Settings → FAQ).
 * Those carry a `settings` pointer; if the admin leaves a field empty the
 * static wording below is used instead.
 */

import { SUPPLY_POLICY } from "@/lib/supply-policy";

export type HomeFaq = {
  q: string;
  a: string;
};

type HomeFaqEntry = HomeFaq & {
  /** Stable identifier — also the key of the settings override. */
  key: string;
  /** Admin-editable override: the settings keys for question and answer. */
  settings?: { q: string; a: string };
};

export const HOME_FAQS: HomeFaqEntry[] = [
  {
    key: "customization",
    q: "Can all products be customized?",
    a: "Yes. Every product can be customized in dimensions, material, color, finish, and branding.",
    settings: { q: "faq1Q", a: "faq1A" },
  },
  {
    key: "drawings",
    q: "Can you manufacture based on our drawings or samples?",
    a: "Yes. Send us your CAD files, technical drawings, or even a physical sample. Our engineering team will review everything and confirm manufacturability before providing a quotation.",
    settings: { q: "faq3Q", a: "faq3A" },
  },
  {
    key: "moq",
    q: "What is your minimum order quantity (MOQ)?",
    a: `MOQ is flexible and depends on the product type. ${SUPPLY_POLICY.moq.full}. We accommodate both small custom orders and large production runs.`,
    settings: { q: "faq2Q", a: "faq2A" },
  },
  {
    key: "materials",
    q: "What acrylic materials do you use?",
    a: "We work with cast acrylic, extruded acrylic, frosted, coloured, mirror, and specialty acrylic grades. Thicknesses range from 1mm to 50mm. We also process PETG, polycarbonate, PVC and ABS for specific applications.",
  },
  {
    key: "designReview",
    q: "Can you help improve our design before production?",
    a: "Absolutely. Our engineering team provides design-for-manufacturing review at no extra cost. We can suggest material optimisations, process improvements, and cost-saving modifications before production begins.",
  },
  {
    key: "samples",
    q: "Can you provide samples before mass production?",
    a: "Yes. We strongly recommend a pre-production sample for approval. This allows you to verify dimensions, finish quality, colour accuracy, and overall workmanship before we proceed with the full production run.",
  },
  {
    key: "quality",
    q: "How do you ensure product quality?",
    a: "Quality control is integrated throughout the process — incoming material inspection, in-process checks at key production stages, final dimensional and visual inspection, and pre-shipment photo reports. You know exactly what you are receiving.",
  },
  {
    key: "leadTime",
    q: "How long does production take?",
    a: "Standard production lead time is 10–18 business days depending on complexity and quantity. Rush orders can be completed in 5–7 business days. We provide a confirmed timeline with every quotation.",
    settings: { q: "faq4Q", a: "faq4A" },
  },
  {
    key: "shipping",
    q: "Which countries do you ship to?",
    a: "We ship to over 30 countries worldwide via sea freight, air freight and express courier. We handle export documentation including commercial invoice, packing list and certificate of origin.",
  },
  {
    key: "nda",
    q: "Can you sign an NDA?",
    a: "Yes. We regularly sign non-disclosure agreements with clients. Your designs, specifications and project details remain confidential throughout our engagement.",
  },
  {
    key: "fileFormats",
    q: "What file formats do you accept?",
    a: "We accept DXF, DWG, AI, EPS, PDF, SVG (vector), STEP, IGES (3D), and high-resolution reference images. Our engineering team can also work from sketches, photos or physical samples.",
  },
  {
    key: "multiProcess",
    q: "Can you combine multiple manufacturing processes?",
    a: "Yes — and we do this regularly. A single project often involves laser cutting, CNC machining, diamond polishing, UV printing and assembly. Our engineering team coordinates all processes into one seamless workflow.",
  },
  {
    key: "whyUs",
    q: "Why work with Max Custom Acrylics?",
    a: "We combine engineering expertise, access to qualified manufacturing partners, rigorous quality control and professional project management. You get a single point of contact who handles everything from design review to delivery — giving you confidence and saving you time.",
  },
];

/**
 * The FAQ as it should be rendered, with the admin overrides applied.
 *
 * An empty settings field falls back to the static wording, so clearing a
 * field in the admin never leaves a blank question on the page.
 */
export function buildHomeFaqs(settings?: Record<string, string>): HomeFaq[] {
  return HOME_FAQS.map((f) => {
    if (!f.settings) return { q: f.q, a: f.a };
    const q = settings?.[f.settings.q]?.trim();
    const a = settings?.[f.settings.a]?.trim();
    return { q: q || f.q, a: a || f.a };
  });
}
