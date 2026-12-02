import Link from "next/link";
import Container from "@/components/ui/Container";
import { Upload, MessageCircle } from "lucide-react";
import { HOME_FAQS } from "@/data/home-faq";

const faqs = HOME_FAQS.map(({ q, a }) => ({ q, a }));

export default function FAQSection() {
  return (
    <section id="faq" className="py-20 lg:py-28 bg-gray-50">
      <Container>
        {/* Heading */}
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-[#0F2744] sm:text-4xl">
            Frequently Asked Questions About Custom Acrylic Projects
          </h2>
          <p className="mt-3 text-gray-500 max-w-2xl mx-auto leading-relaxed">
            Find answers to common questions about custom acrylic fabrication, engineering support, project coordination, quality control and worldwide delivery.
          </p>
        </div>

        {/* FAQ grid */}
        <div className="max-w-4xl mx-auto grid gap-4 sm:grid-cols-2">
          {faqs.map((faq, i) => (
            <details
              key={i}
              className="group rounded-xl border border-gray-200 bg-white [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-[#0F2744] list-none flex items-start justify-between gap-3">
                <span>{faq.q}</span>
                <span className="shrink-0 text-gray-400 group-open:hidden text-lg leading-none mt-0.5">+</span>
                <span className="shrink-0 text-gray-400 hidden group-open:block text-lg leading-none mt-0.5">−</span>
              </summary>
              <p className="px-5 pb-4 text-sm text-gray-500 leading-relaxed">
                {faq.a}
              </p>
            </details>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-14 rounded-xl bg-white border border-gray-200 p-8 text-center max-w-2xl mx-auto shadow-sm">
          <h3 className="text-xl font-bold text-[#0F2744]">Still have questions?</h3>
          <p className="mt-2 text-gray-500 leading-relaxed max-w-lg mx-auto">
            Our engineering team is ready to review your project requirements and recommend the best solution.
          </p>
          <div className="mt-5 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/en/contact"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1a3a5c] transition-colors shadow-sm"
            >
              <MessageCircle className="h-4 w-4" /> Ask Our Team
            </Link>
            <Link
              href="/en/contact"
              className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#0F2744] bg-white px-6 py-3 text-sm font-semibold text-[#0F2744] hover:bg-blue-50 transition-colors"
            >
              <Upload className="h-4 w-4" /> Upload Your Drawing
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
