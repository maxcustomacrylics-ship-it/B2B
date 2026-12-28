import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { getProducts } from "@/lib/data-store";
import { getServicePage } from "@/data/service-pages";
import { productPath } from "@/lib/urls";
import SchemaOrg from "@/components/shared/SchemaOrg";
import {
  generateBreadcrumbSchema,
  generateFAQSchema,
  generateServiceSchema,
} from "@/lib/schema";
import { SITE_URL } from "@/lib/utils";
import { ArrowRight, Upload } from "lucide-react";

export const dynamic = "force-dynamic";

const SERVICE_INFO = {
  slug: "laser-cutting",
  name: "Acrylic Laser Cutting Service",
  description:
    "Custom acrylic laser cutting to your drawing — CO₂ cut displays, signage and industrial parts in 1–25 mm sheet, ±0.1 mm tolerance. Request a quote.",
  breadcrumbLabel: "Acrylic Laser Cutting",
};

export const metadata: Metadata = {
  title: SERVICE_INFO.name,
  description: SERVICE_INFO.description,
};

const PROCESS_LIMITS = [
  { label: "Edge finish", laser: "Flame-polished as cut", cnc: "Machined; polish separately" },
  { label: "Sheet thickness", laser: "1–25 mm", cnc: "Up to 50 mm" },
  { label: "Geometry", laser: "2D profiles, slots, engraving", cnc: "3D contours, pockets, threads" },
];

const SAMPLE_SLUGS = [
  "acrylic-wayfinding-signs",
  "logo-sign",
  "acrylic-retail-display-stand",
  "acrylic-display-rack-for-electronic-products",
  "sneeze-guard",
  "acrylic-large-machine-protective-cover",
];

export default async function LaserCuttingPage() {
  const products = await getProducts();
  const service = getServicePage(SERVICE_INFO.slug);
  const specs = service?.specs ?? [];
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const sampleParts = SAMPLE_SLUGS.map((slug) => bySlug.get(slug)).filter(
    (p): p is (typeof products)[number] => Boolean(p)
  );
  const faqs = [
    ...(service?.faqs ?? []).map((f) => ({ q: f.question, a: f.answer })),
    {
      q: "Can laser cutting be combined with other processes?",
      a: "Yes. Laser cutting creates the 2D profile, then CNC machining adds 3D features, diamond polishing upgrades visible edges, and UV printing adds branding. We coordinate all steps under one engineering review.",
    },
  ];

  return (
    <>
      <SchemaOrg
        data={[
          generateBreadcrumbSchema([
            { name: "Home", url: SITE_URL },
            { name: "Services", url: `${SITE_URL}/services` },
            {
              name: SERVICE_INFO.breadcrumbLabel,
              url: `${SITE_URL}/services/${SERVICE_INFO.slug}`,
            },
          ]),
          generateServiceSchema({
            name: SERVICE_INFO.name,
            description: SERVICE_INFO.description,
            path: `/en/services/${SERVICE_INFO.slug}`,
          }),
          generateFAQSchema(faqs.map((f) => ({ question: f.q, answer: f.a }))),
        ]}
      />

      {/* ========== 1. HERO + KEY FIGURES ========== */}
      <section className="bg-white" aria-labelledby="laser-cutting-hero-heading">
        <Container className="py-12 lg:py-16">
          <Breadcrumb
            items={[
              { label: "Home", href: "/en" },
              { label: "Services", href: "/en/services" },
              { label: SERVICE_INFO.breadcrumbLabel },
            ]}
          />
          <div className="mt-8 max-w-3xl">
            <h1
              id="laser-cutting-hero-heading"
              className="text-4xl font-bold tracking-tight text-[#0F2744] sm:text-5xl lg:text-[56px] lg:leading-tight"
            >
              {SERVICE_INFO.name}
            </h1>
            <p className="mt-5 text-base text-gray-500 leading-relaxed sm:text-lg">
              Precision CO₂ laser cutting for custom acrylic displays, signage,
              retail fixtures and industrial components — made to your drawings,
              with flame-polished edges straight from the machine.
            </p>
            <div className="mt-7">
              <Link
                href="/en/quote"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F2744] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1a3a5c] transition-colors shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Upload Your Drawing
              </Link>
            </div>
          </div>

          <dl className="mt-12 grid grid-cols-2 border-t border-gray-200 sm:grid-cols-4">
            {[
              { k: "Sheet thickness", v: "1–25 mm" },
              { k: "Cut tolerance", v: "±0.1 mm" },
              { k: "Max bed size", v: "2,500 × 1,300 mm" },
              { k: "Standard lead time", v: "7–15 business days" },
            ].map((item) => (
              <div key={item.k} className="border-b border-gray-200 py-5 sm:border-b-0 sm:pr-6">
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

      {/* ========== 2. SPECIFICATIONS & PROCESS FIT ========== */}
      <section className="bg-gray-50" aria-labelledby="specs-heading">
        <Container className="py-14 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-[5fr_7fr] lg:gap-16">
            <div>
              <h2
                id="specs-heading"
                className="text-2xl font-bold text-[#0F2744] sm:text-3xl"
              >
                Specifications & Process Fit
              </h2>
              <p className="mt-4 text-sm text-gray-500 leading-relaxed">
                Standard CO₂ laser cutting limits. Every drawing is reviewed
                against sheet grade, thickness and tolerance before quotation.
              </p>

              <dl className="mt-8 divide-y divide-gray-200 border-t border-gray-200">
                {specs.map((spec) => (
                  <div key={spec.label} className="flex justify-between gap-4 py-3">
                    <dt className="text-sm text-gray-500">{spec.label}</dt>
                    <dd className="text-sm font-semibold text-[#0F2744] text-right">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
                Laser cutting vs CNC machining
              </h3>
              <div className="mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="grid grid-cols-[150px_1fr_1fr] bg-[#0F2744] px-5 py-3 text-xs font-semibold text-white">
                  <span />
                  <span>Laser cutting</span>
                  <span>CNC machining</span>
                </div>
                {PROCESS_LIMITS.map((row, i) => (
                  <div
                    key={row.label}
                    className={`grid grid-cols-[150px_1fr_1fr] px-5 py-3.5 text-sm ${
                      i % 2 === 0 ? "bg-white" : "bg-gray-50/60"
                    }`}
                  >
                    <span className="font-medium text-[#0F2744]">{row.label}</span>
                    <span className="text-gray-500">{row.laser}</span>
                    <span className="text-gray-500">{row.cnc}</span>
                  </div>
                ))}
              </div>

              <p className="mt-5 text-sm text-gray-500 leading-relaxed">
                Choose laser cutting for flat profiles, fine detail and
                zero-tooling prototypes. Switch to{" "}
                <Link
                  href="/en/services/cnc-machining"
                  className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
                >
                  CNC machining
                </Link>{" "}
                for thickness above 25 mm, 3D contours, pockets or threaded
                holes. Visible edges can be upgraded with{" "}
                <Link
                  href="/en/services/diamond-polishing"
                  className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
                >
                  diamond edge polishing
                </Link>
                , and graphics with{" "}
                <Link
                  href="/en/services/uv-printing"
                  className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
                >
                  UV printing
                </Link>
                .
              </p>
              <p className="mt-3 text-sm text-gray-500 leading-relaxed">
                Cast acrylic gives the cleanest flame-polished edge; extruded
                acrylic is more economical in volume. See our{" "}
                <Link
                  href="/en/materials"
                  className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
                >
                  materials guide
                </Link>{" "}
                and{" "}
                <Link
                  href="/en/blog/a-complete-guide-to-acrylic-cutting-methods"
                  className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
                >
                  cutting methods comparison
                </Link>
                .
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* ========== 3. DRAWING REQUIREMENTS & FAQ ========== */}
      <section className="bg-white" aria-labelledby="files-heading">
        <Container className="py-14 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <h2
                id="files-heading"
                className="text-2xl font-bold text-[#0F2744] sm:text-3xl"
              >
                Drawing Requirements
              </h2>
              <ol className="mt-7 space-y-5">
                {[
                  {
                    title: "Submit vector files",
                    desc: "AI, DXF, DWG, EPS, PDF or SVG. Convert text to outlines and keep cut and engrave layers separate.",
                  },
                  {
                    title: "Size holes to sheet thickness",
                    desc: "Hole diameter should be at least equal to material thickness for a clean cut.",
                  },
                  {
                    title: "Leave edge clearance",
                    desc: "Space cut features apart to reduce heat distortion and protect thin webs.",
                  },
                  {
                    title: "State grade, thickness and tolerance",
                    desc: "Tell us the application and critical dimensions so we can specify the right acrylic before cutting.",
                  },
                ].map((item, i) => (
                  <li key={item.title} className="flex gap-4">
                    <span className="flex-shrink-0 w-7 h-7 rounded-full bg-[#0F2744] text-white flex items-center justify-center text-xs font-bold">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-[#0F2744]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm text-gray-500 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-7 flex flex-wrap gap-2">
                {["AI", "DXF", "DWG", "EPS", "PDF", "SVG"].map((fmt) => (
                  <span
                    key={fmt}
                    className="rounded-md border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-[#0F2744]"
                  >
                    {fmt}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-sm text-gray-500 leading-relaxed">
                No production files yet? Send a sketch, photo or sample and our
                engineering team will prepare the drawing with you.
              </p>
            </div>

            <div>
              <h2
                id="laser-faq-heading"
                className="text-2xl font-bold text-[#0F2744] sm:text-3xl"
              >
                Frequently Asked Questions
              </h2>
              <div className="mt-7 divide-y divide-gray-200 border-y border-gray-200">
                {faqs.map((faq, i) => (
                  <details key={i} className="group [&_summary::-webkit-details-marker]:hidden">
                    <summary className="cursor-pointer py-4 text-sm font-semibold text-[#0F2744] list-none flex items-start justify-between gap-3">
                      <span>{faq.q}</span>
                      <span className="shrink-0 text-gray-400 group-open:hidden text-lg leading-none">+</span>
                      <span className="shrink-0 text-gray-400 hidden group-open:block text-lg leading-none">−</span>
                    </summary>
                    <p className="pb-4 text-sm text-gray-500 leading-relaxed">
                      {faq.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ========== 4. QUOTE + SAMPLE PARTS ========== */}
      <section className="bg-gray-50" aria-labelledby="laser-cta-heading">
        <Container className="py-14 lg:py-20">
          <div className="rounded-2xl bg-gradient-to-br from-[#0F2744] to-[#1a3a5c] p-8 md:p-10 text-white flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="laser-cta-heading" className="text-2xl font-bold sm:text-3xl">
                Ready to cut your drawing?
              </h2>
              <p className="mt-3 max-w-xl text-sm text-blue-200 leading-relaxed">
                Send your DXF, DWG or PDF. Our engineers review material,
                thickness and tolerance before quoting.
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

          <div className="mt-12">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Parts cut from flat sheet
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
          </div>
        </Container>
      </section>
    </>
  );
}
