import type { Product } from "@/lib/types";

/**
 * The eight "why choose us" tiles.
 *
 * These used to be the same eight claims with the same eight sentences on
 * all 116 product pages — the single largest block of duplicated copy on the
 * site. They are now written per category: a buyer looking at a machine
 * guard cares about impact rating and cleanability, and a buyer looking at a
 * gift box cares about the bond and the insert. Both of them get the same
 * eight *concepts*, but the copy underneath says something different.
 *
 * `tiles` is supplied by `src/lib/product-blocks.ts`; the constant below is
 * only the fallback for a category with no profile yet.
 *
 * Each tile can carry an image, configured once for the whole site in the
 * admin (Settings → Why Choose Us — Product Page (8)). None are configured,
 * so until 2026-12-09 every tile drew a 16:10 box with a faint emoji in it.
 * An empty box is not a design, and on a phone eight of them were three
 * screens of nothing, so a tile without an image is now a text card: the
 * image area is rendered only when a slot is actually filled.
 */
const FALLBACK_TILES = [
  { title: "Production Network", desc: "Your parts are made by the specialist workshop we assign to the job; we review the drawing, manage production and inspect before shipment." },
  { title: "OEM & ODM", desc: "Custom manufacturing based on your drawings, samples, or concepts." },
  { title: "Engineering Support", desc: "Our engineers review every design for manufacturability and optimization." },
  { title: "Quality Inspection", desc: "Multi-stage QC from incoming materials to final pre-shipment inspection." },
  { title: "Fast Quotation", desc: "Receive a detailed quote within 24 hours — no minimum order required." },
  { title: "Worldwide Shipping", desc: "Reliable international logistics with full tracking and insurance options." },
  { title: "Material Choice", desc: "Cast or extruded acrylic selected for the application, in the grade and thickness your part needs." },
  { title: "Export Packaging", desc: "Individual polybags, foam inserts, branded boxes, or wooden crates." },
];

export type FeatureTile = { title: string; desc: string };

export default function ProductFeatures({
  product,
  settings,
  tiles,
  heading,
  intro,
}: {
  product: Product;
  settings?: Record<string, string>;
  tiles?: FeatureTile[];
  heading?: string;
  intro?: string;
}) {
  const list = tiles && tiles.length > 0 ? tiles : FALLBACK_TILES;

  return (
    <section className="mt-16" aria-labelledby="features-heading">
      <h2 id="features-heading" className="text-2xl font-bold text-[#0F2744] mb-2">
        {heading ?? "Why Choose Max Custom Acrylics"}
      </h2>
      <p className="text-gray-500 text-sm mb-6">
        {intro ??
          "Engineering support, a managed production network, and worldwide shipping — here's why businesses choose us for custom acrylic products."}
      </p>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((f, i) => {
          // The image slots are configured in the admin under whyChooseImg1…8,
          // so a category tile keeps the artwork of the slot it sits in. A
          // slot that has never been filled renders no image area at all.
          const img = settings?.[`whyChooseImg${i + 1}`];
          return (
            <div key={f.title} className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm group">
              {img && (
                <div className="aspect-[16/10] bg-gradient-to-br from-gray-50 to-gray-200/50">
                  <img src={img} alt={f.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
              )}
              <div className="p-4">
                <h3 className="text-sm font-semibold text-[#0F2744]">{f.title}</h3>
                <p className="mt-1 text-xs text-gray-500 leading-relaxed">{f.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
