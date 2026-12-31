import type { Metadata } from "next";
import { withPageSeo } from "@/lib/page-seo-overrides";
import Link from "next/link";
import CapabilityPage, {
  type CapabilityPageConfig,
} from "@/components/services/CapabilityPage";

export const dynamic = "force-dynamic";

const CONFIG: CapabilityPageConfig = {
  slug: "laser-cutting",
  title: "Acrylic Laser Cutting Capabilities",
  description:
    "CO₂ acrylic laser cutting capabilities — 1–25 mm sheet, 2,500 × 1,300 mm bed, ±0.1 mm tolerance, flame-polished edges. Cast, extruded, PETG and polycarbonate.",
  breadcrumbLabel: "Acrylic Laser Cutting",
  hero: "Non-contact CO₂ laser cutting for custom acrylic parts — a focused beam cuts and flame-polishes the edge in one pass, with no tooling and no material stress.",
  highlights: [
    { k: "Thickness range", v: "1–25 mm" },
    { k: "Cut tolerance", v: "±0.1 mm" },
    { k: "Max sheet size", v: "2,500 × 1,300 mm" },
    { k: "Min. internal radius", v: "0.5 mm" },
  ],
  process: {
    heading: "Process & Precision",
    intro:
      "A high-power CO₂ beam vaporises acrylic along a programmed path. Because the beam never touches the sheet, edges stay stress-free and come out glossy, ready for most applications without secondary finishing.",
    list: [
      "Intricate 2D profiles, fine details, slots and engraving",
      "Sharp internal corners down to 0.5 mm radius",
      "Zero tooling cost — one prototype or a repeat production batch",
      "Consistent dimensions across the sheet without micro-cracking",
    ],
    note: (
      <>
        Limits of this process: above 25 mm, or for 3D contours, pockets and
        threaded holes, parts move to our{" "}
        <Link
          href="/en/services/cnc-machining"
          className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
        >
          CNC machining capability
        </Link>
        .
      </>
    ),
  },
  material: {
    heading: "Material Capability",
    intro:
      "Cast acrylic delivers the cleanest flame-polished edge; extruded acrylic is more economical for volume runs. We also cut engineering plastics where the application calls for them.",
    rows: [
      { title: "Cast Acrylic", note: "premium optical clarity, ideal for displays and signage" },
      { title: "Extruded Acrylic", note: "consistent thickness, economical for volume production" },
      { title: "PETG", note: "impact-resistant, suitable for retail fixtures and protective applications" },
      { title: "Polycarbonate", note: "extreme durability, used for industrial and safety components" },
      { title: "PVC", note: "cost-effective for non-display applications" },
      { title: "ABS", note: "tough and rigid, suitable for structural and industrial parts" },
    ],
    note: (
      <>
        Full grade selection is covered in our{" "}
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
  combination: {
    heading: "Combined Processes",
    intro:
      "Laser cutting is one stage in a coordinated production chain — we manage the hand-offs so a single drawing carries through to the finished, inspected part.",
    rows: [
      {
        title: "Diamond edge polishing",
        note: "Optical-grade clarity on visible edges when an as-cut flame polish is not enough.",
        href: "/en/services/diamond-polishing",
      },
      {
        title: "UV printing",
        note: "Full-colour graphics and branding applied to cut acrylic parts.",
        href: "/en/services/uv-printing",
      },
      {
        title: "Bonding and assembly",
        note: "Solvent bonding, hardware fitting and kitting into finished units.",
        href: "/en/services/bonding-assembly",
      },
      {
        title: "Multi-stage inspection",
        note: "Incoming material checks, in-process dimensions and documented final QC reports.",
        href: "/en/services/oem-project-support",
      },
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
    "acrylic-wayfinding-signs",
    "logo-sign",
    "acrylic-retail-display-stand",
    "acrylic-display-rack-for-electronic-products",
    "sneeze-guard",
    "acrylic-large-machine-protective-cover",
  ],
  proofLabel: "Parts produced with laser cutting",
  cta: {
    heading: "Put these capabilities to work",
    intro:
      "Send your drawing for engineering review — we confirm grade, thickness and achievable tolerance before production.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/services/laser-cutting", {
  title: CONFIG.title,
  description: CONFIG.description,
});
}

export default function LaserCuttingPage() {
  return <CapabilityPage config={CONFIG} />;
}
