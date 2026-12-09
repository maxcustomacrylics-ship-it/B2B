import type { Product } from "@/lib/types";
import { safeJsonLd } from "@/lib/jsonld";
import { buildProductFaqs } from "@/lib/product-content";

export default function ProductFAQ({ product }: { product: Product }) {
  // Three company-wide questions (MOQ, lead time, sampling — true for the
  // factory regardless of the product), three written for this product's
  // category, and five written for this product. The list used to be eight
  // generic questions, six of which were identical on all 116 pages.
  const faqs = buildProductFaqs(product);

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs.map((f) => ({
      "@type": "Question",
      "name": f.q,
      "acceptedAnswer": { "@type": "Answer", "text": f.a },
    })),
  };

  return (
    <section className="mt-16" aria-labelledby="faq-heading">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(faqSchema) }} />
      <h2 id="faq-heading" className="text-2xl font-bold text-[#0F2744] mb-6">Frequently Asked Questions</h2>
      <div className="space-y-4 max-w-3xl">
        {faqs.map((faq, i) => (
          <details key={i} className="group rounded-xl border border-gray-200 bg-white">
            <summary className="px-5 py-4 cursor-pointer text-sm font-semibold text-[#0F2744] hover:text-blue-700 transition-colors list-none [&::-webkit-details-marker]:hidden flex items-center justify-between">
              {faq.q}
              <span className="text-gray-300 group-hover:rotate-45 transition-transform text-lg">+</span>
            </summary>
            <p className="px-5 pb-4 text-sm text-gray-500 leading-relaxed">{faq.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
