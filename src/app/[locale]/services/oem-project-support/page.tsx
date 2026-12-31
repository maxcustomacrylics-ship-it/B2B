import type { Metadata } from "next";
import { withPageSeo } from "@/lib/page-seo-overrides";
import Link from "next/link";
import CapabilityPage, {
  type CapabilityPageConfig,
} from "@/components/services/CapabilityPage";

export const dynamic = "force-dynamic";

const CONFIG: CapabilityPageConfig = {
  slug: "oem-project-support",
  title: "Acrylic Quality Control & OEM Fabrication Capabilities",
  description:
    "Acrylic quality control and OEM fabrication capabilities — incoming checks, in-process dimensions, documented photo QC reports and multi-process coordination.",
  breadcrumbLabel: "Acrylic Quality Control",
  hero: "Documented multi-stage inspection from incoming sheet to pre-shipment — coordinated across specialist workshops under one engineering review.",
  highlights: [
    { k: "Inspection stages", v: "Incoming, in-process, final" },
    { k: "QC documentation", v: "Measurements + photo reports" },
    { k: "Project types", v: "OEM, ongoing supply, one-off" },
    { k: "Volume", v: "Prototype to mass production" },
  ],
  process: {
    heading: "Inspection & Coordination",
    intro:
      "We coordinate production across specialist workshops rather than running our own factory, so inspection is managed at every stage and every hand-off between processes.",
    list: [
      "Incoming material check before cutting or machining begins",
      "In-process dimensional verification at key production stages",
      "Final dimensional and visual inspection with documented photo reports",
      "Quality issues logged and corrected before shipment",
    ],
    note: (
      <>
        How tolerances and process hand-offs are managed is set out on our{" "}
        <Link
          href="/en/manufacturing"
          className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
        >
          manufacturing and quality control
        </Link>{" "}
        page.
      </>
    ),
  },
  material: {
    heading: "Project Scope",
    intro:
      "From a single prototype to repeat OEM supply, one engineering review covers the material, tolerance and inspection plan for the whole project.",
    rows: [
      { title: "New product development", note: "Design review, prototyping and sampling before production." },
      { title: "Ongoing supply programmes", note: "Held specifications and inspection plans for repeat batches." },
      { title: "Export and distribution orders", note: "Pre-shipment inspection with photo documentation." },
      { title: "Materials covered", note: "Cast and extruded acrylic, PETG, polycarbonate, PVC, ABS and custom finishes." },
    ],
  },
  combination: {
    heading: "Coordinated Capabilities",
    intro:
      "Every process in the production chain is coordinated under the same inspection plan, so a multi-stage part is checked as one product.",
    rows: [
      { title: "Laser cutting", note: "Flat profiles with flame-polished edges." },
      { title: "CNC machining", note: "3D features, bevels and threaded holes." },
      { title: "Diamond edge polishing", note: "Optical-grade edge finish for premium parts." },
      { title: "UV printing", note: "CMYK plus white graphics and branding." },
      { title: "Bonding and assembly", note: "Solvent welding, hardware fitting and packaging." },
    ],
    note: (
      <>
        See all{" "}
        <Link
          href="/en/capabilities"
          className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
        >
          fabrication capabilities
        </Link>{" "}
        and our{" "}
        <Link
          href="/en/blog/acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends"
          className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
        >
          hot bending temperature control guide
        </Link>
        .
      </>
    ),
  },
  sampleSlugs: [
    "acrylic-partition-wall",
    "acrylic-retail-display-stand",
    "acrylic-display-rack-for-electronic-products",
    "acrylic-large-machine-protective-cover",
    "sneeze-guard",
    "acrylic-wayfinding-signs",
  ],
  cta: {
    heading: "Start a managed project",
    intro:
      "Send your specification and acceptance criteria. We confirm the inspection plan and production route before quoting.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/services/oem-project-support", {
  title: CONFIG.title,
  description: CONFIG.description,
});
}

export default function QualityControlPage() {
  return <CapabilityPage config={CONFIG} />;
}
