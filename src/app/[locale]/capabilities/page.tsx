import EditableBody from "@/components/shared/EditableBody";
import type { Metadata } from "next";
import { withPageSeo, getPageSeoOverride, pickSeoH1, pickSeoIntro } from "@/lib/page-seo-overrides";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { ArrowRight } from "lucide-react";
import SchemaOrg from "@/components/shared/SchemaOrg";
import {
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
  generateItemListSchema,
} from "@/lib/schema";
import { SITE_URL } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/capabilities", {
  title: "Acrylic Processing Capabilities",
  description: "Acrylic processing capabilities we coordinate — laser cutting, CNC machining, diamond polishing, UV printing, bonding and assembly, with QC at every stage.",
});
}

// One list, used for the visible links and for the ItemList schema, so the
// structured data can never point at a process the page does not mention.
const capabilityPages = [
  { href: "/en/services/laser-cutting", anchor: "laser cutting for acrylic parts", note: "CO2 laser, 1–25 mm, ±0.1 mm, flame-polished edge" },
  { href: "/en/services/cnc-machining", anchor: "CNC machining for acrylic parts", note: "Routing and milling to 50 mm, 3D contours and V-grooves" },
  { href: "/en/services/diamond-polishing", anchor: "diamond edge polishing", note: "Optical-grade edges, progressively finer abrasives" },
  { href: "/en/services/uv-printing", anchor: "UV printing on acrylic", note: "CMYK plus white, 1440 dpi, no lamination needed" },
  { href: "/en/services/bonding-assembly", anchor: "acrylic bonding and assembly", note: "Solvent bonding, hardware fitting, kitting, retail packaging" },
  { href: "/en/services/oem-project-support", anchor: "quality control for acrylic parts", note: "Four inspection gates from sheet to carton" },
];

export default async function CapabilitiesPage() {
  const seo = await getPageSeoOverride("/en/capabilities");
  return (
    <Container className="py-12">
      <SchemaOrg
        data={[
          generateCollectionPageSchema({
            name: "Acrylic Processing Capabilities",
            description:
              "Acrylic processing capabilities we coordinate — laser cutting, CNC machining, diamond polishing, UV printing, bonding and assembly, with quality control at every stage.",
            url: `${SITE_URL}/en/capabilities`,
          }),
          generateItemListSchema(
            capabilityPages.map((c) => ({
              name: c.anchor,
              url: `${SITE_URL}${c.href}`,
            }))
          ),
          generateBreadcrumbSchema([
            { name: "Home", url: SITE_URL },
            { name: "Capabilities", url: `${SITE_URL}/en/capabilities` },
          ]),
        ]}
      />
      <Breadcrumb items={[{ label: "Home", href: "/en" },{ label: "Capabilities" }]} />
      <div className="mt-6">
        <h1 className="text-3xl font-bold text-[#0F2744] sm:text-4xl">{pickSeoH1("/en/capabilities", "Acrylic Processing Capabilities", seo)}</h1>
        <p className="mt-4 max-w-2xl text-gray-500 leading-relaxed">
          {pickSeoIntro("/en/capabilities", "From engineering support to quality-controlled production — the acrylic processing capabilities we coordinate for you, with laser cutting, CNC machining, diamond polishing, UV printing, bonding and assembly covered in one place.", seo)}
        </p>
      </div>
      <div className="mt-10 flex flex-wrap items-center gap-2 text-sm text-gray-500">
        {["Laser Cutting", "CNC Machining", "Diamond Polishing", "UV Printing", "Assembly & Packaging", "Quality Control"].map((item, i) => (
          <span key={item} className="flex items-center gap-2">
            <span className="text-gray-400">{item}</span>
            {i < 5 && <span className="text-gray-300">/</span>}
          </span>
        ))}
      </div>

      <EditableBody path={`/en/capabilities`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <section aria-labelledby="capability-processes" className="mt-12">
        <h2 id="capability-processes" className="text-2xl font-bold tracking-tight text-[#0F2744] sm:text-3xl">
          What each process covers
        </h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-gray-500">
          Each of these is carried out by a specialist workshop we assign to the job, and we
          manage the hand-offs between them, so a change to your drawing is handled by one
          team rather than passed between suppliers. Each page states the tolerance the
          process holds and where it stops being the right choice.
        </p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {capabilityPages.map((item) => (
            <li key={item.href} className="rounded-xl border border-border bg-white p-5">
              <Link href={item.href} className="font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700">
                {item.anchor}
              </Link>
              <p className="mt-1.5 text-sm leading-relaxed text-gray-500">{item.note}</p>
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-gray-500">
          Material selection, tolerances and order terms are set out in full under our{" "}
          <Link href="/en/manufacturing" className="font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700">
            manufacturing capabilities
          </Link>{" "}
          and in the{" "}
          <Link href="/en/materials" className="font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700">
            acrylic material compatibility
          </Link>{" "}
          reference.
        </p>
      </section>
      </EditableBody>
      <div className="mt-16 rounded-2xl bg-[#0F2744] p-8 text-center text-white">
        <h2 className="text-2xl font-bold">Need a Custom Solution?</h2>
        <p className="mt-2 text-blue-200 max-w-xl mx-auto">
          Our engineering team will review your requirements and recommend the best manufacturing approach.
        </p>
        <Link href="/en/contact" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-[#0F2744] hover:bg-blue-50 transition-colors">
          Request a Quote <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </Container>
  );
}
