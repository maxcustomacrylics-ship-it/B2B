import type { Product } from "@/lib/types";
import { getProductContent } from "@/lib/product-content";

/**
 * Fallback list. These eight apply to almost every acrylic product, so they
 * are only shown when a product has no written list yet — see
 * `src/data/product-content/` for the per-product versions. A product added
 * in the admin has no written list until one is added for its slug, so this
 * is what a new product shows.
 *
 * The written list is what 116 of 116 products use, and it is text: a title
 * and one sentence per option. Until 2026-12-09 each option still drew a
 * 16:10 image box with a faint gear in it, which on a phone was a screen of
 * empty boxes per row. The eight image slots behind that box
 * (`customImg1…8` in the admin) only ever applied to products without a
 * written list, so no product could ever show one; they have been removed
 * from the admin and from here, and an option is a text card.
 */
const OPTIONS = [
  { title: "Size", desc: "Custom width, height, and depth to fit your space." },
  { title: "Shape", desc: "Rectangular, round, curved, or fully custom contours." },
  { title: "Color", desc: "Clear, frosted, tinted, mirrored, or custom color matching." },
  { title: "Logo", desc: "UV printing, laser engraving, or silk-screen branding." },
  { title: "Structure", desc: "Single piece, multi-tier, modular, or collapsible designs." },
  { title: "Finish", desc: "Diamond polished edges, matte, or textured surfaces." },
  { title: "Lighting", desc: "Integrated LED, edge-lit, or backlit illumination options." },
  { title: "Accessories", desc: "Hardware, mounting brackets, connectors, or fittings." },
];

export default function ProductCustomization({ product }: { product: Product }) {
  const written = getProductContent(product.slug)?.customization;
  const options = written && written.length > 0 ? written : OPTIONS;

  return (
    <section className="mt-16" aria-labelledby="customization-heading">
      <h2 id="customization-heading" className="text-2xl font-bold text-[#0F2744] mb-2">Customization Options</h2>
      <p className="text-gray-500 text-sm mb-6">
        Every {product.name.toLowerCase()} can be fully customized. Choose from the following options — our engineering team will help optimize your design.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {options.map((opt) => (
          <div key={opt.title} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <h4 className="text-sm font-semibold text-[#0F2744]">{opt.title}</h4>
            <p className="mt-1 text-xs text-gray-500 leading-relaxed">{opt.desc}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-gray-500">
        Contact our team to discuss your specific requirements — we accommodate custom requests of all types.
      </p>
    </section>
  );
}
