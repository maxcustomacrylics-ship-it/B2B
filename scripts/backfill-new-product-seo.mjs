#!/usr/bin/env node
/**
 * Backfill SEO metadata (seo_title, meta_description, h1) for the 19
 * newly-listed products from the "亚克力盒子" folder. Values are written to
 * match each product's actual image content, following the same convention as
 * the existing catalog: keyword-first titles and descriptions under ~160 chars.
 *
 * Modes:
 *   node scripts/backfill-new-product-seo.mjs check  -> dry run
 *   node scripts/backfill-new-product-seo.mjs apply  -> PATCH the 3 fields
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

// slug -> { seo_title, meta_description, h1 }
const SEO = {
  "acrylic-watch-display-stand": {
    seo_title: "Acrylic Watch Display Stand | Wholesale & Made to Order",
    meta_description:
      "Custom acrylic watch display stand, made to your size and finish. Set of three graduated C-shaped cradles for showcasing watches. Bulk orders and worldwide shipping.",
    h1: "Acrylic Watch Display Stand",
  },
  "acrylic-award-brushed-metal-base": {
    seo_title: "Acrylic Award with Brushed Metal Base | Custom Trophy",
    meta_description:
      "Custom acrylic award trophy with a crystal-cut flame peak and brushed metal base, engraved to your text. Ideal for ceremonies and corporate recognition.",
    h1: "Acrylic Award with Brushed Metal Base",
  },
  "acrylic-led-display-tower": {
    seo_title: "Cylindrical Acrylic LED Display Tower | Illuminated Showcase",
    meta_description:
      "Cylindrical acrylic LED display tower with a lit top ring and powered base. Custom clear display for illuminated product presentation in retail and events.",
    h1: "Cylindrical Acrylic LED Display Tower",
  },
  "acrylic-3d-letter-sign": {
    seo_title: "Acrylic 3D Letter Sign | Dimensional Branding Sign",
    meta_description:
      "Custom acrylic 3D letter sign with raised dimensional lettering on a fold-out tabletop stand. Made to your logo for counters, juice bars and shops.",
    h1: "Acrylic 3D Letter Sign",
  },
  "acrylic-knife-display-stand": {
    seo_title: "Acrylic Knife Display Stand | Custom Showcase Stand",
    meta_description:
      "Custom acrylic knife display stand with a curved cradle that suspends a fixed-blade knife horizontally. Clear display for showcases and retail counters.",
    h1: "Acrylic Knife Display Stand",
  },
  "acrylic-shock-absorber-display-stand": {
    seo_title: "Acrylic Shock Absorber Display Stand | Parts Display",
    meta_description:
      "Custom acrylic shock absorber display stand with an A-frame support holding a spring shock absorber at an inclined angle. Built to your part dimensions.",
    h1: "Acrylic Shock Absorber Display Stand",
  },
  "acrylic-hexagon-decor": {
    seo_title: "Acrylic Hexagon Decor | Modern Home & Hotel Accessory",
    meta_description:
      "Black and white marble-pattern acrylic hexagon decor pieces that stack and arrange. Custom acrylic decor for modern home and hotel accessories.",
    h1: "Acrylic Hexagon Decor",
  },
  "amber-acrylic-document-rack": {
    seo_title: "Amber Acrylic Document Rack | Office File Organizer",
    meta_description:
      "Amber-tinted transparent acrylic document rack with two shelf levels. Custom acrylic organizer for office files and paperwork, made to your dimensions.",
    h1: "Amber Acrylic Document Rack",
  },
  "acrylic-reading-stand": {
    seo_title: "Acrylic Reading Stand | Desktop Book & Tablet Holder",
    meta_description:
      "Custom acrylic reading stand in four colors with a cross-curved panel that holds books and tablets at a comfortable angle. Made for home and office desks.",
    h1: "Acrylic Reading Stand",
  },
  "magnetic-acrylic-box": {
    seo_title: "Magnetic Acrylic Box | Custom Display & Storage Box",
    meta_description:
      "Custom transparent magnetic acrylic box with magnetic closure edges. Premium acrylic box for product packaging, display and storage, built to your drawings.",
    h1: "Magnetic Acrylic Box",
  },
  "acrylic-rocking-sand-keychain": {
    seo_title: "Acrylic Rocking Sand Keychain | Custom Novelty Pendant",
    meta_description:
      "Custom acrylic rocking sand keychain in a hammer shape with a cartoon disc, beads and gold key ring. Made in your colors for gifts and giveaways.",
    h1: "Acrylic Rocking Sand Keychain",
  },
  "acrylic-clutch-purse-display-rack": {
    seo_title: "Acrylic Clutch Purse Display Rack | Wholesale Retail Rack",
    meta_description:
      "Wholesale acrylic clutch purse display rack with stepped inclined tiers, available in clear and glossy black. Custom rack for boutiques and leather goods stores.",
    h1: "Acrylic Clutch Purse Display Rack",
  },
  "acrylic-chewing-tobacco-display-stand": {
    seo_title: "Acrylic Chewing Tobacco Display Stand | Retail Floor Display",
    meta_description:
      "Custom floor-standing clear acrylic chewing tobacco display stand with four tiers and a printed header panel. Made for smokeless tobacco retail display.",
    h1: "Acrylic Chewing Tobacco Display Stand",
  },
  "acrylic-vape-display-cabinet": {
    seo_title: "Acrylic Vape Display Cabinet | Multi-Layer Retail Cabinet",
    meta_description:
      "Custom acrylic vape display cabinet with three tiers and a lit top. Made for showcasing disposable vape products in retail stores, built to your specs.",
    h1: "Acrylic Vape Display Cabinet",
  },
  "acrylic-countertop-wine-display-stand": {
    seo_title: "Acrylic Countertop Wine Display Stand | Bottle Showcase",
    meta_description:
      "Custom acrylic countertop wine display stand with tiered bottle platforms and a silver letter sign. Made for retail and bar bottle presentation.",
    h1: "Acrylic Countertop Wine Display Stand",
  },
  "acrylic-bakery-display-case": {
    seo_title: "Acrylic Bakery Display Case | Countertop Pastry Showcase",
    meta_description:
      "Clear acrylic countertop bakery display case with a three-tier stepped interior and front-opening panel. Custom showcase for bread and pastry stores.",
    h1: "Acrylic Bakery Display Case",
  },
  "amber-acrylic-bookshelf": {
    seo_title: "Amber Acrylic Bookshelf | Minimalist Storage Shelving",
    meta_description:
      "Amber-tinted transparent acrylic bookshelf with a cross-grid multi-compartment design. Custom acrylic shelving for minimalist home decor and storage.",
    h1: "Amber Acrylic Bookshelf",
  },
  "acrylic-flowing-sand-bear-keychain": {
    seo_title: "Acrylic Flowing Sand Bear Keychain | Custom Pendant",
    meta_description:
      "Custom acrylic flowing sand bear keychain in four colors with a liquid-filled shell and colored beads. Made in your colors for gifts and souvenirs.",
    h1: "Acrylic Flowing Sand Bear Keychain",
  },
  "acrylic-christmas-ornaments": {
    seo_title: "Acrylic Christmas Ornaments | Custom Holiday Decor",
    meta_description:
      "Custom acrylic Christmas hanging ornaments in snowflake, bell and butterfly shapes with white cords. Made for festive tree and window decoration.",
    h1: "Acrylic Christmas Hanging Ornaments",
  },
};

const slugs = Object.keys(SEO);
const mode = process.argv[2] || "check";

async function main() {
  console.log(`mode=${mode} | products=${slugs.length}`);

  if (mode === "check") {
    for (const slug of slugs) {
      const s = SEO[slug];
      console.log(`\n${slug}`);
      console.log(`  title: ${s.seo_title}`);
      console.log(`  desc (${s.meta_description.length}): ${s.meta_description}`);
      console.log(`  h1: ${s.h1}`);
    }
    return;
  }

  if (mode === "apply") {
    let ok = 0, fail = 0;
    for (const slug of slugs) {
      const s = SEO[slug];
      const patch = {
        seo_title: s.seo_title,
        meta_description: s.meta_description,
        h1: s.h1,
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
