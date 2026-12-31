import EditableBody from "@/components/shared/EditableBody";
import type { Metadata } from "next";
import { withPageSeo } from "@/lib/page-seo-overrides";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import SectionHeading from "@/components/ui/SectionHeading";
import InquiryForm from "@/components/products/InquiryForm";
import SchemaOrg from "@/components/shared/SchemaOrg";
import { generateBreadcrumbSchema, generateServiceSchema } from "@/lib/schema";
import { SITE_URL } from "@/lib/utils";
import { services } from "@/data/services";
import { SERVICE_PAGE_ROUTES } from "@/data/service-pages";
import { SUPPLY_POLICY } from "@/lib/supply-policy";
import { ArrowRight, ExternalLink } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/manufacturing", {
  title: "Custom Acrylic Production & Quality Control",
  description:
    "Custom acrylic production and quality control — managed production with specialist partners, drawing tolerances, incoming checks and final QC reports.",
  openGraph: {
    title: "Custom Acrylic Production & Quality Control | Max Custom Acrylics",
    description:
      "Custom acrylic production and quality control — managed production with specialist partners, drawing tolerances, incoming checks and final QC reports.",
    url: `${SITE_URL}/en/manufacturing`,
  },
});
}

/**
 * Only six of the slugs in `src/data/services.ts` have a routable page.
 * The remaining ones (flame-polishing, silk-screen-printing, hot-bending,
 * bonding, assembly, packaging) are 301 targets in `legacy-redirects.mjs`,
 * and SEO-RULES §3.1 forbids linking to a URL that redirects — so they are
 * rendered as plain text instead of links.
 *
 * The list itself comes from `src/data/service-pages.ts`, which is the single
 * source of truth for "which service pages actually exist".
 */
const ROUTABLE_SERVICE_SLUGS = new Set<string>(SERVICE_PAGE_ROUTES);

/** External standards references. Every URL here was verified HTTP 200. */
const STANDARDS = [
  {
    label: "ASTM D788-14 — Standard Practice for PMMA (acrylic) Plastics",
    href: "https://www.astm.org/d0788-14.html",
  },
  {
    label: "ASTM D638-22 — Tensile Properties of Plastics",
    href: "https://www.astm.org/d0638-22.html",
  },
  {
    label: "ASTM D883-24 — Plastics Terminology",
    href: "https://www.astm.org/d0883-24.html",
  },
  {
    label: "ISO 9001:2015 — Quality management systems",
    href: "https://www.iso.org/standard/62085.html",
  },
];

const TOLERANCE_TABLE = [
  {
    process: "CO2 laser cutting",
    page: "/en/services/laser-cutting",
    anchor: "acrylic laser cutting",
    tolerance: "±0.1 mm",
    thickness: "1–25 mm",
    edge: "Flame-polished as standard",
    limit: "Not for threaded features or bores under 6 mm — those need routing",
  },
  {
    process: "CNC routing / milling",
    page: "/en/services/cnc-machining",
    anchor: "acrylic CNC machining",
    tolerance: "±0.2 mm on machined features",
    thickness: "Up to 50 mm",
    edge: "Diamond or flame polish",
    limit: "V-grooves and deep pockets need a second pass",
  },
  {
    process: "Diamond edge polishing",
    page: "/en/services/diamond-polishing",
    anchor: "diamond edge polishing",
    tolerance: "Optical-grade edge clarity",
    thickness: "All thicknesses",
    edge: "Optical-grade",
    limit: "Adds 2–4 days to lead time",
  },
  {
    process: "UV digital printing",
    page: "/en/services/uv-printing",
    anchor: "UV printing on acrylic",
    tolerance: "1440 dpi, up to 2.5 m × 1.3 m",
    thickness: "Any",
    edge: "No film or lamination required",
    limit: "White underbase needed for opaque colour on clear sheet",
  },
  {
    process: "Solvent bonding & assembly",
    page: "/en/services/bonding-assembly",
    anchor: "acrylic bonding and assembly",
    tolerance: "Joint dependent on gap and solvent dose",
    thickness: "All thicknesses",
    edge: "Crystal-clear, bubble-free",
    limit: "Long-term bond needs rigid clamping during cure",
  },
];

const MATERIAL_ROWS = [
  { grade: "Cast PMMA (cell-cast)", use: "Optical display, luxury retail, museum vitrines", note: "Higher optical clarity, better stress performance, higher cost" },
  { grade: "Extruded PMMA", use: "General fabrication, retail displays, signage", note: "Consistent thickness and lower cost; more prone to stress cracking" },
  { grade: "Frosted / tinted / mirrored", use: "Branding, privacy panels, decorative", note: "Available in cast and extruded" },
];

const QC_STAGES = [
  {
    title: "Incoming material check",
    body: "Every sheet is checked on arrival for batch consistency, surface defects and dimensional conformance against the grade specified in the drawing.",
  },
  {
    title: "In-process verification",
    body: "First-article approval on a sample from each batch. Cut dimensions, edge finish and fit are measured against the drawing before the batch is released.",
  },
  {
    title: "Final part inspection",
    body: "Every finished part is inspected for dimensional accuracy, edge quality, cosmetic defects and print or engraving registration.",
  },
  {
    title: "Pre-shipment review",
    body: "A final review confirms part count, packaging configuration, labelling and carton dimensions against the shipping plan.",
  },
];

export default function ManufacturingPage() {
  return (
    <>
      <SchemaOrg
        data={[
          generateServiceSchema({
            name: "Custom Acrylic Manufacturing",
            description:
              "Custom acrylic production managed end to end: laser cutting, CNC machining, diamond edge polishing, UV printing, solvent bonding and assembly, with in-process quality control and export packaging.",
            path: "/en/manufacturing",
          }),
          generateBreadcrumbSchema([
            { name: "Home", url: SITE_URL },
            { name: "Manufacturing", url: `${SITE_URL}/en/manufacturing` },
          ]),
        ]}
      />

      <Container className="py-12">
        <Breadcrumb items={[{ label: "Home", href: "/en" }, { label: "Manufacturing" }]} />
        <div className="mt-6 max-w-3xl">
          <SectionHeading
            as="h1"
            title="Custom Acrylic Production & Quality Control"
            subtitle="Production managed under our ISO 9001:2015 certified quality management system — so the tolerance on the drawing is the tolerance we inspect against."
          />
          <p className="mt-5 text-base leading-relaxed text-gray-600">
            Custom acrylic production and quality control start with the drawing and end with
            a documented inspection report. We are a production coordinator, not a factory:
            each job is assigned to the specialist workshop that suits it, and we manage the
            schedule, the hand-offs between processes and the inspection. Laser cutting, CNC
            machining, diamond edge polishing, UV printing, solvent bonding and assembly are
            all covered, so a revision to your drawing is handled by one team rather than by
            four suppliers you have to chase. Every job starts with a 24-hour quotation, and
            prototypes are available from a single piece.
          </p>
          <p className="mt-4 text-base leading-relaxed text-gray-600">
            This page sets out which processes we coordinate, the tolerances each one actually
            holds, the material grades we work with, and how quality is checked before
            anything ships. If you need the underlying specification for a
            material, the industry-standard references are listed at the foot of the page.
          </p>
        </div>

        {/* ── Core processes ── */}
        <EditableBody path={`/en/manufacturing`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <section aria-labelledby="processes-heading" className="mt-14">
          <h2 id="processes-heading" className="text-2xl font-bold tracking-tight text-[#0F2744] sm:text-3xl">
            Core processes we coordinate
          </h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-gray-600">
            Each of these is carried out by a workshop we have selected for that process.
            Splitting a part across several workshops means a second inspection, a second
            packing operation and a second freight leg — which is where most tolerance and
            finish problems originate, so we manage those hand-offs and inspect between them.
          </p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => {
              const routable = ROUTABLE_SERVICE_SLUGS.has(s.slug);
              const heading = (
                <>
                  <h3 className="font-semibold text-foreground">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{s.description}</p>
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {s.features.slice(0, 3).map((f) => (
                      <li key={f} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                        {f}
                      </li>
                    ))}
                  </ul>
                </>
              );
              return routable ? (
                <Link
                  key={s.slug}
                  href={`/en/services/${s.slug}`}
                  className="group rounded-xl border border-border bg-white p-6 shadow-sm transition-all hover:border-primary-200 hover:shadow-md"
                >
                  {heading}
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary-600">
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </Link>
              ) : (
                <div key={s.slug} className="rounded-xl border border-border bg-white p-6">
                  {heading}
                </div>
              );
            })}
          </div>
        </section>

        {/* ── Tolerance table ── */}
        <section aria-labelledby="tolerance-heading" className="mt-16">
          <h2 id="tolerance-heading" className="text-2xl font-bold tracking-tight text-[#0F2744] sm:text-3xl">
            What each process actually holds
          </h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-gray-600">
            Marketing pages usually quote one tolerance for everything. It does not work
            that way — a laser-cut edge and a CNC-machined pocket are held to different
            numbers, and both have a limit where you should change process. The table below
            is what we specify and inspect against, and what each process is not suitable for.
          </p>
          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                  <th scope="col" className="py-3 pr-4 font-semibold">Process</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Tolerance</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Thickness</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Edge</th>
                  <th scope="col" className="py-3 font-semibold">Where it stops working</th>
                </tr>
              </thead>
              <tbody>
                {TOLERANCE_TABLE.map((row) => (
                  <tr key={row.process} className="border-b border-gray-100 align-top">
                    <th scope="row" className="py-4 pr-4 font-medium text-[#0F2744]">
                      <Link href={row.page} className="underline decoration-gray-300 underline-offset-4 hover:decoration-primary-600">
                        {row.process}
                      </Link>
                    </th>
                    <td className="py-4 pr-4 text-gray-600">{row.tolerance}</td>
                    <td className="py-4 pr-4 text-gray-600">{row.thickness}</td>
                    <td className="py-4 pr-4 text-gray-600">{row.edge}</td>
                    <td className="py-4 text-gray-600">{row.limit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-gray-500">
            The full process-by-process explanation — how we choose between them, what each
            one is for and what it cannot do — is in our{" "}
            <Link href="/en/blog/a-complete-guide-to-acrylic-cutting-methods" className="font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700">
              guide to acrylic cutting methods
            </Link>{" "}
            and in the {""}
            <Link href="/en/services/cnc-machining" className="font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700">
              acrylic CNC machining
            </Link>{" "}
            process page. Material selection is covered separately in{" "}
            <Link href="/en/materials" className="font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700">
              acrylic material compatibility
            </Link>
            . For machined components, covers and jigs specified from a drawing rather
            than a catalogue item, see our{" "}
            <Link href="/en/products/custom-acrylic-parts" className="font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700">
              custom acrylic parts
            </Link>{" "}
            range.
          </p>
        </section>

        {/* ── Material grades ── */}
        <section aria-labelledby="material-heading" className="mt-16">
          <h2 id="material-heading" className="text-2xl font-bold tracking-tight text-[#0F2744] sm:text-3xl">
            Material grades we work with
          </h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-gray-600">
            All material is PMMA (acrylic), in cell-cast or extruded form. The grade is
            specified per drawing rather than per order, so a batch can never drift between
            an optical display and a general retail fixture.
          </p>
          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                  <th scope="col" className="py-3 pr-4 font-semibold">Grade</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Typical use</th>
                  <th scope="col" className="py-3 font-semibold">Trade-off</th>
                </tr>
              </thead>
              <tbody>
                {MATERIAL_ROWS.map((row) => (
                  <tr key={row.grade} className="border-b border-gray-100 align-top">
                    <th scope="row" className="py-4 pr-4 font-medium text-[#0F2744]">{row.grade}</th>
                    <td className="py-4 pr-4 text-gray-600">{row.use}</td>
                    <td className="py-4 text-gray-600">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-gray-500">
            Cast and extruded acrylic differ in more than price — the choice affects stress
            behaviour and edge quality. The comparison is in our{" "}
            <Link
              href="/en/blog/cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose"
              className="font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700"
            >
              cast vs extruded acrylic
            </Link>{" "}
            article, and thickness selection is covered in{" "}
            <Link
              href="/en/blog/how-to-choose-acrylic-thickness-for-your-project"
              className="font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700"
            >
              how to choose acrylic thickness for your project
            </Link>
            . If a job touches food or skin, tell us at quotation stage — not every grade
            is cleared for food contact.
          </p>
        </section>

        {/* ── Order terms ── */}
        <section aria-labelledby="terms-heading" className="mt-16">
          <h2 id="terms-heading" className="text-2xl font-bold tracking-tight text-[#0F2744] sm:text-3xl">
            Order quantities and lead times
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Minimum order", value: "From 1 piece", note: SUPPLY_POLICY.moq.full },
              { label: "Samples", value: SUPPLY_POLICY.leadTime.sampleDays, note: SUPPLY_POLICY.leadTime.full },
              { label: "Production", value: SUPPLY_POLICY.leadTime.productionDays, note: "Quantity dependent; starts from PO acceptance and artwork approval" },
              { label: "Quotation", value: SUPPLY_POLICY.quote.chip, note: SUPPLY_POLICY.quote.full },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-border bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">{item.label}</p>
                <p className="mt-2 text-lg font-bold text-[#0F2744]">{item.value}</p>
                <p className="mt-2 text-sm leading-relaxed text-gray-500">{item.note}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm leading-relaxed text-gray-500">
            Sample fees are credited toward the first bulk order. We ship to the United
            States, the United Kingdom, Canada, Australia and mainland Europe; a full{" "}
            <Link href="/en/products" className="font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700">
              fully custom acrylic products
            </Link>{" "}
            brief can be handled from a single drawing, and multi-store rollouts are covered
            in our{" "}
            <Link href="/en/projects/retail-chain-display-system" className="font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700">
              retail display system rollout
            </Link>{" "}
            case.
          </p>
        </section>

        {/* ── Quality control ── */}
        <section aria-labelledby="qc-heading" className="mt-16">
          <h2 id="qc-heading" className="text-2xl font-bold tracking-tight text-[#0F2744] sm:text-3xl">
            How quality is checked
          </h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-gray-600">
            Quality is built into the process rather than inspected only at the end. Four
            gates cover the route from sheet to carton, and each one is documented so it can
            be handed to a buyer or their own inspector. The same discipline is described
            in more detail under{" "}
            <Link href="/en/services/oem-project-support" className="font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700">
              quality control for acrylic parts
            </Link>
            .
          </p>
          <ol className="mt-8 grid gap-5 sm:grid-cols-2">
            {QC_STAGES.map((stage, i) => (
              <li key={stage.title} className="rounded-xl border border-border bg-white p-6">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-300">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-2 font-semibold text-[#0F2744]">{stage.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{stage.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-sm leading-relaxed text-gray-500">
            Our quality management system is certified to {SUPPLY_POLICY.certification.chip}.
            Material compliance documentation such as RoHS and REACH declarations is
            available on request for specific grades — tell us the grade and the destination
            market rather than asking for a generic certificate.
          </p>
        </section>

        {/* ── Standards references ── */}
        <section aria-labelledby="standards-heading" className="mt-16">
          <h2 id="standards-heading" className="text-2xl font-bold tracking-tight text-[#0F2744] sm:text-3xl">
            Standards and published references
          </h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-gray-600">
            These are the published specifications we work to and measure against. We
            link to the standard rather than restating it, so you can read the current
            version yourself.
          </p>
          <ul className="mt-6 space-y-3">
            {STANDARDS.map((s) => (
              <li key={s.href}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-start gap-1.5 text-sm font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700"
                >
                  {s.label}
                  <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </section>

        {/* ── CTA ── */}
        <div className="mt-16 rounded-xl bg-primary-600 p-8 text-center text-white">
          <h2 className="text-2xl font-bold">Request Manufacturing Support</h2>
          <p className="mt-2 text-primary-100">
            Send us a drawing or a photo of the part you need. We will recommend the process,
            the material grade and the tolerance you should be holding.
          </p>
          <div className="mx-auto mt-6 max-w-md">
            <InquiryForm />
          </div>
        </div>
        </EditableBody>
      </Container>
    </>
  );
}
