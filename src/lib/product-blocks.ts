import type { ProductCategory } from "@/lib/types";
import {
  CATEGORY_PROFILES,
  FALLBACK_PROFILE,
  type CategoryProfile,
} from "@/data/product-category-profiles";
import {
  CATEGORY_LIMITS,
  FALLBACK_LIMITS,
  type CategoryLimit,
} from "@/data/product-category-limits";

import acrylicDisplays from "@/data/product-content/_blocks/acrylic-displays.json";
import acrylicBoxes from "@/data/product-content/_blocks/acrylic-boxes.json";
import acrylicSignage from "@/data/product-content/_blocks/acrylic-signage.json";
import acrylicHomeOffice from "@/data/product-content/_blocks/acrylic-home-office.json";
import acrylicProtective from "@/data/product-content/_blocks/acrylic-protective.json";
import acrylicFurniture from "@/data/product-content/_blocks/acrylic-furniture.json";
import acrylicTrophies from "@/data/product-content/_blocks/acrylic-trophies.json";
import acrylicAccessories from "@/data/product-content/_blocks/acrylic-accessories.json";
import customAcrylic from "@/data/product-content/_blocks/custom-acrylic.json";

/**
 * The category-specific copy for the blocks a product page shares with the
 * rest of the catalogue.
 *
 * Every one of these blocks used to be identical on all 116 product pages.
 * Measured on 2026-12-08, they accounted for 772 of the 1,484 shingles a
 * product page had in common with more than half the catalogue (52% of the
 * page's boilerplate share) — the single biggest reason Google could see
 * 116 pages that looked like one page repeated.
 *
 * The fix is not to cut the blocks. They are what makes a product page sell.
 * It is to stop them saying the same thing 116 times, by writing them per
 * category: a display stand, a bonded box and a machine guard are made by
 * different processes, fail in different ways, and need different things
 * from the buyer before they can be quoted.
 *
 * A category profile is shared by at most 30 of the 116 products, which is
 * below the 50% threshold at which shared copy counts as boilerplate — so
 * category-level specificity is enough to break the duplication.
 */
export type CategoryBlocks = {
  /** The eight "why choose us" tiles. */
  whyTiles: { title: string; desc: string }[];
  /** The seven manufacturing-process steps. */
  processSteps: { title: string; desc: string }[];
  /** Category-specific compliance and specification notes. */
  complianceItems: { label: string; value: string }[];
  /** The four ordering steps. */
  orderSteps: { title: string; detail: string }[];
  /** What the buyer must supply for a quotation. */
  orderMinimum: string[];
  /** What makes a quotation accurate and fast. */
  orderComplete: string[];
  /** Fallback values for the technical specification table. */
  specFallbacks: Record<string, string>;
};

const BLOCKS: Record<ProductCategory, CategoryBlocks> = {
  "acrylic-displays": acrylicDisplays as CategoryBlocks,
  "acrylic-boxes": acrylicBoxes as CategoryBlocks,
  "acrylic-signage": acrylicSignage as CategoryBlocks,
  "acrylic-home-office": acrylicHomeOffice as CategoryBlocks,
  "acrylic-protective": acrylicProtective as CategoryBlocks,
  "acrylic-furniture": acrylicFurniture as CategoryBlocks,
  "acrylic-trophies": acrylicTrophies as CategoryBlocks,
  "acrylic-accessories": acrylicAccessories as CategoryBlocks,
  "acrylic-keychains": acrylicAccessories as CategoryBlocks,
  "custom-acrylic": customAcrylic as CategoryBlocks,
};

/** The blocks for a category, falling back to a generic set if one is missing. */
export function getCategoryBlocks(category: ProductCategory): CategoryBlocks {
  return BLOCKS[category] ?? BLOCKS["custom-acrylic"];
}

/** The technical profile for a category. */
export function getCategoryProfile(category: ProductCategory): CategoryProfile {
  return CATEGORY_PROFILES[category] ?? FALLBACK_PROFILE;
}

/** The four PMMA limitations, written for this category. */
export function getCategoryLimits(category: ProductCategory): CategoryLimit[] {
  return CATEGORY_LIMITS[category] ?? FALLBACK_LIMITS;
}
