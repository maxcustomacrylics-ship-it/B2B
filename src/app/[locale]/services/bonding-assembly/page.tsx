import type { Metadata } from "next";
import { withPageSeo } from "@/lib/page-seo-overrides";
import Link from "next/link";
import CapabilityPage, {
  type CapabilityPageConfig,
} from "@/components/services/CapabilityPage";

export const dynamic = "force-dynamic";

const CONFIG: CapabilityPageConfig = {
  slug: "bonding-assembly",
  title: "Acrylic Bonding & Assembly Capabilities",
  description:
    "Acrylic bonding and assembly capabilities — seamless solvent welds up to 80% of base strength, UV-cure and structural bonding, hardware fitting and kitting.",
  breadcrumbLabel: "Acrylic Bonding & Assembly",
  hero: "Solvent bonding welds acrylic at the molecular level for crystal-clear joints — followed by hardware fitting, kitting and retail-ready packaging.",
  highlights: [
    { k: "Joint strength", v: "Up to 80% of base" },
    { k: "Joint types", v: "Solvent, UV-cure, structural" },
    { k: "Hardware", v: "Inserts, hinges, locks, standoffs" },
    { k: "Assembly scale", v: "Single unit to thousands" },
  ],
  process: {
    heading: "Process & Precision",
    intro:
      "A solvent temporarily dissolves the acrylic surface at the joint interface; as it evaporates, the parts re-solidify as one piece with a transparent, bubble-free bond line.",
    list: [
      "Crystal-clear joints with no visible glue line",
      "Molecular-level welds reaching up to 80% of base material strength",
      "Hardware integration — threaded inserts, hinges, locks and standoffs",
      "Kitting, retail packaging and export-ready crating",
    ],
    note: (
      <>
        Solvent welding is for acrylic-to-acrylic joints; bonding acrylic to
        metal, wood or other substrates uses structural adhesives. See how
        inspected hand-offs are managed on our{" "}
        <Link
          href="/en/services/oem-project-support"
          className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
        >
          quality control and OEM support
        </Link>{" "}
        page.
      </>
    ),
  },
  material: {
    heading: "Material Capability",
    intro:
      "Cast acrylic produces the clearest, strongest solvent bonds; other plastics and multi-material assemblies use matched adhesive systems.",
    rows: [
      { title: "Cast Acrylic", note: "Produces the clearest, strongest solvent bonds" },
      { title: "Extruded Acrylic", note: "Good bondability for non-premium applications" },
      { title: "PETG", note: "Bonds well with specialized adhesives" },
      { title: "Polycarbonate", note: "Requires specific solvent formulations" },
      { title: "Metal, wood and other substrates", note: "Adhesive bonding available" },
    ],
  },
  combination: {
    heading: "Combined Processes",
    intro:
      "Bonding and assembly bring cut, machined and printed components together into finished, inspection-ready products.",
    rows: [
      { title: "Laser cutting", note: "Flat sheet parts with clean edges ready for solvent welding." },
      { title: "CNC machining", note: "Slots, tabs and mounting features for accurate alignment." },
      { title: "Diamond edge polishing", note: "Polished external edges completed before assembly." },
      { title: "UV printing", note: "Branding applied to panels before or after assembly." },
      { title: "Multi-stage inspection", note: "Joint quality, hardware fit and final visual check before packing." },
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
          href="/en/materials"
          className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
        >
          acrylic materials guide
        </Link>
        .
      </>
    ),
  },
  sampleSlugs: [
    "acrylic-display-box",
    "acrylic-bakery-display-case",
    "dustproof-acrylic-display-case",
    "acrylic-storage-box",
    "acrylic-partition-wall",
    "acrylic-light-box",
  ],
  cta: {
    heading: "Build complete acrylic units",
    intro:
      "Send your assembly drawing and hardware list. We confirm joint method, packaging and inspection points before production.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/services/bonding-assembly", {
  title: CONFIG.title,
  description: CONFIG.description,
});
}

export default function BondingAssemblyPage() {
  return <CapabilityPage config={CONFIG} />;
}
