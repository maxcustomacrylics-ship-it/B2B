import { notFound } from "next/navigation";
import { withPageSeo, getPageSeoOverride, pickSeoH1, pickSeoIntro } from "@/lib/page-seo-overrides";
import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import SchemaOrg from "@/components/shared/SchemaOrg";
import { generateBreadcrumbSchema, generateCollectionPageSchema, generateFAQSchema, generateItemListSchema, generateProductSchema } from "@/lib/schema";
import { buildOpenGraph } from "@/lib/opengraph";
import { getProductBySlug, getProducts, getSettings } from "@/lib/data-store";
import { SITE_URL } from "@/lib/utils";
import { productPath } from "@/lib/urls";
import { PRODUCT_SLUG_RENAMES, canonicalSlug } from "@/lib/slug-renames";
import { PRODUCT_META_OVERRIDES } from "@/lib/product-meta-overrides";
import { SUPPLY_POLICY } from "@/lib/supply-policy";
import ProductGallery from "@/components/products/ProductGallery";
import ProductSEOIntro from "@/components/products/ProductSEOIntro";
import { PART_PRODUCT_SLUGS } from "@/lib/category-groups";
import EditableBody from "@/components/shared/EditableBody";

import ProductFeatures from "@/components/products/ProductFeatures";
import ProductSpecsTable from "@/components/products/ProductSpecsTable";
import ProductCustomization from "@/components/products/ProductCustomization";
import ProductManufacturing from "@/components/products/ProductManufacturing";
import ProductFAQ from "@/components/products/ProductFAQ";
import ProductRelated from "@/components/products/ProductRelated";
import ProductInquiry from "@/components/products/ProductInquiry";
import ProductApplications from "@/components/products/ProductApplications";
import HowToOrder from "@/components/products/HowToOrder";
import ComplianceBlock from "@/components/products/ComplianceBlock";
import { getProductSpecOptions } from "@/lib/product-spec-options";
import { getCategoryBlocks, getCategoryProfile } from "@/lib/product-blocks";
import type { ProductImage } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Get image URL from old (string) or new (ProductImage) format */
function getImgUrl(img: string | ProductImage): string {
  return typeof img === "string" ? img : img.src;
}

function getImgAlt(img: string | ProductImage, fallback: string): string {
  return typeof img === "string" ? fallback : (img.alt || fallback);
}

// ── Category slug mapping ──
// `body` is the category-level copy SEO-RULES §2.1 requires ("禁止只放产品网格无正文").
// `services` links each category to the two process pages that actually produce it.
type CategoryCopy = {
  title: string;
  /** Optional title tag override so the H1 stays natural while the title tag carries the commercial keyword. */
  seoTitle?: string;
  desc: string;
  oldCats: string[];
  body: string[];
  /** Optional H2 sections appended after the About paragraphs. Inline [anchor](/en/...) links are supported. */
  sections?: { heading: string; paragraphs: string[] }[];
  /** Optional FAQ block; also emits FAQPage schema. Answers support inline [anchor](/en/...) links. */
  faqs?: { q: string; a: string }[];
  services: { href: string; anchor: string }[];
  /** Three compact capability points shown under the hero description. */
  heroPoints?: { k: string; v: string }[];
  /** Render the long About/FAQ/service block after the product grid instead of before it. */
  introAfterGrid?: boolean;
};

/** Render safe internal [anchor](/en/...) links and **bold** inside category copy. */
function renderCategoryText(text: string): React.ReactNode {
  const parts = text.split(/(\[[^\]]+\]\(\/en\/[^)]+\)|\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\((\/en\/[^)]+)\)$/);
    if (m) {
      return (
        <Link key={i} href={m[2]} className="font-medium text-[#0F2744] underline underline-offset-2 hover:text-blue-700">
          {renderCategoryText(m[1])}
        </Link>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#0F2744]">
          {renderCategoryText(part.slice(2, -2))}
        </strong>
      );
    }
    return part;
  });
}

/** Long-form category introduction: body, spec sections, FAQ and process links. */
function renderCategoryIntro(cat: CategoryCopy, slug: string) {
  return (
    <section className="bg-gray-50" aria-labelledby="cat-body">
      <Container className="py-14 lg:py-16">
        <div className="max-w-3xl">
          <h2 id="cat-body" className="sr-only">About {cat.title}</h2>
          <EditableBody path={`/en/products/${slug}`}>
          {cat.body.map((paragraph) => (
            <p key={paragraph.slice(0, 40)} className="mt-4 text-base leading-relaxed text-gray-600 first:mt-0">
              {renderCategoryText(paragraph)}
            </p>
          ))}
          {cat.sections?.map((sec) => (
            <div key={sec.heading} className="mt-10">
              <h2 className="text-2xl font-bold text-[#0F2744]">{sec.heading}</h2>
              {sec.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)} className="mt-4 text-base leading-relaxed text-gray-600">
                  {renderCategoryText(paragraph)}
                </p>
              ))}
            </div>
          ))}
          {cat.faqs && cat.faqs.length > 0 && (
            <div className="mt-10">
              <h2 className="text-2xl font-bold text-[#0F2744]">FAQs</h2>
              <dl className="mt-4 divide-y divide-gray-200 border-t border-gray-200">
                {cat.faqs.map((f) => (
                  <div key={f.q} className="py-4">
                    <dt className="font-semibold text-[#0F2744]">{f.q}</dt>
                    <dd className="mt-2 text-base leading-relaxed text-gray-600">{renderCategoryText(f.a)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          </EditableBody>
          <ul className="mt-6 flex flex-wrap gap-2">
            {cat.services.map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className="inline-block rounded-full border border-gray-200 bg-white px-4 py-1.5 text-sm font-medium text-[#0F2744] transition-colors hover:border-[#0F2744] hover:bg-white"
                >
                  {s.anchor}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/en/materials"
                className="inline-block rounded-full border border-gray-200 bg-white px-4 py-1.5 text-sm font-medium text-[#0F2744] transition-colors hover:border-[#0F2744] hover:bg-white"
              >
                acrylic material compatibility
              </Link>
            </li>
          </ul>
        </div>
      </Container>
    </section>
  );
}

const catMap: Record<string, CategoryCopy> = {
  "acrylic-displays-2": {
    title: "Custom Acrylic Displays",
    seoTitle: "Custom Acrylic Displays Manufacturer",
    desc: "Custom acrylic displays made to your drawing — risers, tiered stands, light boxes and display cases with flame- or diamond-polished edges. Request a quote.",
    oldCats: ["acrylic-displays"],
    heroPoints: [
      { k: "Made to drawing", v: "One prototype or a multi-store rollout" },
      { k: "Cut & edge finish", v: "Laser or CNC, flame- or diamond-polished" },
      { k: "Repeatable fit", v: "One master drawing across locations" },
    ],
    introAfterGrid: true,
    body: [
      "Acrylic displays cover everything from a single countertop riser to a full retail rollout: tiered stands, product trays, illuminated light boxes, boxed display cases and window systems. All are PMMA — cell-cast for optical work or extruded for general retail.",
      "Thickness, edge finish and joining are the variables. Flat profiles and simple outlines go to the laser; stepped risers, pockets and radii to the CNC router for consistent tier heights across a run. Edges are flame polished as standard, or diamond polished where seen close up.",
      "As an acrylic display manufacturer we work to drawing rather than from a catalogue — one retail acrylic display for a prototype or custom acrylic display stands for a full store fit-out. Send a sketch, a dimensioned drawing or a sample to match and we will quote against it. For multi-store programs one master drawing holds one specification across every location, so a fixture swapped between stores in a different country, or a replacement part made months later, still fits the original. Buyers comparing acrylic display companies check whether tolerances hold across a run, how the edges are finished, and repeatability.",
      "Shops use clear risers and tiered stands to lift product into sight lines, trade shows use illuminated light boxes and large display cases, and hospitality venues use tinted or frosted panels that read as part of the architecture. We supply wholesale acrylic displays for multi-location programs and a luxury acrylic display with a diamond-polished edge and matched finish across every unit — a custom acrylic product display stand in no catalogue is normal for us. Acrylic and plexiglass are the same PMMA sheet, so a display in plexiglass is quoted the same way; retail display system rollouts are in our case studies and material choices under material compatibility.",
    ],
    sections: [
      {
        heading: "What Counts as a Custom Acrylic Display?",
        paragraphs: [
          "Buyers use 'display' for several different formats, and the drawing has to name the right one before a quote means anything. A [display stand](/en/products/acrylic-retail-display-stand) holds a product upright or at a deliberate angle on a counter or floor; a [display case](/en/products/acrylic-bakery-display-case) encloses it behind clear panels, usually with an access door or lid. The distinction matters because a case adds panels, joints and a closure, while a stand is a single formed or assembled profile.",
          "The remaining four formats solve different merchandising problems. [Shelves](/en/products/display-shelf) stack stock vertically against a wall or inside a fixture; [trays](/en/products/acrylic-display-tray) group small items into a movable unit; [risers](/en/products/display-riser) lift one product above its neighbours without adding a full stand; and an [acrylic light box](/en/products/acrylic-light-box) adds internal illumination to a graphic or product panel. Most multi-store programs combine two or three of these rather than a single type — for example a riser on a shelf, or a tray inside a case.",
          "If you are still deciding which format fits a product, our [complete guide to custom acrylic products](/en/blog/complete-guide-to-custom-acrylic-products) sets out how product size, weight and viewing distance narrow the choice, and the [acrylic display boxes guide](/en/blog/everything-you-need-to-know-about-acrylic-display-boxes) covers enclosed formats in more detail.",
        ],
      },
      {
        heading: "How Custom Acrylic Displays Are Specified",
        paragraphs: [
          "**Size and thickness.** Start with the footprint available and the load the display has to carry. A countertop riser holding a single cosmetic item can use thin sheet; a long shelf carrying stacked boxes needs a deeper section or a support, because span matters more than sheet grade. Our [acrylic thickness guide](/en/blog/how-to-choose-acrylic-thickness-for-your-project) gives the practical thickness ranges by application, and [material compatibility](/en/materials) explains how the same grade behaves indoors and outdoors.",
          "**Edge and surface finish.** Clear, frosted, tinted and mirrored sheet all read differently under store lighting. A clear edge disappears into a shelf; a polished edge catches light and is usually chosen where the display is seen close up. Branded panels add a second decision — full-colour print, a monochrome engraved mark, or an applied vinyl graphic — and the print method has to match the expected cleaning and life of the fixture.",
          "**Logo, lighting and fixing.** Tell us whether the logo is printed on the face or cut through the panel, whether the unit is backlit or edge-lit, and what it mounts to (counter, wall, slatwall or freestanding base). Outdoor or window displays need a UV-stabilised grade so the panel does not yellow while the graphic stays crisp; the comparison is in our [UV-resistant vs. standard acrylic guide](/en/blog/uv-resistant-vs-standard-acrylic-difference). Our [fabrication capabilities](/en/capabilities) page lists the processes used to combine these details in one build.",
        ],
      },
      {
        heading: "Custom Acrylic Displays for Retail, Exhibition and Hospitality",
        paragraphs: [
          "**Retail stores.** Countertop risers, tiered stands and product trays are the workhorses of a shop floor: they lift products into the sight line and keep a small footprint tidy. When a range rolls out across many stores, one master drawing controls the dimensions and finish so a replacement unit made months later still fits the same counter. See how one [cosmetics brand retail display program](/en/projects/cosmetics-brand-retail-displays) was specified across formats.",
          "**Trade shows and exhibitions.** Here the display has to be visible from several metres and often has to travel. Illuminated light boxes, tall display towers and large enclosed cases carry the branding, while knock-down construction keeps shipping manageable. Our [exhibition stand acrylic construction](/en/projects/exhibition-stand-acrylic-construction) case shows how clear panels were combined with lighting and structural support.",
          "**Hospitality and interior spaces.** Hotels, restaurants and bars use tinted or frosted acrylic where the display should read as part of the interior rather than as retail hardware — menu holders, bar risers, bottle presents and architectural feature panels. The [luxury hotel acrylic feature wall](/en/projects/luxury-hotel-acrylic-feature-wall) case illustrates the larger end of that range. To price a custom format, send a dimensioned sketch or an existing sample through the [quote calculator](/en/quote).",
        ],
      },
    ],
    faqs: [
      {
        q: "What is the minimum order quantity for custom acrylic displays?",
        a: "There is no fixed minimum for made-to-order displays. A single prototype or one countertop unit can be produced to drawing, and unit cost falls as the run increases because setup and nesting are shared across the batch. Tell us the quantity and repeat frequency in your RFQ and we will quote per unit at each tier.",
      },
      {
        q: "How long does a custom acrylic display sample take?",
        a: "A simple cut-and-polish sample is typically ready within a few working days once the drawing is confirmed. A display that needs bonding, printing or an illuminated base takes longer because each process has to be checked before assembly. We confirm the sample lead time in the quotation before production starts.",
      },
      {
        q: "Can you make just one custom acrylic display?",
        a: "Yes. One-off units are common for prototypes, trade shows and store fixtures where the drawing is finalised before a larger rollout. The same drawing is kept on file so the display can be reproduced exactly when you place a repeat order.",
      },
      {
        q: "Can custom acrylic displays be used outdoors or in a sunny window?",
        a: "Yes, provided the sheet is specified correctly. Standard acrylic can yellow and lose clarity under prolonged UV exposure, so we specify a UV-stabilised grade for window and outdoor displays and pair it with UV-resistant print or graphics. State the location and expected service life in your enquiry.",
      },
      {
        q: "Is acrylic better than glass for custom displays?",
        a: "For most retail and exhibition displays, acrylic is preferred: it is roughly half the weight of glass, has far higher impact resistance, and is easier to cut, bend and print. Glass is heavier and more scratch-resistant, so it still suits fixed architectural glazing. See our acrylic vs. glass comparison for the full trade-off.",
      },
      {
        q: "Is a display in plexiglass the same as an acrylic display?",
        a: "Yes. Plexiglass is another name for PMMA, the same sheet used for custom acrylic displays, so a display in plexiglass is quoted the same way. Price follows the grade, thickness, edge finish and fixing — not the name.",
      },
    ],
    services: [
      { href: "/en/services/laser-cutting", anchor: "acrylic laser cutting" },
      { href: "/en/services/diamond-polishing", anchor: "diamond edge polishing" },
    ],
  },
  "acrylic-boxes-2": {
    title: "Custom Acrylic Boxes",
    seoTitle: "Custom Acrylic Boxes Manufacturer",
    desc: "Custom acrylic boxes made to your dimensions — hinged gift boxes, display cases and retail packaging with polished edges and foam inserts. Request a quote.",
    oldCats: ["acrylic-boxes"],
    heroPoints: [
      { k: "Made to drawing", v: "Sketch, CAD file or sample to your dimensions" },
      { k: "Bonded & finished", v: "Flood joints, machined hinges, polished edges" },
      { k: "Packaging ready", v: "Foam inserts and consistent fit across repeat runs" },
    ],
    introAfterGrid: true,
    body: [
      "Acrylic boxes are cut, polished and then bonded — a four-panel tray and a hinged presentation case are different jobs. Hinged boxes need a machined hinge recess or a piano hinge on a drilled boss; lid-and-base boxes are solvent bonded with a flood joint.",
      "That flood joint gives a cleaner edge than a butt joint. Wall thickness drives everything: above 8 mm a large flat panel can bow as the solvent cures, below 3 mm panels flex, so a thicker machined base with thinner bonded walls is often the answer. Unsure how thick acrylic box walls should be? Send the internal dimensions and load and we will specify the grade; the [acrylic thickness guide](/en/blog/how-to-choose-acrylic-thickness-for-your-project) gives typical panel ranges by application.",
      "As an acrylic box supplier we make every custom acrylic box to a drawing — a sketch, CAD file or sample — not a stock size. Give us the internal dimensions and what the box has to hold; we specify the wall thickness, joint and closure. That covers hinged gift boxes, jewellery and gift boxes with a hinged lid and foam inserts, retail packaging boxes and custom display cases: from a single display case or custom acrylic display case for a prototype to custom made acrylic boxes and custom museum display cases with lockable access panels. The same bonded-joint and closure detail is shown in our [museum exhibition acrylic vitrines](/en/projects/museum-exhibition-acrylic-vitrines) project. Acrylic, plexiglass, lucite and plexi are the same sheet, so a custom plexiglass display case, custom lucite box or custom plexi box is quoted the same way.",
      "We also supply the foam insert or tray that keeps the product from rattling in retail packaging. Bonding is described under [acrylic bonding and assembly](/en/services/bonding-assembly). From one prototype to wholesale acrylic boxes across thousands of units, we hold one specification across the whole run for a consistent fit, so the second batch matches the first.",
    ],
    faqs: [
      {
        q: "What is the difference between a custom acrylic box and a custom display case?",
        a: "A custom acrylic box is built around the product — a hinged gift box, jewellery box or retail packaging box with a foam insert. A custom display case adds a clear face and often a lockable access panel, for retail display cases or museum display cases. Both are made to your internal dimensions from the same PMMA sheet.",
      },
      {
        q: "Can you make custom museum display cases?",
        a: "Yes. Custom museum display cases are quoted to the object's dimensions, with bonded joints, polished edges and optional UV-filtering sheet. Send the internal dimensions and access requirements; our [acrylic display boxes guide](/en/blog/everything-you-need-to-know-about-acrylic-display-boxes) also covers enclosed formats.",
      },
      {
        q: "Is plexiglass the same as acrylic for a custom display case?",
        a: "Yes. Acrylic, plexiglass, lucite and PMMA are the same material, so a custom plexiglass display case is quoted the same way as a custom acrylic display case.",
      },
    ],
    services: [
      { href: "/en/services/bonding-assembly", anchor: "acrylic bonding and assembly" },
      { href: "/en/services/diamond-polishing", anchor: "diamond edge polishing" },
    ],
  },
  "acrylic-signs-2": {
    title: "Custom Acrylic Signs",
    seoTitle: "Custom Acrylic Signs Manufacturer",
    desc: "Custom acrylic signs made to your artwork — reception logo panels, dimensional letters, wayfinding and room numbers in UV-stabilised sheet. Request a quote.",
    oldCats: ["acrylic-signage"],
    heroPoints: [
      { k: "Made to artwork", v: "UV printed, engraved or die-cut to your outline" },
      { k: "Outdoor grade", v: "UV-stabilised sheet specified for daylight use" },
      { k: "Fixing matched", v: "Standoff, adhesive or bolted to your substrate" },
    ],
    introAfterGrid: true,
    body: [
      "Acrylic signage covers three jobs: logo panels and dimensional letters, custom die cut acrylic signs, and wayfinding and room numbers. The first two are graphic work — UV printing onto the face, engraving into it, or a routed or laser-cut outline.",
      "With a die cut outline, the panel itself becomes the shape rather than a rectangle with print on it. Wayfinding and room numbers are a fabrication problem where the finish of the edge matters more than the print, and wayfinding signage must be read at a distance and at an angle — where a frosted or tinted panel behaves very differently from a clear one. For outdoor signage the material grade decides: standard PMMA yellows under prolonged sun exposure while the print stays crisp, so we specify UV-stabilised grades for anything that sees daylight (see our [UV resistant acrylic vs standard acrylic guide](/en/blog/uv-resistant-vs-standard-acrylic-difference)).",
      "Fixing is a separate decision from fabrication. Acrylic sign standoffs (standoff fixings) leave a shadow gap and are the usual choice for an [acrylic reception logo panel](/en/products/logo-sign) or logo wall; adhesive fixings suit flat panels; through-bolted fixings suit safety signage and machine guards. Tell us the substrate — drywall, timber, steel, glass — because it changes both the fixing and the edge detail.",
      "We make custom acrylic signs to order rather than from stock sizes: a new office might need a reception logo panel, room numbers and a directional sign at the stairwell, all drawn from one specification so the typeface and colour match across the site. As a sign company we handle [UV printing](/en/services/uv-printing), engraving and fabrication under one roof, so UV printed acrylic signs for offices and cut dimensional letters are checked against the same artwork. Buyers use several names for the same material — plexiglass signs, lucite signs and acrylic signs are all PMMA — and we quote them the same way; price follows the grade, the thickness and the fixing. For outdoor work we specify UV-stabilised sheet; for a lobby sign we use cell-cast acrylic and diamond-polish the edge. Comparing custom acrylic signage suppliers? Send the artwork and the substrate and we will recommend the fixing and finish.",
    ],
    faqs: [
      {
        q: "What are acrylic sign standoffs and how are they fitted?",
        a: "Acrylic sign standoffs are clear or coloured spacer fixings that hold a panel off the wall to leave a shadow gap. They are fitted through drilled holes in the sign face and anchored to the substrate — drywall, timber, steel or glass — and are the usual choice for an acrylic reception logo panel. Our [acrylic signs guide](/en/blog/acrylic-signs-types-benefits-applications-and-customization-guide) covers the panel and fixing options in more detail.",
      },
      {
        q: "How far should an acrylic standoff sit from the wall?",
        a: "Projection depends on panel thickness and the depth of shadow gap you want; 10–25 mm is common for a reception logo panel. Send us the substrate and panel thickness and we will specify the standoff length and hole positions before fabrication.",
      },
    ],
    services: [
      { href: "/en/services/uv-printing", anchor: "UV printing on acrylic" },
      { href: "/en/services/laser-cutting", anchor: "acrylic laser cutting" },
    ],
  },
  "acrylic-trays-shelves": {
    title: "Custom Acrylic Shelves & Trays",
    seoTitle: "Custom Acrylic Shelves & Trays Manufacturer",
    desc: "Custom acrylic shelves and trays cut to your dimensions — wall shelves, countertop risers and retail trays in clear, frosted or tinted PMMA. Request a quote.",
    oldCats: ["acrylic-home-office"],
    heroPoints: [
      { k: "Load specified", v: "Thickness calculated for span and load" },
      { k: "Edge finish", v: "Flame-polished or diamond-polished edges" },
      { k: "Fixing machined", v: "Holes, slots and cut-outs to your hardware" },
    ],
    introAfterGrid: true,
    body: [
      "Trays and shelves are the workhorses of a display programme: a tray is a flat sheet with a turned-up edge, a riser is the same part stepped, and a shelf is a flat panel that has to carry load and resist deflection.",
      "That last constraint is what separates a shelf from a piece of sheet: over a 600 mm span, a 5 mm panel sags visibly under load and a 10 mm panel does not. For retail counters, custom acrylic trays group small items into a movable unit, while clear acrylic risers lift cosmetics and other products into the sight line. Load and span are worked through in our [acrylic thickness guide](/en/blog/how-to-choose-acrylic-thickness-for-your-project).",
      "Edge treatment is a cost decision as much as an aesthetic one. Flame polishing is fast and gives a clean glossy edge; diamond polishing takes longer and gives an edge that reads as glass — the [diamond edge polishing](/en/services/diamond-polishing) process sets out the finish achievable on each edge profile. Neither changes the structural behaviour of the panel — only thickness does — so it is worth deciding the load case first and the finish second.",
      "Wall-mounted shelves need a fixing detail as much as a panel. We have the holes machined to suit your substrate and hardware rather than shipping you a sheet with a printed drill template. Standard retail shelf sizes are usually available off the shelf; anything with a custom cut-out, a cable slot or a logo cut-out goes through the [CNC router](/en/services/cnc-machining).",
    ],
    services: [
      { href: "/en/services/laser-cutting", anchor: "acrylic laser cutting" },
      { href: "/en/services/cnc-machining", anchor: "acrylic CNC machining" },
    ],
  },
  "protective-products-2": {
    title: "Custom Acrylic Protective Products",
    seoTitle: "Custom Acrylic Protective Products Manufacturer",
    desc: "Custom acrylic protective products for industrial use — machine guards, equipment covers, inspection windows and barriers made to drawing. Request a quote.",
    oldCats: ["acrylic-protective"],
    heroPoints: [
      { k: "Specified by load case", v: "Guards, windows and barriers to drawing" },
      { k: "Right material grade", v: "Acrylic or polycarbonate for the impact required" },
      { k: "CNC machined detail", v: "Cut-outs, hinges and fixings to your drawing" },
    ],
    introAfterGrid: true,
    body: [
      "Protective acrylic is specified for visibility, impact and compliance rather than appearance, and the material choice follows from that. A machine guard needs impact resistance and a standoff distance; a viewing window needs optical clarity and easy cleaning.",
      "A sneeze guard needs a cleanable surface and a specified gap. In each case the drawing has to state the load case, because acrylic is not a structural material and will not do the job steel does.",
      "Acrylic blocks most UV, which is why it is specified for [museum and archive vitrines](/en/projects/museum-exhibition-acrylic-vitrines) where glass would filter more of the spectrum. It is also lighter than glass by roughly half for the same panel area, which matters where a cover has to be lifted by hand for routine access. The trade-offs are the same in both cases: acrylic scratches more easily, attracts dust through static, and can yellow over time.",
      "Where a panel has to resist impact rather than just contain a splash, polycarbonate is usually the correct material and acrylic is not — the trade-offs are set out in our [acrylic vs polycarbonate comparison](/en/blog/acrylic-vs-polycarbonate-for-custom-displays) — it has a much higher impact strength but a lower surface hardness and a higher cost. Tell us what the panel has to survive and we will specify accordingly. Machining detail for cut-outs, hinges and fixings is handled on the [CNC router](/en/services/cnc-machining).",
    ],
    services: [
      { href: "/en/services/cnc-machining", anchor: "acrylic CNC machining" },
      { href: "/en/services/laser-cutting", anchor: "acrylic laser cutting" },
    ],
  },
  "acrylic-furniture": {
    title: "Acrylic Furniture",
    desc: "Custom acrylic furniture made to your dimensions — tables, shelves and display pieces in thick bonded PMMA panels with polished edges. Request a quote.",
    oldCats: ["acrylic-furniture"],
    heroPoints: [
      { k: "Thick bonded panels", v: "10–25 mm PMMA, bonded or mechanically fixed" },
      { k: "Span checked", v: "Thickness or support sized for load and creep" },
      { k: "Joint detail", v: "Counterbores and bonded corners solved in the drawing" },
    ],
    introAfterGrid: true,
    body: [
      "Acrylic furniture sits between a display fixture and a structural product, and the two pull in opposite directions. A table top has to carry load and resist creep over years; a display riser only has to hold a product.",
      "Full acrylic furniture is normally specified in 10–25 mm panels and either bonded or mechanically fixed, because a bonded joint on a large panel is subject to the same stress as the panel itself.",
      "The honest limitation is that acrylic is not as stiff as wood or steel at the same thickness, so spans have to be shorter or the section deeper. In practice that means a 1200 mm table top needs a thicker panel or a supporting frame; the [acrylic thickness guide](/en/blog/how-to-choose-acrylic-thickness-for-your-project) gives the ranges by span and load. We would rather tell you that at quotation stage than have a top bow after it is installed.",
      "Fixing and bonding detail is where most acrylic furniture problems actually originate: a screw hole drilled without a counterbore shows a crack ring under load, and a bonded joint on a panel that flexes will eventually let go at the corner. Both are solved in the drawing, not on the bench. Joint preparation and counterbores are covered in [acrylic bonding and assembly](/en/services/bonding-assembly) and [CNC machining](/en/services/cnc-machining).",
    ],
    services: [
      { href: "/en/services/bonding-assembly", anchor: "acrylic bonding and assembly" },
      { href: "/en/services/cnc-machining", anchor: "acrylic CNC machining" },
    ],
  },
  "acrylic-trophies": {
    title: "Custom Acrylic Trophies",
    seoTitle: "Custom Acrylic Trophies Manufacturer",
    desc: "Custom acrylic trophies, plaques and recognition awards — laser engraved, UV printed or metal-edged, made to your artwork and shape. Request a quote.",
    oldCats: ["acrylic-trophies"],
    heroPoints: [
      { k: "Artwork to award", v: "Laser engraving, UV printing or custom-shaped outlines" },
      { k: "Multi-part builds", v: "Bases, plates, metal edges and wood inserts" },
      { k: "Repeatable series", v: "Reproduced from dimensions and material grade" },
    ],
    introAfterGrid: true,
    body: [
      "Acrylic awards work because the material takes a very clean edge and takes engraving better than almost anything else in the same price band. A laser-engraved mark on polished PMMA reads as a frosted version of the surface itself rather than an applied graphic.",
      "That is why it stays legible when a trophy is handled a lot. For custom shaped acrylic awards, the outline is routed or laser-cut to your template before the edges are finished.",
      "Trophies are usually a stack of components — a base, a body, an engraved plate, and often a metal edge or a wood insert. The metal edge is a separate part and a separate supplier; the acrylic parts are ours, and we can either have the finished piece assembled or ship you the acrylic components flat-packed with the fixings. Edges on a trophy are the part that gets looked at most closely, so this is the case where [diamond polishing](/en/services/diamond-polishing) earns its cost.",
      "We work from a template or a reference image, and we can reproduce a previous award exactly if the dimensions and material grade are specified — useful for a series where the recipients change but the trophy does not. For engraving artwork, vector files give the cleanest result; a photograph of a logo can usually be traced but the reproduction will be softer. The [printing vs engraving guide](/en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project) explains when a laser mark or UV print is the better fit for a run.",
    ],
    services: [
      { href: "/en/services/diamond-polishing", anchor: "diamond edge polishing" },
      { href: "/en/services/uv-printing", anchor: "UV printing on acrylic" },
    ],
  },
  "acrylic-accessories": {
    title: "Custom Acrylic Accessories",
    seoTitle: "Custom Acrylic Accessories Manufacturer",
    desc: "Custom acrylic accessories in matched sets — card holders, brochure pockets, counter stands and organizers with UV printing or laser engraving. Get a quote.",
    oldCats: ["acrylic-accessories"],
    heroPoints: [
      { k: "Matched sets", v: "Card holders, pockets, stands and organizers" },
      { k: "Branding method", v: "UV printing, laser engraving or screen printing" },
      { k: "Batch economics", v: "Sheet nesting and consistent tint across the run" },
    ],
    introAfterGrid: true,
    body: [
      "Accessories are the smallest and most numerous items in a range, and the ones most often ordered on repeat. A card holder, a pen stand, a brochure pocket, a tiered riser — each is a simple profile.",
      "The economics live in the batch: nesting the parts tightly on the sheet, keeping the setup to one operation and finishing the edges once.",
      "For retail accessories the decisive detail is usually the branding method. [UV printing](/en/services/uv-printing) allows full colour and photographs but adds a white underbase on clear sheet, which slightly changes the tone; laser engraving gives a monochrome frosted mark that reads as premium and needs no ink. Screen printing is the cheapest per unit above a few hundred pieces, and we can set that up for a volume run; the [printing vs engraving guide](/en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project) compares the three methods by run size.",
      "Because these are usually bought in colour-matched sets, we can hold a specific tint across a batch rather than accepting whatever is in stock. Tinted and mirrored sheet is available in cast and extruded forms; the difference is in the depth of colour and the optical quality, which matters most on large flat pieces. Thickness and finish guidance is in the [acrylic thickness guide](/en/blog/how-to-choose-acrylic-thickness-for-your-project).",
    ],
    services: [
      { href: "/en/services/laser-cutting", anchor: "acrylic laser cutting" },
      { href: "/en/services/uv-printing", anchor: "UV printing on acrylic" },
    ],
  },
  "custom-acrylic-keychain": {
    title: "Custom Acrylic Keychain",
    seoTitle: "Custom Acrylic Keychains Manufacturer",
    desc: "Custom acrylic keychains made to your shape — UV printed, laser engraved or embedded, with polished edges, drilled holes and hardware options. Request a quote.",
    oldCats: ["acrylic-keychains"],
    heroPoints: [
      { k: "Shape & size", v: "Die-cut outlines, standard blanks or your CAD file" },
      { k: "Branding method", v: "UV printing, laser engraving or embedded artwork" },
      { k: "Batch repeats", v: "One master drawing across reorders and colourways" },
    ],
    introAfterGrid: true,
    body: [
      "Custom acrylic keychains are small, high-volume branded pieces cut from clear, tinted or frosted PMMA. They take printing and engraving cleanly, and the same drawing can be repeated across colours, shapes and retail or promotional runs.",
      "Most keychains are 2–5 mm sheet cut on the [laser](/en/services/laser-cutting) for clean outlines and small internal radii, then flame polished so the edge does not snag. A drilled hole, recessed charm pocket or split-ring fixing is added to the same drawing. For a small part the marking is most of what the buyer sees: [UV printing](/en/services/uv-printing) carries full colour and photographs, while laser engraving gives a frosted monochrome mark with no ink or underbase; the [printing vs engraving guide](/en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project) compares both by run size.",
      "As a custom acrylic keychain manufacturer we work from vector artwork or a dimensioned drawing — a logo, a character outline, a shaped blank or a sample to match. We can hold a specific tint across a batch, add a backing print or protective film, and pack each piece individually for retail or event distribution. Thickness and finish guidance is in the [acrylic thickness guide](/en/blog/how-to-choose-acrylic-thickness-for-your-project), material grades in [acrylic material compatibility](/en/materials), and our smaller branded items sit alongside [custom acrylic accessories](/en/products/acrylic-accessories). Send the quantity and artwork to the [quote calculator](/en/quote) for a batch price.",
    ],
    faqs: [
      {
        q: "What is the minimum order quantity for custom acrylic keychains?",
        a: "One prototype piece can be made to drawing. Unit pricing is batch-led, because laser cutting, edge finishing and print setup are shared across the run — tell us the quantity and repeat frequency in your RFQ and we will quote per tier.",
      },
      {
        q: "Should I choose UV printing or laser engraving for a keychain?",
        a: "For full-colour logos or photographs, UV printing is the right choice; on clear sheet it adds a white underbase that changes the tone slightly. Laser engraving gives a monochrome frosted mark that reads as part of the acrylic and needs no ink, and is usually preferred for a premium or heavily handled piece.",
      },
      {
        q: "What artwork and fixing details do you need for a quote?",
        a: "Send vector artwork (AI, SVG or PDF) plus the finished width and height, sheet thickness, hole position and hardware type — split ring, ball chain, lobster clasp or none. If you already have a physical sample, we can measure and reproduce it.",
      },
    ],
    services: [
      { href: "/en/services/laser-cutting", anchor: "acrylic laser cutting" },
      { href: "/en/services/uv-printing", anchor: "UV printing on acrylic" },
    ],
  },
  "custom-acrylic-parts": {
    title: "Custom Acrylic Parts",
    seoTitle: "Custom Acrylic Parts Manufacturer",
    desc: "Custom acrylic parts manufactured from your drawings — CNC machining, heat bending, bonding and prototypes for B2B components. Send a drawing for a quote.",
    oldCats: ["custom-acrylic"],
    heroPoints: [
      { k: "From your drawing", v: "Prototype first, then production drawing" },
      { k: "Tolerance-led", v: "Hole positions, edge tolerances and mating faces" },
      { k: "One-team production", v: "Cut, machine, bond, print and package" },
    ],
    introAfterGrid: true,
    body: [
      "This is the route for custom acrylic parts and anything that does not fit a standard catalogue item: a new product for a launch, a component for a machine, a bespoke enclosure, or a one-off prototype.",
      "That prototype has to prove a design before tooling. We start from your drawing or from a sketch plus the dimensions you can supply, and the first deliverable is usually a prototype.",
      "Prototypes are where the real engineering happens. A design that works on screen often fails at the joint, at the fixings, or at the point where two machined features have to line up — and finding that out on a prototype costs a fraction of finding it out on a production run. We have the prototype built, you test it, and the changes are folded into the production drawing.",
      "Everything downstream is managed by us: cutting, machining, polishing, printing, bonding, assembly and export packaging. That matters most for custom work, where a part that has to be machined, then bonded to another part, then printed crosses several workshops; we manage the hand-offs and inspect between them, so you deal with one team. Tooling and repeat orders are handled under OEM project support, and the process is set out under our manufacturing capabilities.",
    ],
    sections: [
      {
        heading: "What Custom Acrylic Parts Are Used For",
        paragraphs: [
          "Custom acrylic parts are specified wherever a clear, rigid component has to do a real job rather than simply look good: machine guards and inspection windows, equipment covers, instrument panels, viewing ports, jigs and fixtures, and enclosures for electronics or laboratory hardware. Buyers often describe the same order as custom acrylic components, precision-cut acrylic parts or machined PMMA components — the drawing, not the label, is what we quote against.",
          "Because these parts usually have to fit an existing assembly, the critical details are hole positions, edge tolerances, bend radii and the flatness of a mating face. A display panel that is 1 mm out of square is a cosmetic issue; a component that bolts into a housing is not. That is why we review the mating surfaces and the fixing method before cutting, and recommend a prototype when the part is going into a production assembly.",
        ],
      },
      {
        heading: "Specifying a Custom Acrylic Part",
        paragraphs: [
          "Send a 2D or 3D drawing with dimensions, tolerances, material grade, thickness, quantity and any finishing requirements. If you only have a sketch or a sample, we can work from that and fill in the fabrication details. Thickness drives both stiffness and machining behaviour, so our [acrylic thickness guide](/en/blog/how-to-choose-acrylic-thickness-for-your-project) is a useful starting point before the drawing is finalised.",
          "For parts with pockets, stepped profiles, drilled bosses or tight tolerances, [CNC machining](/en/services/cnc-machining) holds the geometry that a laser cut alone cannot. When the part becomes a repeat order, [OEM project support](/en/services/oem-project-support) covers tooling, first-article inspection and batch consistency. Upload your drawing or use the [quote calculator](/en/quote) to start, and we will confirm material, lead time and unit price before production.",
        ],
      },
    ],
    services: [
      { href: "/en/services/oem-project-support", anchor: "quality control for acrylic parts" },
      { href: "/en/services/cnc-machining", anchor: "acrylic CNC machining" },
    ],
  },
};

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (catMap[slug]) {
    const c = catMap[slug];
    // The layout template already appends the brand, so don't repeat it here.
    const metaTitle = c.seoTitle || c.title;
    return withPageSeo(`/en/products/${slug}`, {
      title: metaTitle,
      description: c.desc,
      openGraph: buildOpenGraph({
        title: `${metaTitle} | Max Custom Acrylics`,
        description: c.desc,
        path: `/en/products/${slug}`,
      }),
    });
  }
  const p = await getProductBySlug(slug);
  if (!p) return {};
  // Manual SEO overrides take priority; empty values fall back to the legacy
  // fields so the existing 116 products render exactly as before.
  const metaTitle = p.seoTitle || p.name;
  const metaDesc =
    PRODUCT_META_OVERRIDES[p.slug] || p.metaDescription || p.description;
  const image = p.images.length > 0 ? getImgUrl(p.images[0]) : undefined;
  return withPageSeo(`/en/products/${slug}`, {
    title: metaTitle,
    description: metaDesc,
    openGraph: buildOpenGraph({
      title: `${metaTitle} | Max Custom Acrylics`,
      description: metaDesc,
      path: `/en/products/${slug}`,
      images: image ? [image] : undefined,
    }),
    twitter: {
      card: "summary_large_image",
      title: `${metaTitle} | Max Custom Acrylics`,
      description: metaDesc,
      ...(image ? { images: [image] } : {}),
    },
  });
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const seo = await getPageSeoOverride(`/en/products/${slug}`);

  // ── CATEGORY VIEW ──
  if (catMap[slug]) {
    const cat = catMap[slug];
    const all = await getProducts();
    const settings = await getSettings();
    const products = slug === "custom-acrylic-parts"
      ? all.filter((p) => PART_PRODUCT_SLUGS.has(p.slug))
      : all.filter((p) => cat.oldCats.includes(p.category));
    try {
      const order: string[] = JSON.parse(settings.productOrder || "[]");
      if (order.length > 0) {
        const orderMap: Record<string, number> = {};
        order.forEach((slug, i) => { orderMap[slug] = i; });
        products.sort((a, b) => (orderMap[a.slug] ?? 999) - (orderMap[b.slug] ?? 999));
      }
    } catch {}
    const bcSchema = generateBreadcrumbSchema([{ name: "Home", url: SITE_URL }, { name: "Products", url: `${SITE_URL}/products` }, { name: cat.title, url: `${SITE_URL}/products/${slug}` }]);

    // ItemList tells search engines this page is a collection of specific
    // products. Products whose slug the route cannot decode are left out:
    // they are redirected, and a redirect inside a list of real products is
    // noise rather than a listing entry. Slugs that are mid-rename are listed
    // under the URL they will live at, not the one the database still holds.
    const itemListSchema = generateItemListSchema(
      products
        .map((p) => ({ ...p, slug: canonicalSlug(p.slug, PRODUCT_SLUG_RENAMES) }))
        .filter((p) => !p.slug.includes("&") && !p.slug.includes(","))
        .map((p) => ({ name: p.name, url: `${SITE_URL}${productPath(p.slug)}` }))
    );

    const collectionPageSchema = generateCollectionPageSchema({
      name: cat.title,
      description: cat.desc,
      url: `${SITE_URL}/en/products/${slug}`,
    });
    const faqSchema = cat.faqs?.length
      ? generateFAQSchema(cat.faqs.map((f) => ({ question: f.q, answer: f.a })))
      : null;

    return (
      <>
        <SchemaOrg data={[bcSchema, itemListSchema, collectionPageSchema, ...(faqSchema ? [faqSchema] : [])]} />
        <section className="relative bg-white" aria-labelledby="cat-hero">
          <Container className="py-12 lg:py-16">
            <Breadcrumb items={[{ label: "Home", href: "/en" }, { label: "Products", href: "/en/products" }, { label: cat.title }]} />
            <div className="mt-6 max-w-3xl">
              <h1 id="cat-hero" className="text-4xl font-bold tracking-tight text-[#0F2744] sm:text-5xl lg:text-[56px] lg:leading-tight">{pickSeoH1(`/en/products/${slug}`, cat.title, seo)}</h1>
              <p className="mt-4 text-base text-gray-500 leading-relaxed sm:text-lg">{pickSeoIntro(`/en/products/${slug}`, cat.desc, seo)}</p>
              {cat.heroPoints && (
                <dl className="mt-8 grid grid-cols-1 border-t border-gray-200 sm:grid-cols-3">
                  {cat.heroPoints.map((item) => (
                    <div key={item.k} className="border-b border-gray-200 py-4 sm:border-b-0 sm:pr-6">
                      <dt className="text-xs uppercase tracking-wider text-gray-400">{item.k}</dt>
                      <dd className="mt-1 text-sm font-semibold text-[#0F2744]">{item.v}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </Container>
        </section>
        {!cat.introAfterGrid && renderCategoryIntro(cat, slug)}
        <section className="bg-white" aria-labelledby="products-heading">
          <Container className="py-16 lg:py-20">
            <div className="mb-12"><h2 id="products-heading" className="text-3xl font-bold text-[#0F2744] sm:text-4xl">Product Collection</h2><p className="mt-3 text-gray-500 max-w-2xl leading-relaxed">Browse our {cat.title.toLowerCase()} range. Click any product to view details.</p></div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((p, i) => (
                <Link key={p.slug} href={productPath(p.slug)} className="group rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
                  <div className={`aspect-square flex items-center justify-center overflow-hidden ${["bg-gradient-to-br from-blue-50 to-blue-200/50","bg-gradient-to-br from-sky-50 to-sky-200/50","bg-gradient-to-br from-indigo-50 to-indigo-200/50","bg-gradient-to-br from-emerald-50 to-emerald-200/50"][i % 4]}`}>
                    {p.images?.[0] ? <img src={getImgUrl(p.images[0])} alt={p.name} className="w-full h-full object-contain" loading="lazy" decoding="async" /> : <svg className="w-10 h-10 text-gray-400/25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>}
                  </div>
                  <div className="p-4"><h3 className="text-sm font-semibold text-[#0F2744] group-hover:text-blue-700 transition-colors">{p.name}</h3><span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#0F2744] group-hover:text-blue-700 transition-colors">View Details<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span></div>
                </Link>
              ))}
            </div>
          </Container>
        </section>
        {cat.introAfterGrid && renderCategoryIntro(cat, slug)}
        <section className="bg-white" aria-labelledby="cta-heading">
          <Container className="py-20 lg:py-28">
            <div className="max-w-[640px] mx-auto text-center">
              <h2 id="cta-heading" className="text-3xl font-bold text-[#0F2744] sm:text-4xl lg:text-5xl">Need a Custom Acrylic Solution?</h2>
              <p className="mt-5 text-base text-gray-500 leading-relaxed sm:text-lg">Tell us about your project and we&apos;ll recommend the best acrylic solution.</p>
              <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/en/contact" className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-8 py-4 text-sm font-semibold text-white hover:bg-[#1a3a5c] transition-colors shadow-sm">Request a Quote<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></Link>
                <Link href="/en/contact" className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#0F2744] bg-white px-8 py-4 text-sm font-semibold text-[#0F2744] hover:bg-blue-50 transition-colors"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg>Upload Your Drawing</Link>
              </div>
              <p className="mt-8 text-sm text-gray-400">Our team typically responds within one business day.</p>
            </div>
          </Container>
        </section>
      </>
    );
  }

  // ── PRODUCT DETAIL VIEW ──
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const allProducts = await getProducts();
  const allImages = product.images as (string | ProductImage)[];
  // Gallery images: old format = all images; new format = only type "gallery"
  const isNewFormat = allImages.length > 0 && typeof allImages[0] === "object" && "type" in allImages[0];
  const galleryImages = isNewFormat
    ? (allImages as ProductImage[]).filter(i => i.type === "gallery")
    : allImages;

  // Category landing page for this product — used in the breadcrumb so the
  // category page (an important internal-link target) is one click away.
  // The four uploaded industrial parts have no legacy category column, so
  // they point directly to the canonical /en/products/custom-acrylic-parts.
  const isPartProduct = PART_PRODUCT_SLUGS.has(product.slug);
  const categoryEntry = Object.entries(catMap).find(
    ([, c]) => c.oldCats.includes(product.category)
  );
  const categorySlug = isPartProduct ? "custom-acrylic-parts" : categoryEntry?.[0];
  const categoryTitle = isPartProduct ? "Custom Acrylic Parts" : categoryEntry?.[1].title;
  const categoryHref = categorySlug ? `/en/products/${categorySlug}` : undefined;
  const bcSchema = generateBreadcrumbSchema([
    { name: "Home", url: SITE_URL },
    { name: "Products", url: `${SITE_URL}/en/products` },
    ...(categoryTitle && categoryHref
      ? [{ name: categoryTitle, url: `${SITE_URL}${categoryHref}` }]
      : []),
    { name: product.name, url: `${SITE_URL}${productPath(product.slug)}` },
  ]);

  const productSchema = generateProductSchema(
    product,
    galleryImages.length > 0 ? getImgUrl(galleryImages[0]) : undefined,
    categoryTitle,
    {
      name: product.h1 || product.seoTitle || product.name,
      description:
        PRODUCT_META_OVERRIDES[product.slug] ||
        product.metaDescription ||
        product.description,
    }
  );

  const settings = await getSettings();

  // The category copy. Every block below used to be the same text on all 116
  // product pages; it is now written per category, so a reader on a bonded
  // box is told about bonded boxes and a reader on a trophy is told about
  // trophies. A category profile is shared by at most 30 of the 116 pages,
  // which is below the 50% threshold at which shared copy counts as
  // boilerplate.
  const blocks = getCategoryBlocks(product.category);
  const profile = getCategoryProfile(product.category);
  // Headings are title case ("How We Manage Production of Acrylic Display Stands"); the
  // profile label is stored lower case because it is also used mid-sentence.
  const label = profile.label
    .split(" ")
    .map((w) => (w === "and" ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");

  // What this category needs before it can be quoted, shown above the spec
  // fields. The three inputs come from the category profile; the wording
  // around them is kept under eight words so it does not itself become
  // shared text across the catalogue.
  const quoteHint = `For ${profile.label}, three things save a round of questions: ${profile.quoteInputs
    .map((q, i) => (i === profile.quoteInputs.length - 1 ? `and ${q}` : q))
    .join("; ")}.`;

  // Quick specs shown beside the gallery: product-specific values first, then
  // the supply policy so MOQ and lead time never contradict the homepage.
  const quickSpecs = [
    { label: "Material", value: product.specs.find(s => s.label.toLowerCase().includes("material"))?.value },
    { label: "Thickness", value: product.specs.find(s => s.label.toLowerCase().includes("thickness"))?.value },
    { label: "Finish", value: product.specs.find(s => s.label.toLowerCase().includes("finish"))?.value },
    { label: "Minimum Order", value: SUPPLY_POLICY.moq.full },
    { label: "Lead Time", value: SUPPLY_POLICY.leadTime.full },
    { label: "Sample Fee", value: SUPPLY_POLICY.sample.full },
  ].filter((s) => s.value);

  return (
    <>
      <SchemaOrg data={[bcSchema, productSchema]} />

      <Container className="py-8 lg:py-12">
        <Breadcrumb
          items={[
            { label: "Home", href: "/en" },
            { label: "Products", href: "/en/products" },
            ...(categoryTitle && categoryHref
              ? [{ label: categoryTitle, href: categoryHref }]
              : []),
            { label: product.name },
          ]}
        />
        {isPartProduct && (
          <Link href="/en/products/custom-acrylic-parts" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
            Back to Custom Acrylic Parts
          </Link>
        )}
        <h1 className="mt-4 text-3xl font-bold text-[#0F2744] sm:text-4xl">{pickSeoH1(`/en/products/${slug}`, product.h1 || product.name, seo)}</h1>
        <p className="mt-2 text-sm text-gray-500 max-w-2xl">{pickSeoIntro(`/en/products/${slug}`, product.description, seo)}</p>

        {/* ═══════ EXISTING GALLERY + SPECS — UNCHANGED ═══════ */}
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          {/* Left: Scrollable Gallery */}
          <div>
            <ProductGallery images={
              galleryImages.filter(i => getImgUrl(i)).map(img => {
                const src = getImgUrl(img);
                const override = product.imageAltOverride?.[src];
                return {
                  src,
                  alt: override || getImgAlt(img, `${product.name}`),
                  title: typeof img === "object" && "title" in img ? (img as ProductImage).title : "",
                };
              })
            } />
            {/* Verifiable facts rather than unverifiable trust words. */}
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-gray-600">
              {[
                { icon: "📦", label: SUPPLY_POLICY.moq.chip },
                { icon: "⚡", label: SUPPLY_POLICY.leadTime.chip },
                { icon: "🔬", label: SUPPLY_POLICY.material.chip },
                { icon: "🏅", label: SUPPLY_POLICY.certification.chip },
              ].map((h) => (
                <span key={h.label} className="flex items-center gap-1.5">
                  <span aria-hidden="true">{h.icon}</span>
                  {h.label}
                </span>
              ))}
            </div>
          </div>

          {/* Right: Quick Specifications */}
          <div>
            <h2 className="text-lg font-semibold text-[#0F2744] mb-4">Quick Specifications</h2>
            <div className="divide-y divide-gray-200 border-y border-gray-200">
              {quickSpecs.map((s) => (
                <div key={s.label} className="flex justify-between gap-4 py-3 text-sm">
                  <span className="text-gray-500 shrink-0">{s.label}</span>
                  <span className="font-medium text-[#0F2744] text-right">{s.value}</span>
                </div>
              ))}
            </div>
            {/* Anchors into the on-page enquiry form — the product context is
                carried by the form itself, so nothing is lost on the way. */}
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <a href="#product-inquiry" className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1a3a5c] transition-colors shadow-sm">Get My Quote<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></a>
              <a href="#specify-requirements" className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#0F2744] bg-white px-5 py-3 text-sm font-semibold text-[#0F2744] hover:bg-blue-50 transition-colors"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg>Specify Requirements</a>
            </div>
            <Link href="/en/quote" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700 transition-colors">Estimate the price first with our calculator<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></Link>
            <p className="mt-4 text-xs text-gray-500 leading-relaxed">
              {SUPPLY_POLICY.quote.full}. {SUPPLY_POLICY.sample.full}.
            </p>
          </div>
        </div>
        {/* ═══════ END GALLERY + QUICK SPECS ═══════ */}

        {/* ═══════ SPEC SELECTOR + IN-PAGE ENQUIRY FORM ═══════ */}
        <ProductInquiry
          productName={product.name}
          productSlug={product.slug}
          options={await getProductSpecOptions(product.slug)}
          quoteHint={quoteHint}
        />

        {/* ═══════ CONTENT SECTIONS ═══════ */}
        <EditableBody path={`/en/products/${product.slug}`}>
        <ProductSEOIntro product={product} />
        <ProductSpecsTable
          specs={product.specs}
          productName={product.name}
          fallbacks={blocks.specFallbacks}
        />
        <ProductCustomization product={product} />
        <ProductApplications product={product} />
        <HowToOrder
          productName={product.name}
          steps={blocks.orderSteps}
          minimum={blocks.orderMinimum}
          complete={blocks.orderComplete}
        />
        <ComplianceBlock
          certNumber={settings.isoCertNumber}
          certValidUntil={settings.isoCertValidUntil}
          items={blocks.complianceItems}
          heading={`Quality & Compliance for ${label}`}
          intro={`What our ISO 9001:2015 quality management system covers for ${profile.label}, and what it does not.`}
        />
        <ProductFeatures
          product={product}
          settings={settings}
          tiles={blocks.whyTiles}
          heading={`Why Buyers Choose Us for ${label}`}
          intro={profile.summary}
        />
        <ProductManufacturing
          steps={blocks.processSteps}
          heading={`How We Manage Production of ${label}`}
        />
        <ProductFAQ product={product} />
        </EditableBody>
        <ProductRelated current={product} allProducts={allProducts} />
        {/* ═══════ END CONTENT SECTIONS ═══════ */}

      </Container>
    </>
  );
}
