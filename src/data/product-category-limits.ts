import type { ProductCategory } from "@/lib/types";

/**
 * The four things that are true of acrylic on every product page — and the
 * reason they are written nine different ways.
 *
 * SEO-RULES §6.1 requires every product page to say what the material is not
 * suitable for: it crazes under alcohol and solvents, it has a UV ceiling,
 * it is not automatically food-grade, and flame polishing is limited by
 * thickness and geometry. Those four facts were a single block of copy
 * repeated on all 116 product pages, which made "Applications & Limitations"
 * the third-largest source of duplicated text on the site (132 shared
 * shingles per page, measured 2026-12-09).
 *
 * The facts do not change by category. What changes is where the damage
 * shows up and what the buyer should do about it: on a bonded box the
 * crazing appears at the joint first, on a sign it appears around the print,
 * on a machine guard it is a cleaning-regime question, on a trophy it lands
 * on the polished face. A buyer reading the generic version learns that
 * acrylic has limits; a buyer reading the category version learns which
 * limit applies to the thing they are buying.
 *
 * Product-specific limits from `src/data/product-content/` are shown first,
 * above these.
 */
export type CategoryLimit = { title: string; detail: string };

const BASE_LIMITS: Omit<Record<ProductCategory, CategoryLimit[]>, "acrylic-keychains"> = {
  "acrylic-displays": [
    {
      title: "Cleaners on a display face",
      detail:
        "Acrylic crazes — develops fine surface cracks — under isopropyl alcohol, solvents and some household cleaners. On a display the damage shows first where the sheet is polished, so clean with mild soap and water on a soft cloth, and keep alcohol wipes away from the fixture.",
    },
    {
      title: "Sunlight through a display window",
      detail:
        "A fixture in a sunny window sits in continuous UV exposure, which shortens the life of the sheet. Specify a UV-stabilised grade for anything that stands in daylight, and tell us the exposure so the grade is named on the quotation.",
    },
    {
      title: "Food contact",
      detail:
        "A display stand is not a food-contact part. Where a fixture sits in a food-service area and food or drink touches it, specify a food-contact-compliant grade or a separate insert rather than assuming the clear sheet is suitable.",
    },
    {
      title: "Flame-polished edges on small tiers",
      detail:
        "Flame polishing is limited by thickness and geometry — tight radii and acute corners on a stepped riser can distort or crack. We will advise on the edge finish for your geometry; diamond polishing is the alternative where the edge has to stay crisp.",
    },
  ],

  "acrylic-boxes": [
    {
      title: "Solvents at the joint",
      detail:
        "A bonded box is as sensitive to chemicals as the sheet itself: alcohol, solvents and some cleaners craze PMMA, and the damage appears at the joint first because the joint is under stress. Clean with mild soap and water, and keep alcohol-based cleaners away from the bond.",
    },
    {
      title: "Sunlight and the lid",
      detail:
        "Continuous UV exposure shortens the life of acrylic, and a box in a sunny window discolours before one in a cupboard. For long-term window or outdoor use, specify a UV-stabilised grade and confirm the exposure with us before the order.",
    },
    {
      title: "Food contact",
      detail:
        "Acrylic is not automatically food-grade. A box that will hold food or sweets has to be specified as a food-contact-compliant grade, and we will not assume it from the panel colour or the finish.",
    },
    {
      title: "Flame-polished edges on a bonded box",
      detail:
        "Flame polishing is limited by thickness and geometry, and on a presentation case the edge is seen close up. Tight radii and acute corners can distort or crack, so we will advise on the finish for your geometry — diamond polishing is the usual answer on a case that is handled.",
    },
  ],

  "acrylic-signage": [
    {
      title: "Cleaners on a printed face",
      detail:
        "Alcohol, solvents and some household cleaners craze acrylic, and on a sign the crazing shows around the print rather than on it. Clean with mild soap and water on a soft cloth, and do not use alcohol wipes on a printed or engraved panel.",
    },
    {
      title: "Daylight and uneven yellowing",
      detail:
        "A sign in daylight is in continuous UV exposure. Standard grades yellow over time and the discolouration is uneven, so a panel that looked uniform on day one does not later. Specify a UV-stabilised grade for outdoor use and we will name it on the quotation.",
    },
    {
      title: "Food contact",
      detail:
        "Signage is not a food-contact part, but a menu holder or counter sign in a food-service area is handled near food. If the panel will touch food or drink, specify a food-contact-compliant grade so we quote the correct sheet.",
    },
    {
      title: "Flame-polished edges on cut lettering",
      detail:
        "Flame polishing is limited by thickness and geometry, and the acute corners of cut lettering are the hardest case — they can distort or crack. We will advise on the edge finish for your geometry, and laser-cut lettering often reads better left as cut.",
    },
  ],

  "acrylic-home-office": [
    {
      title: "Cleaners on a tray",
      detail:
        "Acrylic crazes — develops fine surface cracks — under isopropyl alcohol, solvents and some household cleaners. A tray that is wiped every day is the most exposed case, so use mild soap and water on a soft cloth and check your detergent before it becomes a habit.",
    },
    {
      title: "Sunlight on a shelf",
      detail:
        "Continuous UV exposure shortens the life of acrylic. A shelf on a sunlit wall discolours faster than one on an interior wall, so for long-term use near a window specify a UV-stabilised grade and confirm the exposure with us.",
    },
    {
      title: "Food contact on trays",
      detail:
        "Acrylic is not automatically food-grade. A tray that will hold food or drink has to be specified as a food-contact-compliant grade, and a coloured sheet is not automatically a food-contact sheet.",
    },
    {
      title: "Flame-polished edges on thin sheet",
      detail:
        "Flame polishing is limited by thickness and geometry — tight radii and acute corners can distort or crack. A 3 mm tray edge is flame polished as standard; where the edge is handled every day or the corner is tight, we will advise a different finish.",
    },
  ],

  "acrylic-protective": [
    {
      title: "Cleaning a guard",
      detail:
        "Alcohol, solvents and some cleaning agents craze acrylic, and a machine guard is cleaned often enough for that to matter. Confirm the cleaning regime with us before the panel is made: mild soap and water is safe, and a matte finish hides the marks that polished sheet shows.",
    },
    {
      title: "Sunlight on an inspection window",
      detail:
        "Continuous UV exposure shortens the life of acrylic, and a panel in a sunlit bay yellows faster than one indoors. For long-term outdoor use, specify a UV-stabilised grade and confirm the exposure profile with our engineers.",
    },
    {
      title: "Food contact",
      detail:
        "A guard or screen is not a food-contact part. Where a panel sits in a food-processing area and will touch food or drink, specify a food-contact-compliant grade so we quote the correct sheet.",
    },
    {
      title: "Flame-polished edges near hands",
      detail:
        "Flame polishing is limited by thickness and geometry — tight radii and acute corners can distort or crack. Where a hand reaches the panel the edge is usually radiused or rounded instead, and we will advise on the finish for your geometry.",
    },
  ],

  "acrylic-furniture": [
    {
      title: "Cleaners on a table top",
      detail:
        "Acrylic crazes — develops fine surface cracks — under isopropyl alcohol, solvents and some household cleaners. A table top sees both, so clean with mild soap and water on a soft cloth, and keep alcohol-based cleaners and abrasive pads away from the surface.",
    },
    {
      title: "Sunlight on a clear piece",
      detail:
        "Continuous UV exposure shortens the life of acrylic, and a piece beside a window yellows faster than one in the middle of a room. For long-term use in daylight, specify a UV-stabilised grade and confirm the exposure with us.",
    },
    {
      title: "Food contact",
      detail:
        "Acrylic is not automatically food-grade. A table top or tray that will touch food or drink has to be specified as a food-contact-compliant grade rather than assumed from the clear finish.",
    },
    {
      title: "Flame-polished edges on thick panels",
      detail:
        "Flame polishing is limited by thickness and geometry, and furniture is where the edge is read at arm's length. Tight radii and acute corners can distort or crack; diamond polishing is the usual finish on a visible furniture edge, and we will advise for your geometry.",
    },
  ],

  "acrylic-trophies": [
    {
      title: "Cleaners on an engraved face",
      detail:
        "Alcohol, solvents and some household cleaners craze acrylic, and on a trophy the damage lands on the polished face that gets looked at most. Clean with mild soap and water on a soft cloth, and keep alcohol-based cleaners away from the engraving.",
    },
    {
      title: "Sunlight in a display case",
      detail:
        "Continuous UV exposure shortens the life of acrylic. A trophy in a sunlit display case yellows faster than one in a closed cabinet, so for long-term display in daylight specify a UV-stabilised grade.",
    },
    {
      title: "Food contact",
      detail:
        "A trophy is not a food-contact part. If an award is going to be used as a vessel or a serving piece, say so before the order — food contact needs a food-contact-compliant grade, and we will quote the correct sheet.",
    },
    {
      title: "Flame-polished edges on a thick body",
      detail:
        "Flame polishing is limited by thickness and geometry — tight radii and acute corners can distort or crack. On a trophy body the edge is the part that is looked at most closely, so it is diamond polished rather than flame polished, and we will advise for your geometry.",
    },
  ],

  "acrylic-accessories": [
    {
      title: "Cleaners on small parts",
      detail:
        "Acrylic crazes — develops fine surface cracks — under isopropyl alcohol, solvents and some household cleaners. Small parts are handled and wiped more often than large ones, so clean with mild soap and water on a soft cloth.",
    },
    {
      title: "Sunlight on a counter piece",
      detail:
        "Continuous UV exposure shortens the life of acrylic. An accessory on a sunny counter discolours faster than one in a drawer, so for long-term use in daylight specify a UV-stabilised grade.",
    },
    {
      title: "Food contact",
      detail:
        "Acrylic is not automatically food-grade. An accessory that will touch food or drink — a coaster, a serving piece, a candy scoop — has to be specified as a food-contact-compliant grade.",
    },
    {
      title: "Flame-polished edges on thin sheet",
      detail:
        "Flame polishing is limited by thickness and geometry, and on a 2 mm edge it costs more in setup than it adds. Tight radii and acute corners can distort or crack, so small parts are flame polished, and we advise a different finish where the geometry needs it.",
    },
  ],

  "custom-acrylic": [
    {
      title: "Chemical exposure",
      detail:
        "Acrylic crazes — develops fine surface cracks — under isopropyl alcohol, solvents and some cleaning agents. If the part will be cleaned with anything stronger than mild soap and water, tell us before the material is chosen: the grade and the finish both change.",
    },
    {
      title: "Prolonged direct sunlight",
      detail:
        "Continuous outdoor UV exposure shortens the life of acrylic. For a part that lives outdoors, specify a UV-stabilised grade and confirm the exposure profile with our engineers before the drawing is fixed.",
    },
    {
      title: "Food contact",
      detail:
        "Acrylic is not automatically food-grade. If the part will touch food or beverages, specify a food-contact-compliant grade so we quote the correct sheet rather than a general-purpose one.",
    },
    {
      title: "Flame-polished edges",
      detail:
        "Flame polishing is limited by thickness and geometry — tight radii and acute corners can distort or crack. We will advise on the right edge finish for your geometry, and where the edge is functional we would have it machined and diamond polished instead.",
    },
  ],
};

/** Used when a product carries a category we have not profiled. */
export const FALLBACK_LIMITS: CategoryLimit[] = [
  {
    title: "Chemical exposure",
    detail:
      "Acrylic can craze (develop fine surface cracks) when exposed to alcohol, solvents, or certain cleaning agents. Avoid prolonged contact with isopropyl alcohol and household cleaners.",
  },
  {
    title: "Prolonged direct sunlight",
    detail:
      "Continuous outdoor UV exposure shortens the life of acrylic. For long-term outdoor use, specify UV-stabilised grades and confirm the exposure profile with our engineers.",
  },
  {
    title: "Food contact",
    detail:
      "Acrylic is not automatically food-grade. If the product will touch food or beverages, specify a food-contact-compliant grade so we can quote the correct sheet.",
  },
  {
    title: "Flame-polished edges",
    detail:
      "Flame polishing is limited by thickness and geometry — tight radii and acute corners can distort or crack. We will advise on the right edge finish for your geometry.",
  },
];

export const CATEGORY_LIMITS: Record<ProductCategory, CategoryLimit[]> = {
  ...BASE_LIMITS,
  // Keychains share the small-part accessory limitations.
  "acrylic-keychains": BASE_LIMITS["acrylic-accessories"],
};
