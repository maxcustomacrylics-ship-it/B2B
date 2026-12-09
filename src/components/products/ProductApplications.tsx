import type { Product } from "@/lib/types";
import { getProductContent } from "@/lib/product-content";
import { getCategoryLimits } from "@/lib/product-blocks";

/**
 * "Applications & Limitations".
 *
 * Stating where a product is *not* suitable looks like a weaker pitch but
 * does the opposite: it reads as engineering competence, and it filters out
 * enquiries that could never have produced a good order. The material
 * limitations are properties of PMMA itself, not of this factory.
 *
 * SEO-RULES §6.1 requires every product page to say what acrylic is not
 * suitable for — chemical crazing, the UV ceiling, food contact, the limits
 * of flame polishing. Those four subjects are on every page, but the copy is
 * written per category (`src/data/product-category-limits.ts`): the facts
 * are the same, what differs is where the damage shows up on a bonded box
 * versus a printed sign. The product-specific limits written in
 * `src/data/product-content/` are prepended to them.
 */
export default function ProductApplications({ product }: { product: Product }) {
  const content = getProductContent(product.slug);

  // Applications come from the product record when present; the fallback list
  // covers the common end uses for acrylic display products.
  const applications = product.applications?.length
    ? product.applications
    : content?.applications?.length
      ? content.applications
      : [
          "Retail & boutique merchandising",
          "Trade show & exhibition displays",
          "Museum & gallery presentation",
          "Office & corporate branding",
          "Hospitality & retail environments",
        ];

  // Product-specific limits first — they are what a buyer of *this* product
  // needs to know — then the four facts that hold for all acrylic, written
  // for this product's category.
  const limitations = [
    ...(content?.limits ?? []),
    ...getCategoryLimits(product.category),
  ];

  return (
    <section className="mt-16" aria-labelledby="applications-heading">
      <h2 id="applications-heading" className="text-2xl font-bold text-[#0F2744] mb-2">
        Applications &amp; Limitations
      </h2>
      <p className="text-gray-500 text-sm mb-6">
        Where this product works well, and where acrylic itself is the wrong
        choice. Tell us your application and we&apos;ll confirm the material and
        finish before you commit to an order.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0F2744] mb-4">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-xs text-green-700">
              ✓
            </span>
            Typical applications
          </h3>
          <ul className="space-y-2.5">
            {applications.map((a) => (
              <li key={a} className="flex items-start gap-2 text-sm text-gray-600">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-green-500" />
                {a}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0F2744] mb-4">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-200 text-xs text-amber-800">
              !
            </span>
            Worth knowing before you order
          </h3>
          <dl className="space-y-3">
            {limitations.map((l) => (
              <div key={l.title}>
                <dt className="text-sm font-medium text-[#0F2744]">{l.title}</dt>
                <dd className="mt-0.5 text-xs leading-relaxed text-gray-600">
                  {l.detail}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
