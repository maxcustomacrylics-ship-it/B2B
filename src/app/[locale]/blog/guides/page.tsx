import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import SchemaOrg from "@/components/shared/SchemaOrg";
import {
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
  generateItemListSchema,
} from "@/lib/schema";
import { getGuides } from "@/lib/data-store";
import { SITE_URL } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Acrylic Sourcing & Fabrication Guides",
  description:
    "Acrylic sourcing and fabrication guides — compare suppliers, choose cast or extruded sheet, design for production and reduce rejects.",
};

export default async function GuidesIndexPage() {
  const guides = await getGuides();

  return (
    <>
      <SchemaOrg
        data={[
          generateCollectionPageSchema({
            name: "Acrylic Sourcing & Fabrication Guides",
            description:
              "Acrylic sourcing and fabrication guides — compare suppliers, choose cast or extruded sheet, design for production and reduce rejects.",
            url: `${SITE_URL}/en/blog/guides`,
          }),
          generateItemListSchema(
            guides.map((g) => ({
              name: g.title,
              url: `${SITE_URL}/en/blog/guides/${g.slug}`,
            }))
          ),
          generateBreadcrumbSchema([
            { name: "Home", url: SITE_URL },
            { name: "Knowledge Center", url: `${SITE_URL}/en/blog` },
            { name: "Guides", url: `${SITE_URL}/en/blog/guides` },
          ]),
        ]}
      />

      {/* ========== HERO ========== */}
      <section className="relative bg-white" aria-labelledby="guides-hero">
        <Container className="py-12 lg:py-16">
          <Breadcrumb
            items={[
              { label: "Home", href: "/en" },
              { label: "Knowledge Center", href: "/en/blog" },
              { label: "Guides" },
            ]}
          />
          <div className="mt-6 max-w-3xl">
            <h1
              id="guides-hero"
              className="text-4xl font-bold tracking-tight text-[#0F2744] sm:text-5xl lg:text-[56px] lg:leading-tight"
            >
              Acrylic Sourcing &amp; Fabrication Guides
            </h1>
            <p className="mt-4 text-base text-gray-500 leading-relaxed sm:text-lg">
              Acrylic sourcing and fabrication guides on the questions that decide whether a
              quote is comparable: what material to specify, what to ask a supplier, and how
              to design a part so it survives production.
            </p>
          </div>
        </Container>
      </section>

      {/* ========== GUIDE GRID ========== */}
      <section className="bg-gray-50" aria-labelledby="guide-list-heading">
        <Container className="py-16 lg:py-20">
          <h2 id="guide-list-heading" className="sr-only">
            All guides
          </h2>
          <div className="grid gap-6 sm:grid-cols-2">
            {guides.map((g) => (
              <Link
                key={g.slug}
                href={`/en/blog/guides/${g.slug}`}
                className="group flex flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <h3 className="text-lg font-semibold text-[#0F2744] group-hover:text-blue-700 transition-colors">
                  {g.title}
                </h3>
                <p className="mt-2 flex-1 text-sm text-gray-500 leading-relaxed">
                  {g.desc}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F2744] group-hover:text-blue-700 transition-colors">
                  Read the guide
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

          <div className="mt-12 rounded-2xl border border-gray-200 bg-white p-8 text-center">
            <h3 className="text-xl font-semibold text-[#0F2744]">
              Looking for a specific topic?
            </h3>
            <p className="mx-auto mt-2 max-w-xl text-sm text-gray-500 leading-relaxed">
              The knowledge center also carries shorter articles on acrylic
              sourcing, material comparison, edge finishing and fabrication
              tolerances.
            </p>
            <Link
              href="/en/blog"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#0F2744] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1a3a5c] transition-colors"
            >
              Browse all articles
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
          </div>
        </Container>
      </section>
    </>
  );
}
