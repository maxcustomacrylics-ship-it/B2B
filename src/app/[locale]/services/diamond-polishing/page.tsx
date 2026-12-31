import type { Metadata } from "next";
import { withPageSeo } from "@/lib/page-seo-overrides";
import Link from "next/link";
import CapabilityPage, {
  type CapabilityPageConfig,
} from "@/components/services/CapabilityPage";

export const dynamic = "force-dynamic";

const CONFIG: CapabilityPageConfig = {
  slug: "diamond-polishing",
  title: "Acrylic Edge Polishing & Diamond Polishing Capabilities",
  description:
    "Acrylic edge polishing & diamond polishing capabilities — optical-grade transparent edges on 3–50 mm sheet, flat, beveled, rounded or stepped for B2B parts.",
  breadcrumbLabel: "Acrylic Edge Polishing",
  hero: "Multi-stage diamond polishing brings cut acrylic edges to optical-grade transparency — the clarity rivals the sheet surface itself.",
  highlights: [
    { k: "Finish quality", v: "Optical-grade" },
    { k: "Thickness range", v: "3–50 mm" },
    { k: "Edge profiles", v: "Flat, beveled, rounded, stepped" },
    { k: "Lead time impact", v: "+3–5 business days" },
  ],
  process: {
    heading: "Process & Precision",
    intro:
      "Progressively finer diamond abrasives remove cutting marks from coarse through ultra-fine grit until the edge reaches optical-grade transparency, with no visible tool marks.",
    list: [
      "Glass-like transparent edges that rival the sheet surface",
      "Smooth to the touch — no burrs, sharp edges or roughness",
      "Consistent finish across every edge of a part",
      "Works on flat, beveled, rounded and stepped edge profiles",
    ],
    note: (
      <>
        Straight external edges polish best; sharp internal corners and
        intricate profiles have geometric limits. Where a glossy rather than
        optical-grade edge is enough, the flame-polished finish from{" "}
        <Link
          href="/en/services/laser-cutting"
          className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
        >
          laser cutting
        </Link>{" "}
        is faster and more economical.
      </>
    ),
  },
  material: {
    heading: "Material Capability",
    intro:
      "Cast acrylic gives the best polishing results because of its hardness and optical properties. Other grades can be polished with different achievable clarity.",
    rows: [
      { title: "Cast Acrylic", note: "Best results due to material hardness and optical properties" },
      { title: "Extruded Acrylic", note: "Good results for non-premium applications" },
      { title: "PETG", note: "Can be polished but results vary" },
      { title: "Polycarbonate", note: "Polishable with specialized techniques" },
    ],
    note: "Cast acrylic is the recommended spec when edge appearance drives perceived product value.",
  },
  combination: {
    heading: "Combined Processes",
    intro:
      "Edge polishing follows cutting and precedes assembly, so finished edges stay pristine through the rest of production.",
    rows: [
      { title: "Laser cutting", note: "Creates the 2D profile before visible edges are diamond polished." },
      { title: "CNC machining", note: "Produces beveled and stepped edge profiles for polishing." },
      { title: "UV printing", note: "Adds branding to the face while edges carry the optical finish." },
      { title: "Bonding and assembly", note: "Joins polished components into finished cases and displays." },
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
          href="/en/blog/the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications"
          className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
        >
          guide to acrylic polishing methods
        </Link>
        .
      </>
    ),
  },
  sampleSlugs: [
    "acrylic-display-box",
    "acrylic-jewelry-display-stand",
    "acrylic-watch-display-stand",
    "acrylic-product-display-sign",
    "acrylic-retail-display-stand",
    "logo-sign",
  ],
  cta: {
    heading: "Specify optical-grade edges",
    intro:
      "Send your drawing with visible edges marked. We confirm the achievable edge profile and finish level before production.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/services/diamond-polishing", {
  title: CONFIG.title,
  description: CONFIG.description,
});
}

export default function DiamondPolishingPage() {
  return <CapabilityPage config={CONFIG} />;
}
