import type { Metadata } from "next";
import { withPageSeo } from "@/lib/page-seo-overrides";
import Link from "next/link";
import CapabilityPage, {
  type CapabilityPageConfig,
} from "@/components/services/CapabilityPage";

export const dynamic = "force-dynamic";

const CONFIG: CapabilityPageConfig = {
  slug: "uv-printing",
  title: "UV Printing on Acrylic Capabilities",
  description:
    "UV printing on acrylic capabilities — CMYK plus white ink, up to 2,500 × 1,300 mm print area, 1,440 dpi, instant UV curing on 1–50 mm sheet for B2B parts.",
  breadcrumbLabel: "UV Printing on Acrylic",
  hero: "UV-curable CMYK plus white ink printed directly onto acrylic — large format, instant curing, no film or lamination.",
  highlights: [
    { k: "Max print area", v: "2,500 × 1,300 mm" },
    { k: "Resolution", v: "Up to 1,440 dpi" },
    { k: "Ink system", v: "CMYK + White" },
    { k: "Substrate thickness", v: "1–50 mm" },
  ],
  process: {
    heading: "Process & Precision",
    intro:
      "Piezoelectric print heads deposit UV-curable inks directly onto acrylic surfaces; UV LED lamps cure the ink instantly, forming a durable bond with no drying time, lamination or protective coating.",
    list: [
      "Full-colour CMYK with white ink for opaque graphics on clear acrylic",
      "Photo-quality output up to 1,440 dpi and Pantone colour matching",
      "Scratch- and water-resistant for indoor and covered outdoor use",
      "Single-pass large-format printing up to 2.5 m × 1.3 m",
    ],
    note: (
      <>
        UV printing works best on smooth flat surfaces; full outdoor exposure
        calls for UV-stabilised sheet or an added protective finish. For
        engraving-based marking, see our{" "}
        <Link
          href="/en/services/laser-cutting"
          className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
        >
          laser cutting capability
        </Link>{" "}
        and the{" "}
        <Link
          href="/en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project"
          className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700"
        >
          UV printing vs laser engraving comparison
        </Link>
        .
      </>
    ),
  },
  material: {
    heading: "Material Capability",
    intro:
      "Direct printing onto cast acrylic in clear, coloured, frosted and mirror finishes, plus extruded acrylic and common engineering plastics.",
    rows: [
      { title: "Cast Acrylic", note: "Clear, coloured, frosted and mirror finishes" },
      { title: "Extruded Acrylic", note: "Consistent surface for volume print runs" },
      { title: "PETG", note: "Impact-resistant printed parts" },
      { title: "Polycarbonate", note: "High-durability printed components" },
      { title: "PVC", note: "Cost-effective printed panels" },
      { title: "ABS", note: "Rigid printed industrial parts" },
    ],
  },
  combination: {
    heading: "Combined Processes",
    intro:
      "Printing is scheduled within the full production sequence so graphics align accurately with cut edges and assembled parts.",
    rows: [
      { title: "Laser cutting", note: "Cuts the flat profile before or after printing, depending on registration needs." },
      { title: "CNC machining", note: "Adds 3D features to printed panels and fixtures." },
      { title: "Diamond edge polishing", note: "Finishes visible edges on premium branded displays." },
      { title: "Bonding and assembly", note: "Assembles printed panels into finished retail units." },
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
    "acrylic-wayfinding-signs",
    "logo-sign",
    "acrylic-product-display-sign",
    "acrylic-retail-display-stand",
    "acrylic-cosmetic-display-rack",
    "acrylic-business-signs",
  ],
  cta: {
    heading: "Print your next branding run",
    intro:
      "Send your artwork and substrate spec. We confirm print size, white-ink strategy and colour approach before production.",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/services/uv-printing", {
  title: CONFIG.title,
  description: CONFIG.description,
});
}

export default function UvPrintingPage() {
  return <CapabilityPage config={CONFIG} />;
}
