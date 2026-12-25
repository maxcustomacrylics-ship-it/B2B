import Link from "next/link";
import Container from "@/components/ui/Container";
import type { Product, ProductImage } from "@/lib/types";
import { productPath } from "@/lib/urls";

function getImgUrl(img: string | ProductImage): string {
  return typeof img === "string" ? img : img.src;
}

/**
 * The products a process page points at.
 *
 * Every service page used to link out to nothing but the contact form, so
 * the six process pages — the pages that explain what our production partners can do —
 * contributed almost nothing to the internal link graph (35 product links
 * across all six, measured 2026-12-08). This block gives each of them a
 * short, relevant set of products, which is also what a buyer wants to see
 * on a process page: what this process actually makes.
 *
 * A slug that is no longer in the database is skipped rather than rendered.
 */
export default function ProcessProducts({
  heading,
  intro,
  slugs,
  products,
}: {
  heading: string;
  intro: string;
  slugs: string[];
  products: Product[];
}) {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const list = slugs.map((slug) => bySlug.get(slug)).filter((p): p is Product => Boolean(p));

  if (list.length === 0) return null;

  return (
    <section className="bg-white" aria-labelledby="process-products-heading">
      <Container className="py-20 lg:py-24">
        <h2 id="process-products-heading" className="text-3xl font-bold text-[#0F2744] sm:text-4xl">
          {heading}
        </h2>
        <p className="mt-3 max-w-2xl text-gray-500 leading-relaxed">{intro}</p>

        <div className="mt-10 grid gap-6 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {list.map((p) => (
            <Link
              key={p.slug}
              href={productPath(p.slug)}
              className="group rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
            >
              <div className="aspect-square bg-gradient-to-br from-sky-50 to-blue-100/50 flex items-center justify-center">
                {p.images?.[0] ? (
                  <img
                    src={getImgUrl(p.images[0])}
                    alt={p.name}
                    className="w-full h-full object-contain"
                    loading="lazy"
                  />
                ) : (
                  <svg
                    className="w-8 h-8 text-gray-400/25"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <path d="m21 15-5-5L5 21" />
                  </svg>
                )}
              </div>
              <div className="p-3 flex-1">
                <h3 className="text-xs font-semibold leading-snug text-[#0F2744] group-hover:text-blue-700 transition-colors line-clamp-2">
                  {p.name}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
