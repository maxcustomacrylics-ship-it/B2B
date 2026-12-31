/**
 * Builds the body of /llms.txt.
 *
 * The llms.txt convention (llmstxt.org) asks for a short, curated index of the
 * pages a reader — human or AI agent — should start from. Two properties
 * matter more than the wording:
 *
 *   1. Every URL must be the URL the page will actually live at. Slugs get
 *      renamed from time to time, so article paths are built through
 *      lib/urls.ts, which applies the pending rename table.
 *   2. The file must not drift from the site. The article, case study and
 *      guide sections are therefore generated from the same data store the
 *      pages themselves render from, instead of being hand-maintained.
 *
 * The hub pages (company, capabilities, product categories) are kept as
 * curated prose: their titles and summaries are editorial, not data.
 */

import { getBlogPosts, getCaseStudies, getGuides } from "@/lib/data-store";
import { BLOG_SLUG_RENAMES, canonicalSlug } from "@/lib/slug-renames";
import { SITE_URL } from "@/lib/utils";

const LOCALE = "/en";

const SUMMARY = `> Max Custom Acrylics is a custom acrylic products supplier in Hefei, Anhui, China.
> We coordinate the production of acrylic products to customer drawings and specifications — laser cutting,
> CNC machining, bonding, diamond edge polishing, UV printing and assembly — with
> flexible MOQ from 1 piece and detailed quotes within 24 hours. We supply retail,
> commercial, hospitality, museum, medical and industrial buyers in the US, UK,
> Canada, Australia and Europe.`;

/**
 * The opening paragraph of the article body.
 *
 * A few posts were saved without an excerpt; their first paragraph is a
 * better summary than an empty note.
 */
function firstParagraph(content: string | undefined): string {
  if (!content) return "";
  const text = content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_>`]/g, "");
  const para = text.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p.length > 40);
  return para || "";
}

/** Flatten to one line and trim — llms.txt notes are plain text, not markdown. */
function oneLine(text: string | undefined | null, max = 240): string {
  const s = (text || "").replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

function item(title: string, path: string, note?: string): string {
  const line = `- [${oneLine(title, 120)}](${SITE_URL}${path})`;
  return note ? `${line}: ${oneLine(note)}` : line;
}

export async function buildLlmsTxt(): Promise<string> {
  const [posts, cases, guides] = await Promise.all([
    getBlogPosts(),
    getCaseStudies(),
    getGuides(),
  ]);

  const company = [
    item("About us", `${LOCALE}/about`, "who we are, and the engineering and quality management behind each order"),
    item("Manufacturing capabilities", `${LOCALE}/manufacturing`, "workflow, tolerances, and how production and quality control are managed"),
    item("Materials and compatibility", `${LOCALE}/materials`, "cast vs. extruded acrylic, grades, thickness range, and where acrylic is not suitable"),
    item("Request a quote", `${LOCALE}/contact`, "send drawings or photos and receive a detailed proposal within 24 hours"),
    item("Cost estimator", `${LOCALE}/quote`, "estimate acrylic board and product costs before committing to an order"),
  ];

  const capabilities = [
    item("Laser cutting", `${LOCALE}/services/laser-cutting`, "tolerances, sheet thickness limits, common design errors and file preparation"),
    item("CNC machining", `${LOCALE}/services/cnc-machining`, "multi-axis machining, contouring, beveling, drilling and tapping for 3D acrylic parts"),
    item("Diamond edge polishing", `${LOCALE}/services/diamond-polishing`, "glass-like transparent edge finish for cut acrylic"),
    item("UV printing", `${LOCALE}/services/uv-printing`, "CMYK plus white ink flatbed printing with instant curing"),
    item("Bonding and assembly", `${LOCALE}/services/bonding-assembly`, "solvent bonding, mechanical fixing, hardware integration and export-ready packaging"),
    item("Quality control and OEM support", `${LOCALE}/services/oem-project-support`, "incoming material checks, in-process inspection and documented final QC"),
  ];

  const products = [
    item("All products", `${LOCALE}/products`, "our full custom acrylic range across ten categories, all made to size"),
    item("Custom acrylic parts", `${LOCALE}/products/custom-acrylic-parts`, "engineered acrylic components, covers, guards and plates manufactured from your drawings"),
    item("Acrylic displays", `${LOCALE}/products/acrylic-displays-2`, "retail display stands, risers, showcases and branded fixtures"),
    item("Acrylic boxes", `${LOCALE}/products/acrylic-boxes-2`, "jewelry boxes, gift boxes, display cases and bespoke enclosures"),
    item("Acrylic signs", `${LOCALE}/products/acrylic-signs-2`, "logo panels, wayfinding, room numbers and directional signage"),
    item("Acrylic trays and shelves", `${LOCALE}/products/acrylic-trays-shelves`, "cut-to-size trays, risers and wall shelves"),
    item("Protective products", `${LOCALE}/products/protective-products-2`, "machine guards, equipment covers and inspection windows"),
    item("Acrylic furniture", `${LOCALE}/products/acrylic-furniture`, "tables, chairs, shelving and decorative pieces made to your dimensions"),
    item("Acrylic trophies", `${LOCALE}/products/acrylic-trophies`, "plaques and recognition awards, engraved, printed or metal-edged"),
    item("Acrylic accessories", `${LOCALE}/products/acrylic-accessories`, "stands, holders, organizers and decorative accents"),
    item("Custom acrylic keychains", `${LOCALE}/products/custom-acrylic-keychain`, "shaped keyrings, UV printed or laser engraved, with polished edges and hardware options"),
  ];

  // Featured projects first — they are the strongest evidence pages.
  const caseItems = [...cases]
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
    .map((c) =>
      item(c.title, `${LOCALE}/projects/${c.slug}`, c.meta_description || c.challenge)
    );

  const guideItems = [
    item("Insights blog", `${LOCALE}/blog`, "acrylic sourcing, material comparison and fabrication guides"),
    item("All guides", `${LOCALE}/blog/guides`, "the full guide index"),
    ...guides.map((g) => item(g.title, `${LOCALE}/blog/guides/${g.slug}`, g.desc)),
  ];

  // Article slugs are renamed on a schedule, so they go through the same
  // canonicalSlug() the page URLs and the sitemap use.
  const articleItems = posts
    .map((p) => ({
      ...p,
      slug: canonicalSlug(p.slug, BLOG_SLUG_RENAMES),
    }))
    .filter((p) => p.slug && !p.slug.includes("meta-description"))
    .map((p) => item(p.title, `${LOCALE}/blog/${p.slug}`, p.excerpt || firstParagraph(p.content)));

  const optional = [
    item("Custom solutions", `${LOCALE}/custom-solutions`, "OEM, ODM and fabrication routes for custom acrylic projects"),
    item("Acrylic fabrication route", `${LOCALE}/custom-solutions/fabrication`, "how a project moves from drawing review to production and export packing"),
    item("OEM and ODM manufacturing", `${LOCALE}/custom-solutions/oem-odm`, "private-label and white-label acrylic manufacturing for brands and distributors"),
  ];

  return [
    "# Max Custom Acrylics",
    "",
    SUMMARY,
    "",
    "## Company",
    "",
    ...company,
    "",
    "## Capabilities",
    "",
    ...capabilities,
    "",
    "## Products",
    "",
    ...products,
    "",
    "## Project case studies",
    "",
    ...caseItems,
    "",
    "## Guides",
    "",
    ...guideItems,
    "",
    "## Articles",
    "",
    ...articleItems,
    "",
    "## Optional",
    "",
    ...optional,
    "",
  ].join("\n");
}
