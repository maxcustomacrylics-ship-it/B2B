import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { getProducts } from "@/lib/data-store";
import { getServicePage } from "@/data/service-pages";
import ProcessProducts from "@/components/products/ProcessProducts";
import SchemaOrg from "@/components/shared/SchemaOrg";
import {
  generateBreadcrumbSchema,
  generateFAQSchema,
  generateServiceSchema,
} from "@/lib/schema";
import { SITE_URL } from "@/lib/utils";
import { ArrowRight, Upload, Check, Minus, FileText } from "lucide-react";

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

const COMPARISON = [
  {
    label: "Edge finish",
    laser: "Flame-polished straight from the machine",
    cnc: "Machined finish; secondary polishing may be needed",
    laserBest: true,
  },
  {
    label: "Geometry",
    laser: "Intricate 2D profiles, slots and fine detail",
    cnc: "3D contours, pockets, bevels and threaded holes",
  },
  {
    label: "Thickness",
    laser: "1–25 mm acrylic sheet",
    cnc: "Up to 50 mm sheet and block",
    cncBest: true,
  },
  {
    label: "Tooling & prototypes",
    laser: "Zero tooling cost — ideal for samples and short runs",
    cnc: "CAM setup per design; better for long runs on thick sheet",
    laserBest: true,
  },
  {
    label: "Typical B2B use",
    laser: "Displays, signage, retail fixtures, protective panels",
    cnc: "Structural parts, enclosures, machine guards, assemblies",
  },
];

export default async function LaserCuttingPage() {
  const products = await getProducts();
  const service = getServicePage(SERVICE_INFO.slug);
  const specs = service?.specs ?? [];
  const materials = service?.materials ?? [];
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

      {/* ========== HERO ========== */}
      <section className="relative bg-white" aria-labelledby="laser-cutting-hero-heading">
        <Container className="py-12 lg:py-16">
          <Breadcrumb
            items={[
              { label: "Home", href: "/en" },
              { label: "Services", href: "/en/services" },
              { label: SERVICE_INFO.breadcrumbLabel },
            ]}
          />
          <div className="mt-6 max-w-3xl">
            <h1
              id="laser-cutting-hero-heading"
              className="text-4xl font-bold tracking-tight text-[#0F2744] sm:text-5xl lg:text-[56px] lg:leading-tight"
            >
              {SERVICE_INFO.name}
            </h1>
            <p className="mt-4 text-base text-gray-500 leading-relaxed sm:text-lg">
              Precision CO₂ laser cutting for custom acrylic displays, signage,
              retail fixtures and industrial parts — cut from your drawings in
              1–25 mm sheet with ±0.1 mm tolerance.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href="/en/quote"
                className="inline-flex items-center gap-2 rounded-lg bg-[#0F2744] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1a3a5c] transition-colors shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Upload Your Drawing
              </Link>
              <span className="text-sm text-gray-400">
                1–25 mm sheet <span aria-hidden="true">·</span> ±0.1 mm tolerance{" "}
                <span aria-hidden="true">·</span> 2,500 × 1,300 mm max bed
              </span>
            </div>
          </div>
        </Container>
      </section>

      {/* ========== TECHNICAL SPECIFICATIONS ========== */}
      <section className="bg-gray-50" aria-labelledby="specs-heading">
        <Container className="py-14 lg:py-20">
          <div className="max-w-[720px]">
            <h2
              id="specs-heading"
              className="text-3xl font-bold text-[#0F2744] sm:text-4xl"
            >
              Technical Specifications
            </h2>
            <p className="mt-3 text-base text-gray-500 leading-relaxed">
              Standard production limits for CO₂ laser cutting. Send your
              drawing for a manufacturability review if your design sits near a
              threshold.
            </p>
          </div>

          <dl className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-gray-200 bg-gray-200 sm:grid-cols-2 lg:grid-cols-3">
            {specs.map((spec) => (
              <div key={spec.label} className="bg-white px-6 py-5">
                <dt className="text-xs font-medium uppercase tracking-wider text-gray-400">
                  {spec.label}
                </dt>
                <dd className="mt-1.5 text-base font-semibold text-[#0F2744]">
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-6 text-sm text-gray-500 leading-relaxed">
            Cast acrylic gives the cleanest flame-polished edge; extruded acrylic
            is more economical for volume runs. PETG, polycarbonate and PVC cut
            with different edge results. See our{" "}
            <Link
              href="/en/materials"
              className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
            >
              acrylic materials guide
            </Link>{" "}
            for grade selection.{" "}
            <span className="sr-only">
              Compatible materials: {materials.join("; ")}
            </span>
          </p>
        </Container>
      </section>

      {/* ========== WHEN TO CHOOSE ========== */}
      <section className="bg-white" aria-labelledby="when-to-choose-heading">
        <Container className="py-14 lg:py-20">
          <div className="max-w-[720px]">
            <h2
              id="when-to-choose-heading"
              className="text-3xl font-bold text-[#0F2744] sm:text-4xl"
            >
              When Should You Choose Laser Cutting?
            </h2>
            <p className="mt-3 text-base text-gray-500 leading-relaxed">
              Laser cutting is the fastest route for flat acrylic parts. Two
              limits decide when to switch process.
            </p>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            <div className="rounded-2xl border border-gray-200 bg-gray-50/60 p-6">
              <h3 className="text-base font-semibold text-[#0F2744]">
                Best for laser cutting
              </h3>
              <ul className="mt-4 space-y-3">
                {[
                  "Intricate 2D profiles, fine detail and small slots",
                  "Flame-polished edges with no secondary finishing",
                  "Zero-tooling prototypes and repeat sheet production",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-gray-500 leading-relaxed"
                  >
                    <Check
                      className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-6">
              <h3 className="text-base font-semibold text-[#0F2744]">
                Choose CNC machining instead
              </h3>
              <ul className="mt-4 space-y-3">
                {[
                  "Sheet thicker than 25 mm or deep machining",
                  "3D contours, pockets, bevels or threaded holes",
                  "Structural parts with tight mechanical fits",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-gray-500 leading-relaxed"
                  >
                    <Minus
                      className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="mt-6 text-sm text-gray-500 leading-relaxed">
            Need 3D features? Compare{" "}
            <Link
              href="/en/services/cnc-machining"
              className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
            >
              CNC machining for acrylic parts
            </Link>
            , or see all processes on our{" "}
            <Link
              href="/en/capabilities"
              className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
            >
              fabrication capabilities
            </Link>{" "}
            page.
          </p>
        </Container>
      </section>

      {/* ========== COMPARISON ========== */}
      <section className="bg-gray-50" aria-labelledby="comparison-heading">
        <Container className="py-14 lg:py-20">
          <div className="max-w-[720px]">
            <h2
              id="comparison-heading"
              className="text-3xl font-bold text-[#0F2744] sm:text-4xl"
            >
              Laser Cutting vs CNC Machining
            </h2>
            <p className="mt-3 text-base text-gray-500 leading-relaxed">
              The five decision points that separate the two processes.
            </p>
          </div>

          <div className="mt-10 overflow-x-auto">
            <div className="rounded-2xl border border-gray-200 overflow-hidden min-w-[640px]">
              <div className="grid grid-cols-[200px_1fr_1fr] bg-[#0F2744] text-white">
                <div className="px-6 py-4 text-sm font-semibold">Feature</div>
                <div className="px-6 py-4 text-sm font-semibold text-center border-l border-white/20">
                  Laser Cutting
                </div>
                <div className="px-6 py-4 text-sm font-semibold text-center border-l border-white/20">
                  CNC Machining
                </div>
              </div>
              {COMPARISON.map((row, i) => (
                <div
                  key={row.label}
                  className={`grid grid-cols-[200px_1fr_1fr] ${
                    i % 2 === 0 ? "bg-white" : "bg-gray-50/60"
                  }`}
                >
                  <div className="px-6 py-4 flex items-center border-t border-gray-100 text-sm font-medium text-[#0F2744]">
                    {row.label}
                  </div>
                  <div className="px-6 py-4 flex items-start gap-2 border-t border-l border-gray-100 text-sm text-gray-500 leading-relaxed">
                    {row.laserBest ? (
                      <Check
                        className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : row.cncBest ? (
                      <Minus
                        className="h-4 w-4 text-gray-300 flex-shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : null}
                    {row.laser}
                  </div>
                  <div className="px-6 py-4 flex items-start gap-2 border-t border-l border-gray-100 text-sm text-gray-500 leading-relaxed">
                    {row.cncBest ? (
                      <Check
                        className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : row.laserBest ? (
                      <Minus
                        className="h-4 w-4 text-gray-300 flex-shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : null}
                    {row.cnc}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-6 text-sm text-gray-500 leading-relaxed">
            Pair laser cutting with{" "}
            <Link
              href="/en/services/diamond-polishing"
              className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
            >
              diamond edge polishing
            </Link>{" "}
            for optical-grade clarity, or{" "}
            <Link
              href="/en/services/uv-printing"
              className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
            >
              UV printing on acrylic
            </Link>{" "}
            for branding. Our{" "}
            <Link
              href="/en/blog/a-complete-guide-to-acrylic-cutting-methods"
              className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
            >
              guide to acrylic cutting methods
            </Link>{" "}
            covers process selection in more detail.
          </p>
        </Container>
      </section>

      {/* ========== DESIGN & FILE PREPARATION ========== */}
      <section className="bg-white" aria-labelledby="files-heading">
        <Container className="py-14 lg:py-20">
          <div className="max-w-[720px]">
            <h2
              id="files-heading"
              className="text-3xl font-bold text-[#0F2744] sm:text-4xl"
            >
              Design & File Preparation
            </h2>
            <p className="mt-3 text-base text-gray-500 leading-relaxed">
              Four checks that keep your drawing out of the revision queue.
            </p>
          </div>

          <div className="mt-10 grid gap-10 lg:grid-cols-[3fr_2fr]">
            <ol className="space-y-5">
              {[
                {
                  title: "Send vector files",
                  desc: "AI, DXF, DWG, EPS, PDF or SVG. Convert text to outlines and keep cut and engrave layers separate.",
                },
                {
                  title: "Size holes to sheet thickness",
                  desc: "Keep hole diameter at least equal to material thickness for clean, repeatable cuts.",
                },
                {
                  title: "Leave edge clearance",
                  desc: "Space cut features apart to reduce heat distortion and protect thin webs.",
                },
                {
                  title: "State grade, thickness and tolerance",
                  desc: "Tell us the application and critical dimensions so we can recommend cast or extruded acrylic before cutting.",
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

            <div className="rounded-2xl border border-gray-200 bg-gray-50/60 p-6 h-fit">
              <div className="flex items-center gap-2">
                <FileText
                  className="h-5 w-5 text-[#0F2744]"
                  aria-hidden="true"
                />
                <h3 className="text-base font-semibold text-[#0F2744]">
                  Accepted formats
                </h3>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2">
                {["AI", "DXF", "DWG", "EPS", "PDF", "SVG"].map((fmt) => (
                  <div
                    key={fmt}
                    className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-center text-sm font-semibold text-[#0F2744]"
                  >
                    {fmt}
                  </div>
                ))}
              </div>
              <p className="mt-5 text-sm text-gray-500 leading-relaxed">
                No production files yet? Send a sketch, photo or sample and our
                engineering team will prepare the drawing with you.
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* ========== FAQ ========== */}
      <section className="py-14 lg:py-20 bg-gray-50" aria-labelledby="laser-faq-heading">
        <Container>
          <div className="max-w-[720px]">
            <h2
              id="laser-faq-heading"
              className="text-3xl font-bold text-[#0F2744] sm:text-4xl"
            >
              Frequently Asked Questions
            </h2>
          </div>
          <div className="mt-10 max-w-4xl grid gap-4 sm:grid-cols-2">
            {faqs.map((faq, i) => (
              <details
                key={i}
                className="group rounded-xl border border-gray-200 bg-white [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-[#0F2744] list-none flex items-start justify-between gap-3">
                  <span>{faq.q}</span>
                  <span className="shrink-0 text-gray-400 group-open:hidden text-lg leading-none mt-0.5">
                    +
                  </span>
                  <span className="shrink-0 text-gray-400 hidden group-open:block text-lg leading-none mt-0.5">
                    −
                  </span>
                </summary>
                <p className="px-5 pb-4 text-sm text-gray-500 leading-relaxed">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      <ProcessProducts
        heading="Acrylic parts cut from flat sheet"
        intro="Typical B2B pieces produced by CO₂ laser cutting — flat profiles with consistent, flame-polished edges."
        slugs={[
          "acrylic-wayfinding-signs",
          "logo-sign",
          "acrylic-retail-display-stand",
          "acrylic-display-rack-for-electronic-products",
          "sneeze-guard",
          "acrylic-large-machine-protective-cover",
        ]}
        products={products}
      />

      {/* ========== FINAL CTA ========== */}
      <section className="bg-white" aria-labelledby="laser-cta-heading">
        <Container className="py-14 lg:py-20">
          <div className="rounded-2xl bg-gradient-to-br from-[#0F2744] to-[#1a3a5c] p-8 md:p-12 text-white">
            <h2
              id="laser-cta-heading"
              className="text-2xl font-bold sm:text-3xl"
            >
              Ready to cut your drawing?
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-blue-200 leading-relaxed">
              Send your DXF, DWG or PDF. Our engineering team reviews material,
              thickness and tolerance before quoting, so the first cut is the
              right cut.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <Link
                href="/en/quote"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3.5 text-sm font-semibold text-[#0F2744] hover:bg-blue-50 transition-colors shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F2744]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Upload Your Drawing
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <span className="text-xs text-blue-200">
                Engineering review · 1–25 mm sheet · ±0.1 mm tolerance
              </span>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
