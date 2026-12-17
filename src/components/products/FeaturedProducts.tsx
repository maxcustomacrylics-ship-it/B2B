import Link from "next/link";
import Container from "@/components/ui/Container";
import type { Product, ProductImage } from "@/lib/types";
import { productPath } from "@/lib/urls";

function getImgUrl(img: string | ProductImage): string {
  return typeof img === "string" ? img : img.src;
}

/**
 * The products shown on the homepage.
 *
 * Curated by hand rather than by category order, so the homepage always
 * leads with one recognisable product from every category — the twelve
 * product families a buyer is most likely to look for first.
 *
 * A slug that no longer exists in the database is skipped rather than
 * rendered, so a deleted product leaves a gap instead of a 404 link.
 */
const FEATURED_SLUGS = [
  // Display stands
  "acrylic-watch-display-stand",
  "acrylic-led-display-tower",
  "acrylic-knife-display-stand",
  "acrylic-shock-absorber-display-stand",
  "acrylic-clutch-purse-display-rack",
  "acrylic-chewing-tobacco-display-stand",
  "acrylic-vape-display-cabinet",
  "acrylic-countertop-wine-display-stand",
  "acrylic-bakery-display-case",
  // Boxes
  "magnetic-acrylic-box",
  // Signs
  "acrylic-3d-letter-sign",
  // Trophies
  "acrylic-award-brushed-metal-base",
  // Home & office
  "acrylic-reading-stand",
  "amber-acrylic-document-rack",
  "amber-acrylic-bookshelf",
  "acrylic-hexagon-decor",
  // Accessories
  "acrylic-rocking-sand-keychain",
  "acrylic-flowing-sand-bear-keychain",
  "acrylic-christmas-ornaments",
];

export default function FeaturedProducts({ products }: { products: Product[] }) {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const featured = FEATURED_SLUGS.map((slug) => bySlug.get(slug)).filter(
    (p): p is Product => Boolean(p),
  );

  if (featured.length === 0) return null;

  return (
    <section className="bg-white" aria-labelledby="featured-products-heading">
      <Container className="py-20 lg:py-28">
        <div className="max-w-2xl">
          <h2 id="featured-products-heading" className="text-3xl font-bold text-[#0F2744] sm:text-4xl">
            Featured custom acrylic products
          </h2>
          <p className="mt-3 text-gray-500 leading-relaxed">
            A starting point for most projects. Every size, thickness and finish is
            cut to your drawing — tell us what you need and we will confirm the
            specification before production.
          </p>
        </div>

        <div className="mt-12 grid gap-6 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {featured.map((p) => (
            <Link
              key={p.slug}
              href={productPath(p.slug)}
              className="group rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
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
                    className="w-10 h-10 text-gray-400/25"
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
              <div className="p-4 flex flex-col flex-1">
                <h3 className="text-sm font-semibold text-[#0F2744] group-hover:text-blue-700 transition-colors line-clamp-2">
                  {p.name}
                </h3>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#0F2744] group-hover:text-blue-700 transition-colors">
                  View details →
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            href="/en/products"
            className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#0F2744] bg-white px-8 py-4 text-sm font-semibold text-[#0F2744] hover:bg-blue-50 transition-colors"
          >
            Browse all product categories
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </Link>
        </div>
      </Container>
    </section>
  );
}
