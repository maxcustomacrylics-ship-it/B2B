import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import SchemaOrg from "@/components/shared/SchemaOrg";
import {
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
} from "@/lib/schema";
import { industryPages } from "@/data/industry-pages";
import { SITE_URL } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Acrylic Solutions by Industry",
  description:
    "Custom acrylic fabrication for 20 industries — retail, cosmetics, jewelry, museum, medical, signage and packaging. Drawing-led, small-batch friendly.",
};

export default async function IndustriesIndexPage() {
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Acrylic solutions by industry",
    numberOfItems: industryPages.length,
    itemListElement: industryPages.map((ind, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: ind.h1,
      url: `${SITE_URL}/en/industries/${ind.slug}`,
    })),
  };

  return (
    <>
      <SchemaOrg
        data={[
          generateCollectionPageSchema({
            name: "Acrylic Solutions by Industry",
            description:
              "Custom acrylic fabrication solutions by industry, from retail display to museum vitrines.",
            url: `${SITE_URL}/en/industries`,
          }),
          itemList,
          generateBreadcrumbSchema([
            { name: "Home", url: SITE_URL },
            { name: "Industries", url: `${SITE_URL}/en/industries` },
          ]),
        ]}
      />

      {/* ========== HERO ========== */}
      <section className="relative bg-white" aria-labelledby="industries-hero">
        <Container className="py-12 lg:py-16">
          <Breadcrumb
            items={[{ label: "Home", href: "/en" }, { label: "Industries" }]}
          />
          <div className="mt-6 max-w-3xl">
            <h1
              id="industries-hero"
              className="text-4xl font-bold tracking-tight text-[#0F2744] sm:text-5xl lg:text-[56px] lg:leading-tight"
            >
              Acrylic Solutions by Industry
            </h1>
            <p className="mt-4 text-base text-gray-500 leading-relaxed sm:text-lg">
              Every industry has its own material, tolerance and finishing
              constraints. Pick yours to see which acrylic processes, product
              formats and quality checks we apply to it.
            </p>
          </div>
        </Container>
      </section>

      {/* ========== INDUSTRY GRID ========== */}
      <section className="bg-gray-50" aria-labelledby="industry-list-heading">
        <Container className="py-16 lg:py-20">
          <h2
            id="industry-list-heading"
            className="sr-only"
          >
            Industry application pages
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {industryPages.map((ind) => (
              <Link
                key={ind.slug}
                href={`/en/industries/${ind.slug}`}
                className="group flex flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <h3 className="text-lg font-semibold text-[#0F2744] group-hover:text-blue-700 transition-colors">
                  {ind.h1}
                </h3>
                <p className="mt-2 flex-1 text-sm text-gray-500 leading-relaxed">
                  {ind.heroSubtitle}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F2744] group-hover:text-blue-700 transition-colors">
                  View solutions
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14" />
                    <path d="m12 5 7 7-7 7" />
                  </svg>
                </span>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* ========== CTA ========== */}
      <section className="bg-white" aria-labelledby="cta-heading">
        <Container className="py-20 lg:py-28">
          <div className="max-w-[640px] mx-auto text-center">
            <h2
              id="cta-heading"
              className="text-3xl font-bold text-[#0F2744] sm:text-4xl lg:text-5xl"
            >
              Not sure which process fits?
            </h2>
            <p className="mt-5 text-base text-gray-500 leading-relaxed sm:text-lg">
              Send us the drawing or a photo of the part you need. We will come
              back with a material recommendation, a process route and a quote.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/en/contact"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-8 py-4 text-sm font-semibold text-white hover:bg-[#1a3a5c] transition-colors shadow-sm"
              >
                Request a Quote
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </Link>
              <Link
                href="/en/services"
                className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#0F2744] bg-white px-8 py-4 text-sm font-semibold text-[#0F2744] hover:bg-blue-50 transition-colors"
              >
                See our capabilities
              </Link>
            </div>
            <p className="mt-8 text-sm text-gray-400">
              Our team typically responds within one business day.
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
