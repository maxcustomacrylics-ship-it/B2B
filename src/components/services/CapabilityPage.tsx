import EditableBody from "@/components/shared/EditableBody";
import type { ReactNode } from "react";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { getProducts } from "@/lib/data-store";
import { getServicePage } from "@/data/service-pages";
import { getPageSeoOverride, pickSeoH1, pickSeoIntro } from "@/lib/page-seo-overrides";
import { productPath } from "@/lib/urls";
import SchemaOrg from "@/components/shared/SchemaOrg";
import {
  generateBreadcrumbSchema,
  generateServiceSchema,
} from "@/lib/schema";
import { SITE_URL } from "@/lib/utils";
import { ArrowRight, Upload } from "lucide-react";

export type CapabilityRow = { title: string; note?: string; href?: string };

export type CapabilityColumn = {
  heading: string;
  intro: string;
  rows?: CapabilityRow[];
  list?: string[];
  note?: ReactNode;
};

export type CapabilityPageConfig = {
  slug: string;
  title: string;
  description: string;
  breadcrumbLabel: string;
  hero: string;
  highlights: { k: string; v: string }[];
  process: CapabilityColumn;
  envelopeHeading?: string;
  material: CapabilityColumn;
  combination: CapabilityColumn;
  sampleSlugs: string[];
  proofLabel?: string;
  cta: { heading: string; intro: string };
};

function ColumnBody({ column }: { column: CapabilityColumn }) {
  return (
    <>
      <h2 className="text-2xl font-bold text-[#0F2744] sm:text-3xl">
        {column.heading}
      </h2>
      <p className="mt-4 text-sm text-gray-500 leading-relaxed">{column.intro}</p>

      {column.list && (
        <ul className="mt-6 space-y-2.5 text-sm text-gray-500">
          {column.list.map((item) => (
            <li key={item} className="flex gap-2.5">
              <span className="text-[#0F2744] font-semibold" aria-hidden="true">—</span>
              {item}
            </li>
          ))}
        </ul>
      )}

      {column.rows && (
        <dl className="mt-7 divide-y divide-gray-200 border-t border-gray-200">
          {column.rows.map((row) => (
            <div key={row.title} className="py-3">
              <dt className="text-sm font-semibold text-[#0F2744]">
                {row.href ? (
                  <Link
                    href={row.href}
                    className="underline underline-offset-2 hover:text-blue-700"
                  >
                    {row.title}
                  </Link>
                ) : (
                  row.title
                )}
              </dt>
              {row.note && (
                <dd className="mt-0.5 text-sm text-gray-500 leading-relaxed">
                  {row.note}
                </dd>
              )}
            </div>
          ))}
        </dl>
      )}

      {column.note && (
        <p className="mt-5 text-sm text-gray-500 leading-relaxed">{column.note}</p>
      )}
    </>
  );
}

/**
 * Shared four-section capability layout for the six process pages.
 * Specs and material data come from `src/data/service-pages.ts`, so the visible
 * envelope and the underlying data record cannot drift apart.
 */
export default async function CapabilityPage({
  config,
}: {
  config: CapabilityPageConfig;
}) {
  const products = await getProducts();
  const service = getServicePage(config.slug);
  const seo = await getPageSeoOverride(`/en/services/${config.slug}`);
  const specs = service?.specs ?? [];
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const sampleParts = config.sampleSlugs
    .map((slug) => bySlug.get(slug))
    .filter((p): p is (typeof products)[number] => Boolean(p));

  return (
    <>
      <SchemaOrg
        data={[
          generateBreadcrumbSchema([
            { name: "Home", url: SITE_URL },
            { name: "Services", url: `${SITE_URL}/services` },
            {
              name: config.breadcrumbLabel,
              url: `${SITE_URL}/services/${config.slug}`,
            },
          ]),
          generateServiceSchema({
            name: config.title,
            description: config.description,
            path: `/en/services/${config.slug}`,
          }),
        ]}
      />

      {/* ========== 1. HERO + CAPACITY FIGURES ========== */}
      <section className="bg-white" aria-labelledby="capability-hero-heading">
        <Container className="py-12 lg:py-16">
          <Breadcrumb
            items={[
              { label: "Home", href: "/en" },
              { label: "Services", href: "/en/services" },
              { label: config.breadcrumbLabel },
            ]}
          />
          <div className="mt-8 max-w-3xl">
            <h1
              id="capability-hero-heading"
              className="text-4xl font-bold tracking-tight text-[#0F2744] sm:text-5xl lg:text-[56px] lg:leading-tight"
            >
              {pickSeoH1(`/en/services/${config.slug}`, config.title, seo)}
            </h1>
            <p className="mt-5 text-base text-gray-500 leading-relaxed sm:text-lg">
              {pickSeoIntro(`/en/services/${config.slug}`, config.hero, seo)}
            </p>
          </div>

          <dl className="mt-12 grid grid-cols-2 border-t border-gray-200 sm:grid-cols-4">
            {config.highlights.map((item) => (
              <div
                key={item.k}
                className="border-b border-gray-200 py-5 sm:border-b-0 sm:pr-6"
              >
                <dt className="text-xs uppercase tracking-wider text-gray-400">
                  {item.k}
                </dt>
                <dd className="mt-1.5 text-lg font-semibold text-[#0F2744]">
                  {item.v}
                </dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      <EditableBody path={`/en/services/${config.slug}`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      {/* ========== 2. PROCESS + PRODUCTION ENVELOPE ========== */}
      <section className="bg-gray-50" aria-labelledby="process-heading">
        <Container className="py-14 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            <div id="process-heading">
              <ColumnBody column={config.process} />
            </div>
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
                {config.envelopeHeading ?? "Production envelope"}
              </h3>
              <dl className="mt-4 divide-y divide-gray-200 border-t border-gray-200">
                {specs.map((spec) => (
                  <div key={spec.label} className="flex justify-between gap-4 py-3.5">
                    <dt className="text-sm text-gray-500">{spec.label}</dt>
                    <dd className="text-sm font-semibold text-[#0F2744] text-right">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Container>
      </section>

      {/* ========== 3. MATERIAL + COMBINED CAPABILITY ========== */}
      <section className="bg-white" aria-labelledby="material-heading">
        <Container className="py-14 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            <div id="material-heading">
              <ColumnBody column={config.material} />
            </div>
            <div>
              <ColumnBody column={config.combination} />
            </div>
          </div>
        </Container>
      </section>

      </EditableBody>
      {/* ========== 4. APPLICATION PROOF + QUOTE ========== */}
      <section className="bg-gray-50" aria-labelledby="capability-cta-heading">
        <Container className="py-14 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            {config.proofLabel ?? "Parts produced with this capability"}
          </p>
          <div className="mt-5 grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
            {sampleParts.map((p) => {
              const img = p.images?.[0];
              const src = typeof img === "string" ? img : img?.src;
              return (
                <Link
                  key={p.slug}
                  href={productPath(p.slug)}
                  className="group rounded-xl border border-gray-200 bg-white overflow-hidden hover:shadow-md transition-shadow"
                >
                  <div className="aspect-square bg-gradient-to-br from-sky-50 to-blue-100/50 flex items-center justify-center">
                    {src ? (
                      <img
                        src={src}
                        alt={p.name}
                        className="w-full h-full object-contain"
                        loading="lazy"
                      />
                    ) : (
                      <span className="text-xs text-gray-400">Acrylic</span>
                    )}
                  </div>
                  <p className="p-3 text-xs font-semibold leading-snug text-[#0F2744] group-hover:text-blue-700 line-clamp-2">
                    {p.name}
                  </p>
                </Link>
              );
            })}
          </div>

          <div className="mt-12 rounded-2xl bg-gradient-to-br from-[#0F2744] to-[#1a3a5c] p-8 md:p-10 text-white flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="capability-cta-heading" className="text-2xl font-bold sm:text-3xl">
                {config.cta.heading}
              </h2>
              <p className="mt-3 max-w-xl text-sm text-blue-200 leading-relaxed">
                {config.cta.intro}
              </p>
            </div>
            <Link
              href="/en/quote"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-[#0F2744] hover:bg-blue-50 transition-colors shadow-sm flex-shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload Your Drawing
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}
