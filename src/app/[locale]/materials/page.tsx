import EditableBody from "@/components/shared/EditableBody";
import type { Metadata } from "next";
import { withPageSeo, getPageSeoOverride, pickSeoH1, pickSeoIntro } from "@/lib/page-seo-overrides";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import SchemaOrg from "@/components/shared/SchemaOrg";
import { generateBreadcrumbSchema, generateServiceSchema } from "@/lib/schema";
import { SITE_URL } from "@/lib/utils";
import { getSettings, getProducts } from "@/lib/data-store";
import ProcessProducts from "@/components/products/ProcessProducts";
import { Star, ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/materials", {
  title: "Material Compatibility",
  description:
    "Cast acrylic, extruded acrylic, PETG, polycarbonate, PVC foam board and ABS compared by density, transmission, UV, heat, chemical and food-contact limits.",
});
}

const MATERIAL_REFERENCE = [
  {
    material: "Cast PMMA (acrylic)",
    density: "1.18 g/cm³",
    transmission: "Up to 92%",
    impact: "≈17× glass",
    uv: "Good; stabilised grades for outdoor use",
    heat: "Service temp 60–80 °C, continuous",
    chemical: "Attacked by alcohols, solvents, strong cleaners",
    food: "Only food-contact grades",
    process: "Laser cut, CNC routed, diamond polished",
  },
  {
    material: "Extruded PMMA (acrylic)",
    density: "1.18 g/cm³",
    transmission: "Up to 92%",
    impact: "≈17× glass",
    uv: "Good; less stable than cast under prolonged exposure",
    heat: "Service temp 60–80 °C, continuous",
    chemical: "Attacked by alcohols, solvents, strong cleaners",
    food: "Only food-contact grades",
    process: "Laser cut, CNC routed, flame polished",
  },
  {
    material: "PETG",
    density: "1.27 g/cm³",
    transmission: "≈90%",
    impact: "≈5× stronger than acrylic",
    uv: "Good",
    heat: "Service temp 70–80 °C",
    chemical: "Better resistance to cleaners than acrylic",
    food: "Food-contact grades available",
    process: "CNC only — laser cutting is not recommended",
  },
  {
    material: "Polycarbonate",
    density: "1.20 g/cm³",
    transmission: "≈88%",
    impact: "Up to 250× glass",
    uv: "Good with UV coating",
    heat: "Service temp 100–130 °C",
    chemical: "Scratches easily; avoid aromatic solvents",
    food: "Food-contact grades available",
    process: "CNC only — must be routed, not laser cut",
  },
  {
    material: "PVC foam board",
    density: "0.35–0.55 g/cm³",
    transmission: "Opaque",
    impact: "Low — for indoor use only",
    uv: "Indoor",
    heat: "Low; will warp near heat sources",
    chemical: "Resists most cleaners",
    food: "Not for food contact",
    process: "CNC routing and saw cutting only",
  },
  {
    material: "ABS",
    density: "1.04 g/cm³",
    transmission: "Opaque",
    impact: "Tough and rigid",
    uv: "Moderate — yellows on prolonged exposure",
    heat: "Service temp 80–100 °C",
    chemical: "Resists weak acids and alkalis",
    food: "Not for food contact",
    process: "CNC machining",
  },
];

const LIMITS = [
  "Acrylic hazes, crazes or dissolves on contact with alcohol, isopropyl alcohol, acetone, ammonia-based cleaners and many solvent cleaners. Specify a cleaning protocol with the buyer.",
  "Acrylic is not UV-proof. It blocks most UV, but the sheet itself degrades and yellows under prolonged exposure. For outdoor or window-facing parts, specify a UV-stabilised grade.",
  "Non-food-grade acrylic must not be used for food contact. US food contact substances are regulated under 21 CFR Part 170, and colourants under 21 CFR Part 172.",
  "Polycarbonate and PETG should be routed on a CNC machine rather than laser cut — the melt characteristics of both make laser cutting produce browning and stress marks.",
  "Continuous service temperature for PMMA is roughly 60–80 °C depending on grade. Parts near a heat source, a light box or a hot car dashboard need a different material.",
];

const SERVICE_LINKS = [
  { href: "/en/services/laser-cutting", anchor: "acrylic laser cutting", note: "1–25 mm, ±0.1 mm, flame-polished edge" },
  { href: "/en/services/cnc-machining", anchor: "acrylic CNC machining", note: "up to 50 mm, 3D contours, V-grooves" },
  { href: "/en/services/diamond-polishing", anchor: "diamond edge polishing", note: "optical-grade edges on any thickness" },
  { href: "/en/services/uv-printing", anchor: "UV printing on acrylic", note: "CMYK + white, 1440 dpi, no lamination" },
  { href: "/en/services/bonding-assembly", anchor: "acrylic bonding and assembly", note: "solvent bonding, bubble-free joints" },
  { href: "/en/services/oem-project-support", anchor: "quality control for acrylic parts", note: "documented inspection at every stage" },
];

const STANDARDS = [
  {
    label: "ASTM D788-14 — Standard Practice for PMMA (acrylic) Plastics",
    href: "https://www.astm.org/d0788-14.html",
  },
  {
    label: "21 CFR Part 170 — FDA Food Contact Substances",
    href: "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-170",
  },
  {
    label: "21 CFR Part 172 — FDA Color Additives for Food",
    href: "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-172",
  },
  {
    label: "Plexiglas — material properties reference",
    href: "https://www.plexiglas.de/en/products/",
  },
];

export default async function MaterialsPage() {
  const seo = await getPageSeoOverride("/en/materials");
  const s = await getSettings();
  const products = await getProducts();

  const defaultMaterials = [
    { name: "Cast Acrylic", rating: 5, badge: "Excellent", color: "from-blue-100 to-blue-200/60", bestFor: ["Luxury displays", "Signage", "Display cases"], desc: "Premium optical clarity with superior surface hardness.", img: "" },
    { name: "Extruded Acrylic", rating: 4, badge: "Very Good", color: "from-sky-100 to-sky-200/60", bestFor: ["General fabrication", "Retail displays"], desc: "Consistent thickness with good optical properties.", img: "" },
    { name: "PETG", rating: 4, badge: "Very Good", color: "from-emerald-100 to-emerald-200/60", bestFor: ["Protective panels", "Medical applications"], desc: "Excellent impact resistance with good clarity.", img: "" },
    { name: "Polycarbonate", rating: 3, badge: "Moderate", color: "from-amber-100 to-amber-200/60", bestFor: ["Impact-resistant components", "Industrial guards"], desc: "Maximum impact strength and heat resistance.", img: "" },
    { name: "PVC Foam Board", rating: 3, badge: "Moderate", color: "from-purple-100 to-purple-200/60", bestFor: ["Indoor signage", "Exhibitions"], desc: "Lightweight, cost-effective substrate.", img: "" },
    { name: "ABS", rating: 2, badge: "Limited", color: "from-rose-100 to-rose-200/60", bestFor: ["Functional engineering parts"], desc: "Tough, rigid engineering plastic.", img: "" },
  ];

  let materials = defaultMaterials;
  try {
    const list = JSON.parse(s.materialsList || "");
    if (Array.isArray(list) && list.length > 0) {
      const colors = ["from-blue-100 to-blue-200/60", "from-sky-100 to-sky-200/60", "from-emerald-100 to-emerald-200/60", "from-amber-100 to-amber-200/60", "from-purple-100 to-purple-200/60", "from-rose-100 to-rose-200/60"];
      materials = list.map((m: any, i: number) => ({
        name: m.name || "Material",
        rating: Number(m.rating) || 3,
        badge: m.badge || "Moderate",
        color: colors[i % colors.length],
        bestFor: (m.bestFor || "").split(",").map((t: string) => t.trim()).filter(Boolean),
        desc: m.desc || "",
        img: m.img || "",
      }));
    }
  } catch {}

  return (
    <>
      {/* Hero */}
      <section className="relative bg-white" aria-labelledby="materials-hero">
        <Container className="py-12 lg:py-20">
      <SchemaOrg data={[generateServiceSchema({ name: "Acrylic Material Compatibility", description: "Material selection for custom acrylic fabrication — density, light transmission, impact strength, UV stability, heat limits, chemical resistance and food-contact suitability across PMMA, PETG, polycarbonate, PVC foam board and ABS, matched to laser cutting, CNC machining, polishing and bonding processes.", path: "/en/materials" }), generateBreadcrumbSchema([{ name: "Home", url: SITE_URL }, { name: "Material Compatibility", url: `${SITE_URL}/en/materials` }])]} />
          <Breadcrumb items={[{ label: "Home", href: "/en" }, { label: "Material Compatibility" }]} />
          <div className="mt-6 max-w-3xl">
            <h1 id="materials-hero" className="text-4xl font-bold tracking-tight text-[#0F2744] sm:text-5xl lg:text-[56px] lg:leading-tight">{pickSeoH1("/en/materials", "Material Compatibility", seo)}</h1>
            <p className="mt-4 text-base text-gray-500 leading-relaxed sm:text-lg">{pickSeoIntro("/en/materials", "Choosing the appropriate material is essential for achieving the desired appearance, durability and manufacturing performance. Our engineering team can recommend suitable materials based on your application.", seo)}</p>
          </div>
        </Container>
      </section>

      {/* Material Cards */}
      <EditableBody path={`/en/materials`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <section className="bg-gray-50" aria-labelledby="materials-grid">
        <Container className="py-16 lg:py-20">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {materials.map((mat) => (
              <div key={mat.name} className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm flex flex-col">
                <div className={`aspect-[16/9] bg-gradient-to-br ${mat.color} flex items-center justify-center overflow-hidden`}>
                  {mat.img ? <img src={mat.img} alt={mat.name} className="w-full h-full object-cover" /> : (
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-white/70 shadow-sm">
                      <svg className="w-6 h-6 text-[#0F2744]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/></svg>
                    </div>
                  )}
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`h-3.5 w-3.5 ${i < mat.rating ? "fill-amber-400 text-amber-400" : "fill-none text-gray-200"}`} aria-hidden="true" />
                    ))}
                    <span className="ml-1.5 text-xs font-medium text-gray-500">{mat.badge}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-[#0F2744]">{mat.name}</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {mat.bestFor.map((tag: string) => (
                      <span key={tag} className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">{tag}</span>
                    ))}
                  </div>
                  <p className="mt-3 text-sm text-gray-500 leading-relaxed flex-1">{mat.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ── Reference table ── */}
      <section className="bg-white" aria-labelledby="materials-reference">
        <Container className="py-16 lg:py-20">
          <h2 id="materials-reference" className="text-3xl font-bold text-[#0F2744] sm:text-4xl">
            Material reference
          </h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-gray-500">
            The six materials we work with most often, compared on the properties that
            actually decide whether a part works. Figures are the range across the grades
            we hold rather than a single number — specify the grade on the drawing and we
            will confirm the value against the sheet we intend to use.
          </p>
          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[1080px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase tracking-wider text-gray-500">
                  <th scope="col" className="py-3 pr-4 font-semibold">Material</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Density</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Light transmission</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Impact</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">UV</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Heat</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Chemical</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Food contact</th>
                  <th scope="col" className="py-3 font-semibold">How it is cut</th>
                </tr>
              </thead>
              <tbody>
                {MATERIAL_REFERENCE.map((row) => (
                  <tr key={row.material} className="border-b border-gray-100 align-top">
                    <th scope="row" className="py-4 pr-4 font-medium text-[#0F2744]">{row.material}</th>
                    <td className="py-4 pr-4 text-gray-500">{row.density}</td>
                    <td className="py-4 pr-4 text-gray-500">{row.transmission}</td>
                    <td className="py-4 pr-4 text-gray-500">{row.impact}</td>
                    <td className="py-4 pr-4 text-gray-500">{row.uv}</td>
                    <td className="py-4 pr-4 text-gray-500">{row.heat}</td>
                    <td className="py-4 pr-4 text-gray-500">{row.chemical}</td>
                    <td className="py-4 pr-4 text-gray-500">{row.food}</td>
                    <td className="py-4 text-gray-500">{row.process}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-gray-500">
            Resin identification code: PMMA carries RIC #7 in the triangle recycling mark
            (7 = Other / PMMA), alongside PET 1, HDPE 2, PVC 3, LDPE 4, PP 5 and PS 6.
            Because the code identifies the polymer and not the grade, it does not by
            itself establish food-contact suitability — that depends on the specific
            formulation and its compliance documentation. The same limit applies to
            recycled content: a #7 mark says the sheet is PMMA, not that it contains
            any post-consumer material. Recycled-content acrylic is a real product
            category and we do specify it, but recycled content has to be established
            from the supplier's own declaration for the grade and batch, because the
            resin code is identical on recycled and virgin sheet.
          </p>
        </Container>
      </section>

      {/* ── Limits ── */}
      <section className="bg-gray-50" aria-labelledby="materials-limits">
        <Container className="py-16 lg:py-20">
          <div className="max-w-3xl">
            <h2 id="materials-limits" className="text-3xl font-bold text-[#0F2744] sm:text-4xl">
              Where each material stops working
            </h2>
            <p className="mt-3 leading-relaxed text-gray-500">
              A supplier who only tells you what a material can do is not helping you make
              a decision. These are the limits we raise during design review, before an
              order is placed.
            </p>
            <ul className="mt-8 space-y-4">
              {LIMITS.map((limit) => (
                <li key={limit} className="flex gap-3 rounded-xl border border-gray-200 bg-white p-5">
                  <span aria-hidden="true" className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-[#0F2744]" />
                  <span className="text-sm leading-relaxed text-gray-600">{limit}</span>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* ── Which process ── */}
      <section className="bg-white" aria-labelledby="materials-process">
        <Container className="py-16 lg:py-20">
          <div className="max-w-3xl">
            <h2 id="materials-process" className="text-3xl font-bold text-[#0F2744] sm:text-4xl">
              Matching the material to the process
            </h2>
            <p className="mt-3 leading-relaxed text-gray-500">
              Material and process are decided together. These are the routes we use most
              often — all of them are available through the workshops we work with.
            </p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {SERVICE_LINKS.map((link) => (
                <li key={link.href} className="rounded-xl border border-gray-200 bg-white p-5">
                  <Link href={link.href} className="font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700">
                    {link.anchor}
                  </Link>
                  <p className="mt-1.5 text-sm leading-relaxed text-gray-500">{link.note}</p>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm leading-relaxed text-gray-500">
              How these processes are managed day to day — including the QC gates and
              export packaging — is set out under{" "}
              <Link href="/en/manufacturing" className="font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700">
                how we manage acrylic production
              </Link>
              .
            </p>
          </div>
        </Container>
      </section>

      {/* ── Standards ── */}
      <section className="bg-gray-50" aria-labelledby="materials-standards">
        <Container className="py-16 lg:py-20">
          <div className="max-w-3xl">
            <h2 id="materials-standards" className="text-3xl font-bold text-[#0F2744] sm:text-4xl">
              Standards and published references
            </h2>
            <p className="mt-3 leading-relaxed text-gray-500">
              We link to the published specification rather than restating it, so you can
              read the current version yourself.
            </p>
            <ul className="mt-6 space-y-3">
              {STANDARDS.map((std) => (
                <li key={std.href}>
                  <a
                    href={std.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-start gap-1.5 text-sm font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700"
                  >
                    {std.label}
                    <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <ProcessProducts
        heading="Products by material"
        intro="The same drawing in a different grade changes the weight, the edge and the price. These are the products where the choice of sheet is most visible."
        slugs={["custom-acrylic-cover", "acrylic-light-box", "acrylic-food-tray", "acrylic-sign", "acrylic-jewelry-box", "acrylic-storage-tray"]}
        products={products}
      />

      {/* CTA */}
      </EditableBody>
      <section className="bg-white" aria-labelledby="materials-cta">
        <Container className="py-20 lg:py-28 text-center">
          <h2 className="text-3xl font-bold text-[#0F2744] sm:text-4xl">Need Help Choosing Materials?</h2>
          <p className="mt-4 text-gray-500 max-w-lg mx-auto">Our engineering team can recommend the most suitable material based on your product design and application.</p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/en/contact" className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#1a3a5c] transition-colors shadow-sm">Request a Quote<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></Link>
            <Link href="/en/contact" className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#0F2744] bg-white px-6 py-3.5 text-sm font-semibold text-[#0F2744] hover:bg-blue-50 transition-colors"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg>Upload Your Drawing</Link>
          </div>
        </Container>
      </section>
    </>
  );
}
