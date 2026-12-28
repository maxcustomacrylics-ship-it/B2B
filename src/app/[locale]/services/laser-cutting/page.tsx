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
  generateServiceSchema,
} from "@/lib/schema";
import { SITE_URL } from "@/lib/utils";
import { ArrowRight, Upload } from "lucide-react";

export const dynamic = "force-dynamic";

const SERVICE_INFO = {
  slug: "laser-cutting",
  name: "Acrylic Laser Cutting Capabilities",
  description:
    "CO₂ acrylic laser cutting capabilities — 1–25 mm sheet, 2,500 × 1,300 mm bed, ±0.1 mm tolerance, flame-polished edges. Cast, extruded, PETG and polycarbonate.",
  breadcrumbLabel: "Acrylic Laser Cutting",
};

export const metadata: Metadata = {
  title: SERVICE_INFO.name,
  description: SERVICE_INFO.description,
};

const SAMPLE_SLUGS = [
  "acrylic-wayfinding-signs",
  "logo-sign",
  "acrylic-retail-display-stand",
  "acrylic-display-rack-for-electronic-products",
  "sneeze-guard",
  "acrylic-large-machine-protective-cover",
];

const DOWNSTREAM_CAPABILITIES = [
  {
    href: "/en/services/diamond-polishing",
    name: "Diamond edge polishing",
    note: "Optical-grade clarity on visible edges when an as-cut flame polish is not enough.",
  },
  {
    href: "/en/services/uv-printing",
    name: "UV printing",
    note: "Full-colour graphics and branding applied to cut acrylic parts.",
  },
  {
    href: "/en/services/bonding-assembly",
    name: "Bonding and assembly",
    note: "Solvent bonding, hardware fitting and kitting into finished units.",
  },
  {
    href: "/en/services/oem-project-support",
    name: "Multi-stage inspection",
    note: "Incoming material checks, in-process dimensions and documented final QC reports.",
  },
];

export default async function LaserCuttingPage() {
  const products = await getProducts();
  const service = getServicePage(SERVICE_INFO.slug);
  const specs = service?.specs ?? [];
  const materials = (service?.materials ?? []).map((m) => {
    const [name, note] = m.split(" — ");
    return { name, note: note ?? "" };
  });
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const sampleParts = SAMPLE_SLUGS.map((slug) => bySlug.get(slug)).filter(
    (p): p is (typeof products)[number] => Boolean(p)
  );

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
        ]}
      />

      {/* ========== 1. HERO + CAPACITY FIGURES ========== */}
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
              Non-contact CO₂ laser cutting for custom acrylic parts — a focused
              beam cuts and flame-polishes the edge in one pass, with no tooling
              and no material stress.
            </p>
          </div>

          <dl className="mt-12 grid grid-cols-2 border-t border-gray-200 sm:grid-cols-4">
            {[
              { k: "Thickness range", v: "1–25 mm" },
              { k: "Cut tolerance", v: "±0.1 mm" },
              { k: "Max sheet size", v: "2,500 × 1,300 mm" },
              { k: "Min. internal radius", v: "0.5 mm" },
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

      {/* ========== 2. PROCESS & PRECISION ========== */}
      <section className="bg-gray-50" aria-labelledby="process-heading">
        <Container className="py-14 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-[6fr_6fr] lg:gap-16">
            <div>
              <h2
                id="process-heading"
                className="text-2xl font-bold text-[#0F2744] sm:text-3xl"
              >
                Process & Precision
              </h2>
              <p className="mt-4 text-sm text-gray-500 leading-relaxed">
                A high-power CO₂ beam vaporises acrylic along a programmed path.
                Because the beam never touches the sheet, edges stay
                stress-free and come out glossy, ready for most applications
                without secondary finishing.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-gray-500">
                {[
                  "Intricate 2D profiles, fine details, slots and engraving",
                  "Sharp internal corners down to 0.5 mm radius",
                  "Zero tooling cost — one prototype or a repeat production batch",
                  "Consistent dimensions across the sheet without micro-cracking",
                ].map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <span className="text-[#0F2744] font-semibold" aria-hidden="true">—</span>
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm text-gray-500 leading-relaxed">
                Limits of this process: above 25 mm, or for 3D contours, pockets
                and threaded holes, parts move to our{" "}
                <Link
                  href="/en/services/cnc-machining"
                  className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
                >
                  CNC machining capability
                </Link>
                .
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
                Production envelope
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

      {/* ========== 3. MATERIAL & COMBINATION CAPABILITY ========== */}
      <section className="bg-white" aria-labelledby="materials-heading">
        <Container className="py-14 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <h2
                id="materials-heading"
                className="text-2xl font-bold text-[#0F2744] sm:text-3xl"
              >
                Material Capability
              </h2>
              <p className="mt-4 text-sm text-gray-500 leading-relaxed">
                Cast acrylic delivers the cleanest flame-polished edge; extruded
                acrylic is more economical for volume runs. We also cut engineering
                plastics where the application calls for them.
              </p>
              <dl className="mt-7 divide-y divide-gray-200 border-t border-gray-200">
                {materials.map((m) => (
                  <div key={m.name} className="py-3">
                    <dt className="text-sm font-semibold text-[#0F2744]">{m.name}</dt>
                    <dd className="mt-0.5 text-sm text-gray-500">{m.note}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 text-sm text-gray-500">
                Full grade selection is covered in our{" "}
                <Link
                  href="/en/materials"
                  className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
                >
                  acrylic materials guide
                </Link>
                .
              </p>
            </div>

            <div>
              <h2
                id="combination-heading"
                className="text-2xl font-bold text-[#0F2744] sm:text-3xl"
              >
                Combined Processes
              </h2>
              <p className="mt-4 text-sm text-gray-500 leading-relaxed">
                Laser cutting is one stage in a coordinated production chain —
                we manage the hand-offs so a single drawing carries through to
                the finished, inspected part.
              </p>
              <ul className="mt-7 divide-y divide-gray-200 border-t border-gray-200">
                {DOWNSTREAM_CAPABILITIES.map((item) => (
                  <li key={item.href} className="py-4">
                    <Link
                      href={item.href}
                      className="text-sm font-semibold text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 text-sm text-gray-500 leading-relaxed">
                      {item.note}
                    </p>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-sm text-gray-500">
                See all{" "}
                <Link
                  href="/en/capabilities"
                  className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
                >
                  fabrication capabilities
                </Link>{" "}
                and our{" "}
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

      {/* ========== 4. APPLICATION PROOF + QUOTE ========== */}
      <section className="bg-gray-50" aria-labelledby="laser-cta-heading">
        <Container className="py-14 lg:py-20">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Parts produced with laser cutting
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
              <h2 id="laser-cta-heading" className="text-2xl font-bold sm:text-3xl">
                Put these capabilities to work
              </h2>
              <p className="mt-3 max-w-xl text-sm text-blue-200 leading-relaxed">
                Send your drawing for engineering review — we confirm grade,
                thickness and achievable tolerance before production.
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
