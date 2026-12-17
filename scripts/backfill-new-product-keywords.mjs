#!/usr/bin/env node
/**
 * Backfill SEO keyword fields for the 19 newly-listed products from the
 * "亚克力盒子" folder. Follows the same convention as the existing catalog:
 *   - primary_keyword: single core B2B keyword phrase
 *   - secondary_keywords: 4 closely-related keyword variants
 *   - long_tail_keywords: 5 long-tail phrases with manufacturer/wholesale/
 *     supplier USA/bulk/oem modifiers
 *   - search_intent: "Transactional"
 *   - target_customer: buyer personas
 *   - main_application: primary use case
 *
 * Modes:
 *   node scripts/backfill-new-product-keywords.mjs check  -> dry run
 *   node scripts/backfill-new-product-keywords.mjs apply  -> PATCH the fields
 */
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    }),
);
const BASE = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!BASE || !KEY) throw new Error("Missing SUPABASE_URL or SERVICE_ROLE_KEY");
const HEADERS = {
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
  "Content-Type": "application/json",
  Prefer: "return=minimal",
};

// slug -> keyword fields
const KW = {
  "acrylic-watch-display-stand": {
    primary_keyword: "acrylic watch display stand",
    secondary_keywords: [
      "clear acrylic watch display holder",
      "transparent watch showcase stand",
      "custom watch display cradle",
      "retail watch display stand",
    ],
    long_tail_keywords: [
      "custom acrylic watch display stand manufacturer",
      "clear acrylic watch display holder wholesale",
      "transparent watch showcase stand supplier USA",
      "acrylic watch display cradle bulk order",
      "oem acrylic watch display stand for retail",
    ],
    search_intent: "Transactional",
    target_customer: "Watch retailers, jewelers, trade show exhibitors, display fixture buyers",
    main_application: "Wristwatch display and retail merchandising",
  },
  "acrylic-award-brushed-metal-base": {
    primary_keyword: "acrylic award with metal base",
    secondary_keywords: [
      "custom acrylic trophy",
      "crystal cut acrylic award",
      "personalized acrylic award plaque",
      "corporate recognition trophy",
    ],
    long_tail_keywords: [
      "custom acrylic award trophy manufacturer",
      "personalized acrylic award with brushed metal base wholesale",
      "crystal cut acrylic trophy supplier USA",
      "corporate recognition acrylic award bulk",
      "oem acrylic award trophy for ceremonies",
    ],
    search_intent: "Transactional",
    target_customer: "Corporate events, sports clubs, award distributors, HR recognition buyers",
    main_application: "Awards, trophies and corporate recognition",
  },
  "acrylic-led-display-tower": {
    primary_keyword: "acrylic LED display tower",
    secondary_keywords: [
      "illuminated acrylic showcase",
      "cylindrical acrylic display tower",
      "acrylic light-up display stand",
      "rotating acrylic display showcase",
    ],
    long_tail_keywords: [
      "custom acrylic LED display tower manufacturer",
      "illuminated acrylic showcase wholesale",
      "cylindrical acrylic light-up display supplier USA",
      "acrylic LED display tower bulk order",
      "oem illuminated acrylic showcase for retail",
    ],
    search_intent: "Transactional",
    target_customer: "Retailers, exhibition organizers, product launch brands, visual merchandisers",
    main_application: "Illuminated product showcase and retail display",
  },
  "acrylic-3d-letter-sign": {
    primary_keyword: "acrylic 3D letter sign",
    secondary_keywords: [
      "dimensional acrylic letter sign",
      "custom acrylic logo sign",
      "raised acrylic lettering sign",
      "tabletop acrylic brand sign",
    ],
    long_tail_keywords: [
      "custom acrylic 3D letter sign manufacturer",
      "dimensional acrylic letter sign wholesale",
      "raised acrylic logo sign supplier USA",
      "acrylic 3D letter sign bulk order",
      "oem acrylic lettering sign for counters",
    ],
    search_intent: "Transactional",
    target_customer: "Juice bars, cafes, retail stores, brand signage buyers",
    main_application: "Dimensional branding and counter signage",
  },
  "acrylic-knife-display-stand": {
    primary_keyword: "acrylic knife display stand",
    secondary_keywords: [
      "clear acrylic knife holder",
      "transparent knife showcase stand",
      "custom blade display stand",
      "retail knife display cradle",
    ],
    long_tail_keywords: [
      "custom acrylic knife display stand manufacturer",
      "clear acrylic knife holder wholesale",
      "transparent knife showcase stand supplier USA",
      "acrylic knife display stand bulk order",
      "oem acrylic knife display for showcases",
    ],
    search_intent: "Transactional",
    target_customer: "Knife manufacturers, outdoor gear retailers, showroom buyers, cutlery brands",
    main_application: "Knife and blade display in retail showrooms",
  },
  "acrylic-shock-absorber-display-stand": {
    primary_keyword: "acrylic shock absorber display stand",
    secondary_keywords: [
      "acrylic parts display stand",
      "transparent component showcase stand",
      "custom industrial part display",
      "acrylic A-frame display holder",
    ],
    long_tail_keywords: [
      "custom acrylic shock absorber display stand manufacturer",
      "clear acrylic parts display stand wholesale",
      "transparent component showcase supplier USA",
      "acrylic industrial part display bulk",
      "oem acrylic parts display stand made to size",
    ],
    search_intent: "Transactional",
    target_customer: "Auto parts manufacturers, industrial suppliers, trade show exhibitors",
    main_application: "Industrial part and component display",
  },
  "acrylic-hexagon-decor": {
    primary_keyword: "acrylic hexagon decor",
    secondary_keywords: [
      "marble pattern acrylic decor",
      "geometric acrylic home decor",
      "decorative acrylic hexagon piece",
      "hotel acrylic decor accessory",
    ],
    long_tail_keywords: [
      "custom acrylic hexagon decor manufacturer",
      "marble pattern acrylic decor wholesale",
      "geometric acrylic home decor supplier USA",
      "acrylic hexagon decor bulk order",
      "oem decorative acrylic accessory for hotels",
    ],
    search_intent: "Transactional",
    target_customer: "Home decor retailers, hotel furnishing buyers, interior designers",
    main_application: "Modern home and hotel decoration",
  },
  "amber-acrylic-document-rack": {
    primary_keyword: "acrylic document rack",
    secondary_keywords: [
      "amber acrylic file organizer",
      "clear acrylic paper tray",
      "transparent document shelf",
      "acrylic desk file rack",
    ],
    long_tail_keywords: [
      "custom acrylic document rack manufacturer",
      "amber acrylic file organizer wholesale",
      "transparent document shelf supplier USA",
      "acrylic desk file rack bulk order",
      "oem acrylic office organizer made to size",
    ],
    search_intent: "Transactional",
    target_customer: "Offices, stationery retailers, office supply distributors",
    main_application: "Office document and file organization",
  },
  "acrylic-reading-stand": {
    primary_keyword: "acrylic reading stand",
    secondary_keywords: [
      "clear acrylic book holder",
      "transparent tablet stand",
      "acrylic desktop reading rack",
      "custom acrylic book stand",
    ],
    long_tail_keywords: [
      "custom acrylic reading stand manufacturer",
      "clear acrylic book holder wholesale",
      "transparent tablet stand supplier USA",
      "acrylic desktop reading rack bulk",
      "oem acrylic book stand for home office",
    ],
    search_intent: "Transactional",
    target_customer: "Home office users, book retailers, furniture stores, stationery buyers",
    main_application: "Desktop book and tablet reading support",
  },
  "magnetic-acrylic-box": {
    primary_keyword: "magnetic acrylic box",
    secondary_keywords: [
      "clear acrylic magnetic box",
      "transparent acrylic display box",
      "custom acrylic storage box",
      "magnetic closure acrylic case",
    ],
    long_tail_keywords: [
      "custom magnetic acrylic box manufacturer",
      "clear acrylic magnetic box wholesale",
      "transparent acrylic display box supplier USA",
      "magnetic closure acrylic box bulk order",
      "oem acrylic magnetic box for packaging",
    ],
    search_intent: "Transactional",
    target_customer: "Product packaging buyers, gift retailers, display manufacturers",
    main_application: "Product packaging, display and storage",
  },
  "acrylic-rocking-sand-keychain": {
    primary_keyword: "acrylic rocking sand keychain",
    secondary_keywords: [
      "custom acrylic keychain",
      "rocking sand keychain pendant",
      "personalized acrylic keyring",
      "novelty acrylic charm",
    ],
    long_tail_keywords: [
      "custom acrylic rocking sand keychain manufacturer",
      "personalized acrylic keyring wholesale",
      "rocking sand keychain supplier USA",
      "acrylic keychain bulk order",
      "oem novelty acrylic keychain for gifts",
    ],
    search_intent: "Transactional",
    target_customer: "Gift suppliers, promotional product buyers, souvenir retailers",
    main_application: "Novelty keychains and promotional giveaways",
  },
  "acrylic-clutch-purse-display-rack": {
    primary_keyword: "acrylic purse display rack",
    secondary_keywords: [
      "clear acrylic handbag display stand",
      "transparent clutch display rack",
      "acrylic bag display fixture",
      "retail purse display shelf",
    ],
    long_tail_keywords: [
      "custom acrylic purse display rack manufacturer",
      "clear acrylic handbag display stand wholesale",
      "transparent clutch display rack supplier USA",
      "acrylic bag display fixture bulk",
      "oem acrylic purse display for boutiques",
    ],
    search_intent: "Transactional",
    target_customer: "Boutiques, leather goods stores, handbag retailers, shop fitters",
    main_application: "Handbag and purse retail display",
  },
  "acrylic-chewing-tobacco-display-stand": {
    primary_keyword: "acrylic tobacco display stand",
    secondary_keywords: [
      "clear acrylic retail display stand",
      "floor standing acrylic display",
      "custom smokeless tobacco display",
      "acrylic product display rack",
    ],
    long_tail_keywords: [
      "custom acrylic tobacco display stand manufacturer",
      "floor standing acrylic display wholesale",
      "smokeless tobacco display stand supplier USA",
      "acrylic retail display rack bulk order",
      "oem acrylic floor display for retail",
    ],
    search_intent: "Transactional",
    target_customer: "Convenience stores, smoke shops, tobacco distributors, retail chains",
    main_application: "Smokeless tobacco retail floor display",
  },
  "acrylic-vape-display-cabinet": {
    primary_keyword: "acrylic vape display cabinet",
    secondary_keywords: [
      "clear acrylic vape showcase",
      "transparent vape display case",
      "acrylic retail display cabinet",
      "custom vape display stand",
    ],
    long_tail_keywords: [
      "custom acrylic vape display cabinet manufacturer",
      "clear acrylic vape showcase wholesale",
      "transparent vape display case supplier USA",
      "acrylic vape display cabinet bulk order",
      "oem acrylic vape display for vape shops",
    ],
    search_intent: "Transactional",
    target_customer: "Vape shops, convenience stores, vape brand distributors, retail chains",
    main_application: "Vape product retail display",
  },
  "acrylic-countertop-wine-display-stand": {
    primary_keyword: "acrylic wine display stand",
    secondary_keywords: [
      "clear acrylic wine bottle holder",
      "transparent wine bottle display",
      "countertop acrylic wine rack",
      "custom wine bottle showcase",
    ],
    long_tail_keywords: [
      "custom acrylic wine display stand manufacturer",
      "clear acrylic wine bottle holder wholesale",
      "countertop wine display rack supplier USA",
      "acrylic wine bottle showcase bulk order",
      "oem acrylic wine display for bars",
    ],
    search_intent: "Transactional",
    target_customer: "Wine retailers, bars, liquor stores, restaurant suppliers",
    main_application: "Wine bottle retail and bar display",
  },
  "acrylic-bakery-display-case": {
    primary_keyword: "acrylic bakery display case",
    secondary_keywords: [
      "clear acrylic pastry display case",
      "countertop bakery showcase",
      "transparent bread display case",
      "custom acrylic food display",
    ],
    long_tail_keywords: [
      "custom acrylic bakery display case manufacturer",
      "clear acrylic pastry display case wholesale",
      "countertop bakery showcase supplier USA",
      "transparent bread display case bulk",
      "oem acrylic food display case for bakeries",
    ],
    search_intent: "Transactional",
    target_customer: "Bakeries, pastry shops, cafes, food retailers",
    main_application: "Bakery and pastry countertop display",
  },
  "amber-acrylic-bookshelf": {
    primary_keyword: "acrylic bookshelf",
    secondary_keywords: [
      "amber acrylic bookshelf",
      "clear acrylic book shelving",
      "transparent acrylic shelf unit",
      "minimalist acrylic storage shelf",
    ],
    long_tail_keywords: [
      "custom acrylic bookshelf manufacturer",
      "amber acrylic book shelving wholesale",
      "transparent acrylic shelf unit supplier USA",
      "minimalist acrylic storage shelf bulk",
      "oem acrylic shelving for home decor",
    ],
    search_intent: "Transactional",
    target_customer: "Home decor retailers, furniture stores, interior designers",
    main_application: "Minimalist home shelving and book storage",
  },
  "acrylic-flowing-sand-bear-keychain": {
    primary_keyword: "acrylic flowing sand keychain",
    secondary_keywords: [
      "custom acrylic keychain",
      "flowing sand bear pendant",
      "personalized acrylic keyring",
      "liquid filled acrylic charm",
    ],
    long_tail_keywords: [
      "custom acrylic flowing sand keychain manufacturer",
      "flowing sand bear pendant wholesale",
      "personalized acrylic keyring supplier USA",
      "liquid filled acrylic keychain bulk",
      "oem acrylic flowing sand keychain for gifts",
    ],
    search_intent: "Transactional",
    target_customer: "Gift suppliers, souvenir retailers, promotional product buyers",
    main_application: "Novelty keychains and souvenirs",
  },
  "acrylic-christmas-ornaments": {
    primary_keyword: "acrylic christmas ornaments",
    secondary_keywords: [
      "custom acrylic christmas decoration",
      "clear acrylic hanging ornament",
      "acrylic snowflake ornament",
      "holiday acrylic tree decoration",
    ],
    long_tail_keywords: [
      "custom acrylic christmas ornaments manufacturer",
      "clear acrylic hanging ornament wholesale",
      "acrylic snowflake ornament supplier USA",
      "holiday acrylic tree decoration bulk",
      "oem acrylic christmas decoration for festive",
    ],
    search_intent: "Transactional",
    target_customer: "Holiday decor retailers, gift shops, event decorators",
    main_application: "Festive Christmas tree and window decoration",
  },
};

const slugs = Object.keys(KW);
const mode = process.argv[2] || "check";

async function main() {
  console.log(`mode=${mode} | products=${slugs.length}`);

  if (mode === "check") {
    for (const slug of slugs) {
      const k = KW[slug];
      console.log(`\n${slug}`);
      console.log(`  primary: ${k.primary_keyword}`);
      console.log(`  secondary: ${k.secondary_keywords.join(" | ")}`);
      console.log(`  long_tail: ${k.long_tail_keywords.join(" | ")}`);
      console.log(`  intent: ${k.search_intent}`);
      console.log(`  customer: ${k.target_customer}`);
      console.log(`  application: ${k.main_application}`);
    }
    return;
  }

  if (mode === "apply") {
    let ok = 0, fail = 0;
    for (const slug of slugs) {
      const k = KW[slug];
      const patch = {
        primary_keyword: k.primary_keyword,
        secondary_keywords: k.secondary_keywords,
        long_tail_keywords: k.long_tail_keywords,
        search_intent: k.search_intent,
        target_customer: k.target_customer,
        main_application: k.main_application,
      };
      const url = `${BASE}/rest/v1/products?slug=eq.${encodeURIComponent(slug)}`;
      const res = await fetch(url, { method: "PATCH", headers: HEADERS, body: JSON.stringify(patch) });
      if (res.ok) { ok++; console.log(`  OK ${slug}`); }
      else { fail++; console.log(`  FAIL ${slug} ${res.status} ${(await res.text()).slice(0, 160)}`); }
    }
    console.log(`\napplied: ${ok} ok, ${fail} failed`);
    return;
  }

  console.error("unknown mode; use check|apply");
  process.exit(1);
}

main().catch((e) => { console.error("FATAL", e.message); process.exit(1); });
