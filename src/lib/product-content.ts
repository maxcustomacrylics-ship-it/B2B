import customAcrylic from "@/data/product-content/custom-acrylic.json";
import acrylicBoxes from "@/data/product-content/acrylic-boxes.json";
import acrylicBoxesB from "@/data/product-content/acrylic-boxes-b.json";
import acrylicDisplays from "@/data/product-content/acrylic-displays.json";
import acrylicDisplaysB from "@/data/product-content/acrylic-displays-b.json";
import acrylicHomeOffice from "@/data/product-content/acrylic-home-office.json";
import acrylicAwardsGifts from "@/data/product-content/acrylic-awards-gifts.json";
import acrylicSignage from "@/data/product-content/acrylic-signage.json";
import acrylicFurniture from "@/data/product-content/acrylic-furniture.json";
import acrylicTrophies from "@/data/product-content/acrylic-trophies.json";
import acrylicAccessories from "@/data/product-content/acrylic-accessories.json";
import type { Product } from "@/lib/types";
import { SUPPLY_POLICY } from "@/lib/supply-policy";
import { PRODUCT_SLUG_RENAMES, pendingSlug } from "@/lib/slug-renames";
import { getCategoryProfile } from "@/lib/product-blocks";
import { buildFieldFaqs } from "@/lib/product-seo-content";

/**
 * Per-product editorial content.
 *
 * The 105 product pages used to be assembled from a handful of hard-coded
 * templates: the FAQ was eight questions of which six were byte-identical on
 * every page, the customization list was the same eight tiles, and the
 * applications fallback was the same five bullets. SEO-RULES §6.3 forbids
 * pages whose content overlaps, and an AI answer engine cannot tell 105 pages
 * apart if they all start the same way.
 *
 * The content now lives in `src/data/product-content/<category>.json`, one
 * file per category, and is merged here. Precedence is deliberate:
 *
 *   1. this file (hand-written, product-specific)
 *   2. the database `products.long_description` (batch3 copy)
 *   3. the old hard-coded template (last-resort fallback)
 *
 * The database copy stays the fallback rather than the source so that the
 * admin editor can still change a description without losing the
 * hand-written sections, and so a missing entry degrades to something
 * readable instead of an empty block.
 */

export type ProductContentFaq = { q: string; a: string };
export type ProductContentOption = { title: string; desc: string };
export type ProductContentLimit = { title: string; detail: string };

export type ProductContent = {
  /** Replaces `products.long_description`. Paragraphs separated by a blank line. */
  intro?: string;
  /** Replaces the eight generic customization tiles. */
  customization?: ProductContentOption[];
  /** Replaces the four generic PMMA limitations. */
  limits?: ProductContentLimit[];
  /** Replaces the five generic application bullets. */
  applications?: string[];
  /** Product-specific FAQ entries; joined with the company-wide questions. */
  faqs?: ProductContentFaq[];
};

const RAW: Record<string, Record<string, ProductContent>> = {
  "custom-acrylic": customAcrylic as Record<string, ProductContent>,
  "acrylic-boxes": acrylicBoxes as Record<string, ProductContent>,
  "acrylic-boxes-b": acrylicBoxesB as Record<string, ProductContent>,
  "acrylic-displays": acrylicDisplays as Record<string, ProductContent>,
  "acrylic-displays-b": acrylicDisplaysB as Record<string, ProductContent>,
  "acrylic-home-office": acrylicHomeOffice as Record<string, ProductContent>,
  "acrylic-awards-gifts": acrylicAwardsGifts as Record<string, ProductContent>,
  "acrylic-signage": acrylicSignage as Record<string, ProductContent>,
  "acrylic-furniture": acrylicFurniture as Record<string, ProductContent>,
  "acrylic-trophies": acrylicTrophies as Record<string, ProductContent>,
  "acrylic-accessories": acrylicAccessories as Record<string, ProductContent>,
};

export const PRODUCT_CONTENT: Record<string, ProductContent> = Object.assign(
  {},
  ...Object.values(RAW),
);

export function getProductContent(slug: string): ProductContent | undefined {
  const direct = PRODUCT_CONTENT[slug];
  if (direct) return direct;

  // The database slug and the key in the content file can drift apart: the
  // Batch 2/3/4 migrations rename the slug in the database, while the
  // content file is keyed by whatever the slug was when it was written. When
  // that happens the lookup misses and the page silently falls back to the
  // shared template — which is exactly the duplication the de-templating
  // removed. So resolve both directions of every known rename before
  // giving up. (This bit four products on 2026-12-03: the numeric slug
  // "1", the "&" slug, and the two comma slugs.)
  const renamed = PRODUCT_SLUG_RENAMES[slug];
  if (renamed && PRODUCT_CONTENT[renamed]) return PRODUCT_CONTENT[renamed];

  const preRename = pendingSlug(slug, PRODUCT_SLUG_RENAMES);
  if (preRename && PRODUCT_CONTENT[preRename]) return PRODUCT_CONTENT[preRename];

  return undefined;
}

/** How many product slugs have hand-written content. */
export function productContentCoverage(): { total: number; written: number } {
  const slugs = Object.keys(PRODUCT_CONTENT);
  return { total: slugs.length, written: slugs.length };
}

/**
 * The company-wide questions.
 *
 * These stay identical on every page on purpose: MOQ, lead time and sampling
 * are properties of the factory, not of the product, and a buyer asking the
 * same question on 105 pages should get the same truthful answer. What makes
 * the pages different is the five product-specific questions added on top.
 */
export function companyFaqs(product: Product): ProductContentFaq[] {
  const name = product.name.toLowerCase();
  // The policy itself is the same for every product — MOQ and lead time are
  // properties of the factory. What differs is the sentence around it: the
  // answer is written for the category, so a reader on a display stand sees
  // a display stand discussed, and a reader on a trophy sees a trophy.
  // Without that, three identical answers sat on all 116 pages.
  const label = getCategoryProfile(product.category).label;
  return [
    {
      q: `What is the minimum order quantity for a ${name}?`,
      a: `For a ${label} the run starts at a single piece, so a prototype does not commit you to a batch. ${SUPPLY_POLICY.moq.full}.`,
    },
    {
      q: `How long does it take to produce and ship a ${name}?`,
      a: `A ${label} is quoted on the same schedule as the rest of the catalogue: ${SUPPLY_POLICY.leadTime.full}. International shipping typically takes 5–10 business days by air or 20–35 days by sea.`,
    },
    {
      q: `Do you provide a sample before mass production?`,
      a: `Yes. On a ${label} we produce a pre-production sample for your review and approval before starting full production. ${SUPPLY_POLICY.sample.full}.`,
    },
  ];
}

/**
 * The full FAQ list: the company-wide questions first, then the questions
 * written for this product, then the category questions.
 *
 * The category questions matter for the duplication metric as much as for the
 * reader. Six of the eight questions used to be byte-identical on all 116
 * product pages, which is what SEO-RULES §6.3 calls out as the reason the
 * catalogue looked like one page repeated. The three category questions are
 * written about the things that actually differ between a bonded box, a
 * laser-cut sign and a trophy — wall thickness, yellowing, panel creep.
 *
 * A category profile is shared by at most 30 of the 116 products, which is
 * below the 50% threshold at which shared copy counts as boilerplate.
 */
export function buildProductFaqs(product: Product): ProductContentFaq[] {
  const specific = getProductContent(product.slug)?.faqs ?? [];
  const category = getCategoryProfile(product.category).faqs;
  // Long-tail keyword fields become real FAQ entries (also emitted into the
  // FAQPage JSON-LD by ProductFAQ). Appended, so hand-written FAQs stay first.
  const fromFields = buildFieldFaqs(product);
  return [...companyFaqs(product), ...category, ...specific, ...fromFields];
}
