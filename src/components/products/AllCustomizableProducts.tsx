import Link from "next/link";
import Container from "@/components/ui/Container";
import { productPath } from "@/lib/urls";
import type { Product, ProductImage } from "@/lib/types";

export type CategoryGroup = {
  slug: string;
  title: string;
  oldCats: string[];
};

type Props = {
  products: Product[];
  groups: CategoryGroup[];
};

function getImgUrl(img: string | ProductImage): string {
  return typeof img === "string" ? img : img.src;
}

/**
 * Full-range index shown on /en/products (the product hub).
 * Every link points to the product's single canonical detail page — no
 * duplicate product URLs are created, and category ownership is untouched.
 * The custom-acrylic-parts landing page shows only engineered parts instead.
 */
export default function AllCustomizableProducts({ products, groups }: Props) {
  const grouped = groups
    .map((g) => ({
      ...g,
      items: products.filter((p) => g.oldCats.includes(p.category)),
    }))
    .filter((g) => g.items.length > 0);

  const total = grouped.reduce((n, g) => n + g.items.length, 0);

  return (
    <section className="bg-gray-50" aria-labelledby="all-customizable-heading">
      <Container className="py-16 lg:py-20">
        <div className="max-w-3xl">
          <h2 id="all-customizable-heading" className="text-3xl font-bold text-[#0F2744] sm:text-4xl">
            All Customizable Products
          </h2>
          <p className="mt-4 text-base leading-relaxed text-gray-600">
            Every product in our range is made to your specifications — not a fixed catalogue item. Choose any
            product below and we will build it to your drawing, size, thickness, color, edge finish and branding.
            Browse all {total} customizable products across {grouped.length} categories.
          </p>
        </div>

        <nav aria-label="Customizable product categories" className="mt-8 flex flex-wrap gap-2">
          {grouped.map((g) => (
            <a
              key={g.slug}
              href={`#catalog-${g.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-4 py-1.5 text-sm font-medium text-[#0F2744] transition-colors hover:border-[#0F2744]"
            >
              {g.title}
              <span className="text-xs text-gray-400">{g.items.length}</span>
            </a>
          ))}
        </nav>

        <div className="mt-12 space-y-14">
          {grouped.map((g) => (
            <div key={g.slug} id={`catalog-${g.slug}`} className="scroll-mt-24">
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-gray-200 pb-3">
                <h3 className="text-xl font-semibold text-[#0F2744]">
                  {g.title}
                  <span className="ml-2 text-sm font-normal text-gray-400">{g.items.length} products</span>
                </h3>
                <Link
                  href={`/en/products/${g.slug}`}
                  className="text-sm font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700"
                >
                  View category
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {g.items.map((p) => (
                  <Link
                    key={p.slug}
                    href={productPath(p.slug)}
                    className="group flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div className="aspect-square flex items-center justify-center overflow-hidden bg-gradient-to-br from-blue-50 to-sky-100/50">
                      {p.images?.[0] ? (
                        <img
                          src={getImgUrl(p.images[0])}
                          alt={p.name}
                          className="h-full w-full object-contain transition-transform group-hover:scale-105"
                        />
                      ) : (
                        <svg
                          className="h-10 w-10 text-gray-400/25"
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
                        </svg>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-3">
                      <h4 className="line-clamp-2 text-xs font-semibold leading-snug text-[#0F2744] group-hover:text-blue-700 transition-colors">
                        {p.name}
                      </h4>
                      <span className="mt-auto pt-2 text-[11px] font-medium text-gray-400">
                        Made to your drawing
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
