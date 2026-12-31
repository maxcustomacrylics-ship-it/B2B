import type { Metadata } from "next";
import { withPageSeo } from "@/lib/page-seo-overrides";
import Link from "next/link";
import CapabilityPage, {
  type CapabilityPageConfig,
} from "@/components/services/CapabilityPage";

export const dynamic = "force-dynamic";

const CONFIG: CapabilityPageConfig = {
  slug: "cnc-machining",
  title: "Acrylic CNC Machining Capabilities",
  description:
    "Acrylic CNC machining capabilities — multi-axis routing up to 50 mm, ±0.2 mm machined tolerance, M2–M12 threading and 2,000 × 3,000 mm bed for B2B parts.",
  breadcrumbLabel: "CNC Machining for Acrylic",
  hero: "Multi-axis CNC routing and milling for 3D acrylic features — bevelled edges, pockets, channels and threaded holes in sheet and block up to 50 mm.",
  highlights: [
    { k: "Thickness range", v: "3–50 mm" },
    { k: "Machined tolerance", v: "±0.2 mm" },
    { k: "Max bed size", v: "2,000 × 3,000 mm" },
    { k: "Thread range", v: "M2 – M12" },
  ],
  process: {
    heading: "Process & Precision",
    intro:
      "Rotating cutting tools guided by computer programs remove material from acrylic sheet and block. Unlike laser cutting, which is limited to 2D profiles, CNC machining produces 3D features and mechanical assembly details.",
    list: [
      "Angled edges, pockets, channels and contoured 3D surfaces",
      "Drilled and tapped holes for screws, standoffs and hardware",
      "Repeatable CNC programs for identical parts across production runs",
      "Thick material capability up to 50 mm",
    ],
    note: (
      <>
        For flat 2D profiles with a flame-polished edge,{" "}
        <Link
          href="/en/services/laser-cutting"
          className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
        >
          acrylic laser cutting
        </Link>{" "}
        is the faster route. Many parts combine both processes. Where a drawing calls
        for threaded, bevelled or pocketed mechanical features, CNC is the route we
        use to manufacture{" "}
        <Link
          href="/en/products/custom-acrylic-parts"
          className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
        >
          custom acrylic parts
        </Link>{" "}
        to tolerance.
      </>
    ),
  },
  material: {
    heading: "Material Capability",
    intro:
      "Cast acrylic is specified for optical applications and premium finishes; extruded acrylic gives consistent thickness for volume production. Engineering plastics are machined where the part calls for them.",
    rows: [
      { title: "Cast Acrylic", note: "Best for optical applications and premium finishes" },
      { title: "Extruded Acrylic", note: "Economical, consistent thickness for volume production" },
      { title: "PETG", note: "Impact-resistant, suitable for retail and industrial fixtures" },
      { title: "Polycarbonate", note: "Extreme durability for safety and structural applications" },
      { title: "PVC", note: "Rigid and cost-effective for non-display parts" },
      { title: "ABS", note: "Machinable engineering plastic for functional components" },
    ],
  },
  combination: {
    heading: "Combined Processes",
    intro:
      "CNC machining sits in a coordinated production chain — we manage the hand-offs so one drawing carries through to the finished, inspected part.",
    rows: [
      { title: "Laser cutting", note: "Flat 2D profiles with flame-polished edges before 3D features are machined." },
      { title: "Diamond edge polishing", note: "Optical-grade transparency on visible machined edges." },
      { title: "UV printing", note: "Full-colour graphics applied to the finished machined part." },
      { title: "Bonding and assembly", note: "Solvent bonding and hardware fitting into complete units." },
      { title: "Multi-stage inspection", note: "Incoming checks, machined-feature dimensions and documented final QC reports." },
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
          href="/en/blog/a-complete-guide-to-acrylic-cutting-methods"
          className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
        >
          cutting methods comparison
        </Link>
        .
      </>
    ),
  },
  sampleSlugs: [
    "acrylic-large-machine-protective-cover",
    "acrylic-partition-wall",
    "acrylic-display-rack-for-electronic-products",
    "acrylic-retail-display-stand",
    "sneeze-guard",
    "acrylic-wayfinding-signs",
  ],
  cta: {
    heading: "Machine your next part",
    intro:
      "Send your 3D drawing or step file. We confirm grade, achievable tolerance and threading before production.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/services/cnc-machining", {
  title: CONFIG.title,
  description: CONFIG.description,
});
}

export default function CncMachiningPage() {
  return <CapabilityPage config={CONFIG} />;
}
