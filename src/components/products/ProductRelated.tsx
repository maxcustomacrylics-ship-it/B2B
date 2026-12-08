import Link from "next/link";
import type { Product, ProductImage } from "@/lib/types";
import { productPath } from "@/lib/urls";

function getImgUrl(img: string | ProductImage): string {
  return typeof img === "string" ? img : img.src;
}

export default function ProductRelated({ current, allProducts }: { current: Product; allProducts: Product[] }) {
  // Related products are drawn from the same category, but the window
  // rotates through the category instead of always taking the first four.
  //
  // With a fixed "first four" window only the four highest products of each
  // category were ever linked to — 57 of the 121 product pages had a single
  // inbound internal link (their category page) and nothing else, measured
  // 2026-12-08. Rotating the window means every product in a category is
  // linked from its neighbours, so the whole catalogue is reachable.
  const siblings = allProducts.filter((p) => p.category === current.category);
  const position = siblings.findIndex((p) => p.slug === current.slug);
  const others = siblings.filter((p) => p.slug !== current.slug);

  const related =
    position > -1 && others.length > 0
      ? [...others.slice(position % others.length), ...others.slice(0, position % others.length)].slice(0, 4)
      : others.slice(0, 4);

  if (related.length === 0) return null;

  return (
    <section className="mt-16" aria-labelledby="related-heading">
      <h2 id="related-heading" className="text-2xl font-bold text-[#0F2744] mb-2">Related Products</h2>
      <p className="text-gray-500 text-sm mb-6">Explore more products in this category.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {related.map((p) => (
          <Link key={p.slug} href={productPath(p.slug)} className="group rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow">
            <div className="aspect-square bg-gradient-to-br from-blue-50 to-blue-200/50 flex items-center justify-center">
              {p.images?.[0] ? (
                <img src={getImgUrl(p.images[0])} alt={p.name} className="w-full h-full object-contain" loading="lazy" />
              ) : (
                <svg className="w-8 h-8 text-gray-300/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.6"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
              )}
            </div>
            <div className="p-3">
              <h3 className="text-sm font-semibold text-[#0F2744] group-hover:text-blue-700 transition-colors line-clamp-2">{p.name}</h3>
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#0F2744] group-hover:text-blue-700 transition-colors">
                View Details →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
