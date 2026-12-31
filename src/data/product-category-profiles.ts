import type { ProductCategory } from "@/lib/types";

/**
 * Per-category technical profile.
 *
 * Why this exists: the product pages shared seven blocks of copy that were
 * byte-identical on all 116 pages — "Why Choose Us", "Our Manufacturing
 * Process", "Quality & Compliance", "How to Order", the three company-wide
 * FAQs, the technical-specification fallbacks and the enquiry intro.
 * Measured 2026-12-08, those blocks accounted for 772 of the 1,484 shared
 * shingles on a product page (52% of the page's boilerplate share).
 *
 * The fix is not to delete the blocks — they are what makes a product page
 * sell. It is to stop them saying the same thing 116 times. Everything a
 * category genuinely shares (which processes make it, what thickness it
 * runs at, what buyers get wrong, what to send for a quote) lives here, and
 * `src/lib/product-blocks.ts` composes it with each product's own record.
 *
 * A category profile is shared by at most 30 of the 116 product pages, which
 * is below the 50% threshold at which shared copy counts as boilerplate —
 * so category-level specificity is enough to break the duplication, and
 * product-level detail is added on top where it is free.
 *
 * The facts are drawn from the site's own manufacturing and materials pages
 * (`/en/manufacturing`, `/en/materials`) and from the category copy in
 * `src/app/[locale]/products/[slug]/page.tsx`.
 */
export type CategoryProfile = {
  /** Lowercase phrase used mid-sentence: "acrylic display stands". */
  label: string;
  /** What this category is, in one sentence. */
  summary: string;
  /** Material normally specified, with the reason for that choice. */
  material: string;
  /** Thickness range this category normally runs at. */
  thickness: string;
  /** The tolerance that matters here, and why it matters. */
  tolerance: string;
  /** Edge finish normally used, and when it is upgraded. */
  edge: string;
  /** The decision buyers most often get wrong. */
  keyDecision: string;
  /** The processes that actually produce this category. */
  processes: string[];
  /** What to send so the quotation is accurate first time. */
  quoteInputs: string[];
  /** What has to be stated beyond the dimensions. */
  mustSpecify: string;
  /** Compliance facts specific to this category. */
  compliance: { label: string; value: string }[];
  /** Questions that replace the three company-wide ones. */
  faqs: { q: string; a: string }[];
};

const BASE_PROFILES: Omit<Record<ProductCategory, CategoryProfile>, "acrylic-keychains"> = {
  "acrylic-displays": {
    label: "acrylic display stands",
    summary:
      "Counter, case and window fixtures — tiered risers, product trays, showcases and branded display furniture, cut to the footprint of the product they hold.",
    material:
      "cell-cast PMMA where the part is seen through, extruded PMMA for volume runs where it is not",
    thickness: "3–12 mm",
    tolerance:
      "±0.2 mm on machined features — tier heights and slot widths have to stay consistent across a run so one display fits every shelf it is meant to",
    edge:
      "flame polished as standard; diamond polished where the edge is close to the product and has to disappear against the sheet",
    keyDecision:
      "thickness and tier geometry rather than finish — a thin panel that looks right can deflect under the load it is asked to carry",
    processes: ["laser cutting", "CNC routing", "flame polishing", "solvent bonding"],
    quoteInputs: [
      "the footprint the product has to sit on",
      "the tier count and step heights",
      "whether the fixture is fixed to a shelf or free-standing",
    ],
    mustSpecify: "the load the fixture carries and the fixings it uses",
    compliance: [
      {
        label: "Retail display suitability",
        value:
          "Display parts are non-structural and non-food-contact. Where a fixture sits in a food-service area, specify a food-contact grade or a separate insert.",
      },
      {
        label: "Brand marking",
        value:
          "UV printing on clear sheet needs a white underbase, which slightly changes the tone of the panel. Laser engraving gives a monochrome frosted mark with no ink.",
      },
    ],
    faqs: [
      {
        q: "How do you decide the tier height on a stepped riser?",
        a: "From the product it holds, not from the panel. Send the height and diameter of what sits on each step and we set the steps so the product is visible from standing eye level rather than from directly above. Below roughly 40 mm a step is hidden by the product in front of it.",
      },
      {
        q: "Can a display be made so the product does not move on it?",
        a: "Yes, and it is usually a hole or a rebate rather than adhesive. The hole or rebate is drilled or routed to the product's own footprint, which is why we ask for the product dimensions rather than only the panel size. Silicone feet are an alternative when the product itself changes.",
      },
      {
        q: "What is the difference between a flame polished and a diamond polished edge on a display?",
        a: "Flame polishing is faster and gives a clean glossy edge. Diamond polishing takes longer and gives an edge that reads as glass, which matters when the panel is viewed edge-on at close range. Neither changes how the part behaves structurally — only thickness does.",
      },
    ],
  },

  "acrylic-boxes": {
    label: "acrylic boxes",
    summary:
      "Presentation cases, storage trays, gift packaging and donation boxes — panels that are cut, polished and then bonded into a rigid assembly.",
    material:
      "cell-cast PMMA for display cases where the panel is seen edge-on, extruded PMMA for packaging runs",
    thickness: "2–10 mm",
    tolerance:
      "±0.1 mm on the cut profile and ±0.2 mm on machined features — a flood joint only stays flat if the panels are the same size",
    edge:
      "diamond polished on presentation cases, flame polished on packaging where the edge is handled rather than looked at",
    keyDecision:
      "wall thickness against panel size — above about 8 mm a solvent-bonded flat panel can bow as the joint cures, and below 3 mm the panels flex",
    processes: ["laser cutting", "flame polishing", "solvent bonding", "assembly"],
    quoteInputs: [
      "the internal dimensions the product has to fit",
      "whether the box is hinged, a lid-and-base, or a four-panel tray",
      "whether an insert or foam tray is needed",
    ],
    mustSpecify:
      "the internal dimensions and whether the assembly is bonded, hinged or screwed",
    compliance: [
      {
        label: "Food contact",
        value:
          "Standard PMMA is not food-contact certified. A box intended for food service has to be specified as food-contact grade, and we will not assume it from the panel colour.",
      },
      {
        label: "Bonded joints",
        value:
          "A solvent bond is a joint, and a joint has a service life. We use a flood joint on large panels and a V-groove where the joint is under load, and we will tell you which side of that decision your drawing falls on.",
      },
    ],
    faqs: [
      {
        q: "What wall thickness should a bonded acrylic box have?",
        a: "For a box under about 200 mm across, 3–5 mm is the usual range. Above roughly 8 mm, bonding a large flat panel becomes slow and the joint can bow while the solvent cures, so we would specify a thicker machined base with thinner bonded walls instead. The right answer depends on the panel size, not only on the wall.",
      },
      {
        q: "How do you stop a lid rattling on a box?",
        a: "With a rebate rather than a clearance. A machined ledge around the top of the base locates the lid and takes the load; a friction fit depends on the humidity where the box ends up. We have the rebate machined on a CNC router once the drawing fixes the dimensions.",
      },
      {
        q: "Can you fit a foam insert so the product does not move?",
        a: "Yes, and we would rather do it than have the product rattle. An insert is cut to the product's own footprint, so it changes when the product changes. For retail packaging that has to survive a courier, the insert is usually the part that decides whether the box arrives intact.",
      },
    ],
  },

  "acrylic-signage": {
    label: "acrylic signage",
    summary:
      "Logo panels, wayfinding, room numbers and directional signs — graphic parts where the print is the message and the grade is the decision.",
    material:
      "UV-stabilised PMMA for anything in daylight; clear, frosted or tinted sheet chosen for how the panel has to read at a distance",
    thickness: "1–25 mm",
    tolerance:
      "±0.2 mm on cut-outs and fixings — a sign that mounts true depends on the holes being in the right place, not the outline",
    edge:
      "polished on the visible edges of a logo panel; left as cut where the edge is hidden against a wall",
    keyDecision:
      "material grade and fixing method, both of which are decided before the artwork is set",
    processes: ["laser cutting", "UV printing", "laser engraving", "CNC routing"],
    quoteInputs: [
      "the artwork as a vector file, or the text and dimensions to set",
      "the fixing method and the substrate it attaches to",
      "whether the sign is seen from one side or from both",
    ],
    mustSpecify:
      "the substrate and the fixing, and whether the sign is indoor or outdoor",
    compliance: [
      {
        label: "Outdoor use",
        value:
          "Standard PMMA blocks most UV but the sheet itself yellows under prolonged exposure. Anything in daylight is specified as a UV-stabilised grade, and we say so on the quotation rather than leaving it to be discovered.",
      },
      {
        label: "Signage is not structural",
        value:
          "Acrylic signage is a panel, not a fixing system. A large panel needs more than two screws at the corners, and a through-bolted safety sign is a different part from an adhesive-mounted logo panel.",
      },
    ],
    faqs: [
      {
        q: "Will a standard acrylic sign yellow outdoors?",
        a: "Over time, yes. The print stays crisp while the sheet discolours unevenly around it, which is the worst-looking failure mode rather than a clean fade. We specify a UV-stabilised grade for daylight signage, and the grade is stated on the quotation so it can be checked on delivery.",
      },
      {
        q: "UV printing or laser engraving — which looks better?",
        a: "UV printing allows full colour and photographs but needs a white underbase on clear sheet, which slightly changes the tone of the panel. Laser engraving gives a monochrome frosted mark that reads as part of the surface and never cracks or peels. For a single-colour logo, engraving usually looks better.",
      },
      {
        q: "How do you fix an acrylic sign to a wall?",
        a: "It depends on the substrate. Standoff fixings leave a shadow gap and suit a logo wall; adhesive suits a flat panel; through-bolting suits safety signage and anything carrying load. Tell us what it is fixed to — drywall, timber, steel, glass — because that changes both the fixing and the edge detail.",
      },
    ],
  },

  "acrylic-home-office": {
    label: "acrylic trays and shelves",
    summary:
      "Cut-to-size trays, risers, wall shelves and desk accessories — the workhorse parts of a display programme, where thickness and load decide the outcome.",
    material:
      "cast or extruded PMMA chosen on span and load rather than on optics, because these parts are rarely seen through",
    thickness: "3–12 mm",
    tolerance:
      "±0.2 mm on machined features and fixings — a shelf that is drilled to a template rather than to the drawing will not line up",
    edge:
      "flame polished as standard; diamond polished on a tray where the edge is handled every day",
    keyDecision:
      "thickness against span — over about 600 mm a 5 mm panel visibly sags under load and a 10 mm panel does not",
    processes: ["laser cutting", "CNC routing", "flame polishing", "UV printing"],
    quoteInputs: [
      "the length, depth and thickness",
      "the load the shelf or tray has to carry",
      "the fixing points and the substrate",
    ],
    mustSpecify: "the load case and the span",
    compliance: [
      {
        label: "Load and span",
        value:
          "Acrylic is not a structural material. A shelf is specified against its span and its load, and where the span is long we will say a thicker panel or a support is needed rather than quote a panel that will bow.",
      },
      {
        label: "Food contact",
        value:
          "A tray that holds food is specified as a food-contact grade. Standard PMMA is not food-contact certified, and a coloured sheet is not automatically a food-contact sheet.",
      },
    ],
    faqs: [
      {
        q: "How thick should an acrylic shelf be?",
        a: "It depends on the span and the load. Over about 600 mm, a 5 mm panel visibly deflects under a modest load and a 10 mm panel does not. Send the span, the load and the fixing method and we will tell you whether the thickness you had in mind works, or whether the section needs to be deeper.",
      },
      {
        q: "Can a wall shelf be fixed to plasterboard?",
        a: "Yes, but the fixing has to be specified and the holes machined to suit it. We have the holes drilled to your substrate and hardware rather than shipping a sheet with a printed drill template, because a template is only as accurate as the person holding the drill.",
      },
      {
        q: "Are acrylic trays dishwasher safe?",
        a: "Not a concern for a dishwasher, but worth checking against your detergent — PMMA is attacked by aromatic solvents and some alcohol-based cleaners, and it scratches more easily than glass. A frosted or matte finish hides the scratches that clear polished sheet shows.",
      },
    ],
  },

  "acrylic-protective": {
    label: "acrylic protective products",
    summary:
      "Machine guards, inspection windows, equipment covers and safety screens — panels specified for impact, visibility and compliance rather than appearance.",
    material:
      "clear PMMA for visibility; where the panel has to resist impact rather than contain a splash, polycarbonate is usually the correct material and acrylic is not",
    thickness: "3–12 mm",
    tolerance:
      "±0.2 mm on machined cut-outs, hinges and fixings — a guard has to seat on the frame without a gap",
    edge:
      "flame polished on exposed edges, radiused or rounded where a hand reaches the panel",
    keyDecision:
      "the load case — acrylic is not a structural material and will not do the job steel does",
    processes: ["CNC routing", "laser cutting", "flame polishing", "assembly"],
    quoteInputs: [
      "the opening the panel has to cover",
      "what the panel has to survive or contain",
      "the frame or fixings it attaches to",
    ],
    mustSpecify: "the load case, the gap to the moving part, and the cleaning regime",
    compliance: [
      {
        label: "Impact versus containment",
        value:
          "Acrylic blocks most UV, which is why it is specified for museum and archive vitrines where glass would filter more of the spectrum. Where a panel has to resist impact rather than contain a splash, polycarbonate is usually the correct answer and acrylic is not.",
      },
      {
        label: "Cleanability",
        value:
          "Acrylic scratches more easily than glass and attracts dust through static. Where a panel is wiped down every day, a matte finish hides the marks that polished sheet shows.",
      },
    ],
    faqs: [
      {
        q: "Is acrylic suitable for a machine guard?",
        a: "It depends on what the guard has to contain. Acrylic gives visibility and is lighter than glass by roughly half for the same panel area, but it is not a structural material and it will not contain a heavy moving part. Tell us what the panel has to survive and we will specify accordingly.",
      },
      {
        q: "Acrylic or polycarbonate for an impact panel?",
        a: "Polycarbonate has a much higher impact strength, a lower surface hardness and a higher cost. Acrylic is the better choice where clarity and cleanability matter more than impact resistance, and it is the better choice again where the panel is in a museum vitrine that should not filter the spectrum.",
      },
      {
        q: "How close should a guard sit to the moving part?",
        a: "That is a decision for the machine designer rather than for us, but it changes the panel. A guard set close to the part needs a stiffer material and a thicker section, and a wider standoff lets a thinner panel do the job. We will have the panel built to the clearance you specify.",
      },
    ],
  },

  "acrylic-furniture": {
    label: "acrylic furniture",
    summary:
      "Tables, chairs, shelves and decorative pieces made to your dimensions — panels that have to carry load and resist creep over years.",
    material:
      "10–25 mm PMMA panels, bonded or mechanically fixed, because a bonded joint on a large panel takes the same stress as the panel itself",
    thickness: "10–25 mm",
    tolerance:
      "±0.2 mm on machined features and fixings — a leg set into a top has to be concentric or the piece rocks",
    edge:
      "diamond polished on visible edges, because furniture edges are read at arm's length and against skin",
    keyDecision:
      "span and section depth — acrylic is not as stiff as wood or steel at the same thickness",
    processes: ["CNC routing", "laser cutting", "diamond polishing", "solvent bonding"],
    quoteInputs: [
      "the overall dimensions and the span to be supported",
      "the floor or fixing point the piece stands on",
      "the load it has to take in use",
    ],
    mustSpecify: "the span, the load, and whether the piece is fixed or free-standing",
    compliance: [
      {
        label: "Creep and long-term loading",
        value:
          "A table top carrying a static load over years will creep. Where that matters, the section depth is specified up front and a mechanical fixing is used in place of a bonded joint.",
      },
      {
        label: "Joint design",
        value:
          "A screw hole drilled without a counterbore shows a crack ring under load, and a bonded joint on a panel that flexes eventually lets go at the corner. Both are solved in the drawing rather than on the bench.",
      },
    ],
    faqs: [
      {
        q: "Will an acrylic table top bow over time?",
        a: "Under a sustained static load, acrylic does creep, so a long span will deflect more in year two than it did on delivery. We would rather say so at quotation stage than have a top bow after it is installed. In practice it means a thicker panel or a supporting frame, and we will tell you which the drawing needs.",
      },
      {
        q: "How do you join acrylic furniture panels?",
        a: "Both ways, depending on the load. Solvent bonding gives a clean, invisible joint for panels that are not under structural load. A screwed joint with a counterbored hole and a metal insert takes the load and can be taken apart. For a large table top we usually specify a frame or a thicker panel rather than a joint carrying the span.",
      },
      {
        q: "Can you match an existing piece of acrylic furniture?",
        a: "Usually, if you can send the original or its drawings. We need the panel thickness, the grade and the edge finish, because two pieces of clear PMMA from different batches do not match perfectly in tint. A measurement and a photograph of the edge is usually enough to get close.",
      },
    ],
  },

  "acrylic-trophies": {
    label: "acrylic trophies and awards",
    summary:
      "Trophies, plaques and recognition awards — stacked components with a polished edge and an engraved or printed face.",
    material:
      "cell-cast PMMA for the polished body, since the edge is the part of a trophy that gets looked at most closely",
    thickness: "5–30 mm",
    tolerance:
      "±0.2 mm on the machined base and plate recesses, so the components stack without a visible gap",
    edge:
      "diamond polished — this is the category where diamond polishing earns its cost",
    keyDecision:
      "the edge and the engraving, because the engraving is what has to stay legible after a year of handling",
    processes: ["diamond polishing", "laser engraving", "UV printing", "CNC routing"],
    quoteInputs: [
      "the artwork as a vector file where possible",
      "the overall height and the base footprint",
      "the quantity, since a series repeats the same tooling",
    ],
    mustSpecify: "the artwork, the height, and whether the metal edging is in scope",
    compliance: [
      {
        label: "Engraving durability",
        value:
          "A laser-engraved mark on polished PMMA reads as a frosted version of the surface rather than an applied graphic, which is why it stays legible when the trophy is handled repeatedly.",
      },
      {
        label: "Metal edging",
        value:
          "The metal edge on a trophy is a separate part and a separate supplier. We can have the finished piece assembled for you or ship the acrylic components flat-packed with the fixings, and we say which before the order.",
      },
    ],
    faqs: [
      {
        q: "What is the difference between a printed and an engraved trophy?",
        a: "Engraving cuts into the surface, so the mark cannot peel, scratch off or discolour differently from the panel — it stays legible as a frosted version of the polished surface. Printing allows full colour and photographs, but on a clear face it needs a white underbase, and the two are visible side by side at close range.",
      },
      {
        q: "Can you reproduce a trophy we made last year?",
        a: "Yes, provided the dimensions and material grade are specified. Send the original if you still have it, or its drawings and a photograph of the edge. It is worth doing for a series where the recipients change each year but the trophy does not.",
      },
      {
        q: "Is the metal edging included?",
        a: "Not by default. The metal edge is a separate part from a separate supplier, so we can have the finished piece assembled or ship the acrylic parts flat-packed with the fixings. We confirm which applies before the order is placed rather than after delivery.",
      },
    ],
  },

  "acrylic-accessories": {
    label: "acrylic accessories",
    summary:
      "Keychains, stands, holders and organizers — small, simple profiles where the economics live in the batch rather than in the part.",
    material:
      "cast PMMA where the piece is small and seen close up, extruded for volume runs where colour and consistency matter more than optics",
    thickness: "2–8 mm",
    tolerance:
      "±0.1 mm on the cut profile — on a small part a 0.5 mm error is visible in the assembly",
    edge:
      "flame polished on small parts, where diamond polishing on a 2 mm edge costs more than it adds",
    keyDecision:
      "the branding method, because on a small part the marking is most of what the buyer sees",
    processes: ["laser cutting", "flame polishing", "UV printing", "laser engraving"],
    quoteInputs: [
      "the size of the finished piece",
      "the branding method and the artwork",
      "the batch quantity, which decides the printing setup",
    ],
    mustSpecify: "the quantity, because the printing method changes with it",
    compliance: [
      {
        label: "Volume economics",
        value:
          "On accessories the cost is in the batch: nesting the parts tightly on the sheet, keeping the setup to one operation and finishing the edges once. A one-piece order and a five-hundred-piece order are priced on different logic.",
      },
      {
        label: "Colour matching",
        value:
          "Because these are usually bought in colour-matched sets, we hold a specific tint across a batch rather than accepting whatever is in stock. Tinted and mirrored sheet is available in cast and extruded forms.",
      },
    ],
    faqs: [
      {
        q: "What is the minimum order for a custom acrylic accessory?",
        a: "One piece for a prototype. The economics only start to work when the parts nest tightly on the sheet and the setup is amortised, so the unit price falls sharply once you are past a few dozen. We quote the batch rather than a per-piece rate that assumes a large run.",
      },
      {
        q: "Can you match a colour we already use?",
        a: "Yes — give us a Pantone reference and we hold a specific tint across the batch rather than accepting whatever is in stock. The match will be closer in cast than in extruded sheet, and closer on a large flat panel than on a small curved one.",
      },
      {
        q: "Is laser engraving better than printing for a small item?",
        a: "On a small part, usually. Engraving needs no ink and no white underbase, and the mark reads as part of the material. Printing allows full colour, and becomes the cheaper option above a few hundred pieces because the setup can be amortised.",
      },
    ],
  },

  "custom-acrylic": {
    label: "fully custom acrylic parts",
    summary:
      "Parts that do not fit a catalogue item — new products, machine components, bespoke enclosures and prototypes, taken from a drawing or an idea.",
    material:
      "chosen against the function rather than the appearance, and reviewed with your drawing before anything is cut",
    thickness: "1–35 mm",
    tolerance:
      "±0.1 mm laser, ±0.2 mm on machined features — on a one-off part the tolerance is set by the assembly it has to fit into",
    edge:
      "specified per part; diamond polishing where the edge is functional or seen at close range, flame polished where it is neither",
    keyDecision:
      "the prototype, because a design that works on screen often fails at the joint or the fixings",
    processes: [
      "laser cutting",
      "CNC routing",
      "diamond polishing",
      "UV printing",
      "solvent bonding",
      "assembly",
    ],
    quoteInputs: [
      "the drawing, or the sketch plus the dimensions you have",
      "what the part has to do, not just its size",
      "the assembly it fits into and any existing parts it must mate with",
    ],
    mustSpecify: "the function, the assembly, and the tolerance that matters",
    compliance: [
      {
        label: "One supplier, one drawing",
        value:
          "Everything downstream is managed by us: cutting, machining, polishing, printing, bonding, assembly and export packaging. A part that is machined, then bonded to another part, then printed crosses several workshops; we manage the hand-offs and inspect between them, so you deal with one team.",
      },
      {
        label: "Prototyping before production",
        value:
          "Prototypes are where the real engineering happens. A design that works on screen often fails at the joint, at the fixings, or where two machined features have to line up — and finding that out on a prototype costs a fraction of finding it out on a production run.",
      },
    ],
    faqs: [
      {
        q: "What do you need from me to start a fully custom part?",
        a: "A drawing is ideal but not required. A sketch with the dimensions you are confident about, a description of what the part has to do, and the assembly it has to fit into are enough for us to come back with a specification and a price. The first deliverable on custom work is usually a prototype.",
      },
      {
        q: "Do I need a prototype before ordering production?",
        a: "For anything with a joint, a fixing, or two features that have to line up, yes. A prototype costs a fraction of a production run and it is where the design gets corrected. For a simple flat profile cut to size, the drawing review usually replaces it.",
      },
      {
        q: "Can you take over a part another supplier failed on?",
        a: "Often, and the first step is to look at what went wrong rather than to have it cut again. A part that failed in assembly, at the bond, or at a tolerance is usually a drawing problem rather than a machine problem, and we will say which we think it is before quoting.",
      },
    ],
  },
};

/** A safe fallback for a category we have not profiled. */
export const FALLBACK_PROFILE: CategoryProfile = {
  label: "custom acrylic parts",
  summary:
    "Acrylic parts made to your drawing, size and finish by specialist workshops, inspected by us before shipment.",
  material: "cast or extruded PMMA chosen against the function",
  thickness: "1–35 mm",
  tolerance:
    "±0.1 mm on laser cutting and ±0.2 mm on machined features, set against the assembly the part has to fit",
  edge:
    "diamond polished where the edge is functional or seen close up, flame polished where it is neither",
  keyDecision: "the function, and the tolerance the assembly needs",
  processes: ["laser cutting", "CNC routing", "polishing", "bonding"],
  quoteInputs: [
    "the drawing, or the dimensions you have",
    "what the part has to do",
    "the assembly it fits into",
  ],
  mustSpecify: "the function and the tolerance that matters",
  compliance: [
    {
      label: "Production management",
      value:
        "Cutting, machining, polishing, printing, bonding and assembly are carried out by specialist workshops we assign, and we inspect against the drawing, so the tolerance on the drawing is the tolerance we check for.",
    },
  ],
  faqs: [],
};

export const CATEGORY_PROFILES: Record<ProductCategory, CategoryProfile> = {
  ...BASE_PROFILES,
  // Keychains are small branded accessories; share the accessory profile until
  // a dedicated keychain product spec profile is written.
  "acrylic-keychains": BASE_PROFILES["acrylic-accessories"],
};
