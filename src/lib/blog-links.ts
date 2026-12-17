/**
 * Link corrections for published blog articles.
 *
 * The article bodies live in Supabase. Rewriting them means a database
 * migration, which has to be run by hand, so until then the corrections are
 * applied when the article is rendered. That way the live pages are right
 * immediately, and the same table can be turned into the SQL that fixes the
 * stored copy.
 *
 * A correction is keyed on the post slug and the anchor text as it is written
 * in the article — not on the href. The Batch 2 migration rewrites hrefs but
 * leaves anchor text alone, so keying on the anchor keeps the correction
 * working both before and after that migration runs. `from` is only used to
 * tell apart two links in the same article that share an anchor text.
 */

import type { BlogPost, Product } from "./types";
import { BLOG_SLUG_RENAMES, canonicalSlug } from "./slug-renames";
import correctionData from "@/data/blog-link-corrections.json";

export type BlogLinkCorrection = {
  /** Slug of the article the correction applies to. */
  post: string;
  /** The anchor text exactly as it appears in the article body. */
  anchor: string;
  /** The hrefs it currently points at — only used to disambiguate. */
  from?: string[];
  /** Where the link should point. */
  href: string;
  /** The anchor text it should read, when the current wording misdescribes the target. */
  anchorText?: string;
  /** Why the current wording/target is wrong. */
  reason: string;
};

export const BLOG_LINK_CORRECTIONS: BlogLinkCorrection[] =
  correctionData as BlogLinkCorrection[];

/**
 * The stored bodies carry invisible characters and markdown emphasis that the
 * rendered page does not show: a zero-width space at the end of some anchors,
 * a soft hyphen inside "anti­static", and `**` around bold link text.
 * The correction table is written in plain text, so the anchor is reduced to
 * that plain text before it is matched.
 */
const ZERO_WIDTH = /[​-‍⁠﻿]/g;
const SOFT_HYPHEN = /­/g;
const EMPHASIS = /[*_`~]/g;

function normalize(text: string): string {
  return text
    .replace(SOFT_HYPHEN, "-")
    .replace(ZERO_WIDTH, "")
    .replace(EMPHASIS, "")
    .replace(/\s+/g, " ")
    .trim();
}

function anchorMatches(pattern: string, anchor: string): boolean {
  if (pattern === anchor) return true;
  // Long patterns (FAQ questions) may have been reworded in the stored body.
  if (pattern.length > 24) {
    return anchor.startsWith(pattern) || pattern.startsWith(anchor);
  }
  return false;
}

/**
 * Apply the correction table to a single link.
 */
export function correctBlogLink(
  post: string,
  anchor: string,
  href: string
): { href: string; anchor: string } {
  const trimmed = anchor.trim();
  const bold = trimmed.startsWith("**") && trimmed.endsWith("**") && trimmed.length > 4;
  const normalized = normalize(anchor);
  const candidates = BLOG_LINK_CORRECTIONS.filter(
    (c) => c.post === post && anchorMatches(c.anchor, normalized)
  );
  if (!candidates.length) return { href, anchor: normalized };

  // When one article uses the same anchor twice, the current href tells the
  // two links apart.
  const exact = candidates.find((c) => c.from?.includes(href));
  const hit = exact ?? candidates[0];
  const text = hit.anchorText ?? normalized;
  // Keep the bold that the stored body put around the link text.
  return { href: hit.href, anchor: bold ? `**${text}**` : text };
}

// ───────────────────────────────────────────────────────────────────────────
//  Related content
// ───────────────────────────────────────────────────────────────────────────

const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "but", "for", "of", "to", "in", "on", "with",
  "how", "what", "why", "which", "is", "are", "vs", "your", "you", "it", "that",
  "this", "from", "by", "as", "at", "be", "can", "do", "does", "not", "we",
  "guide", "guides", "complete", "differences", "difference",
]);

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

/**
 * The sibling articles that share the most vocabulary with this one.
 *
 * SEO-RULES §2.5 asks every article to link to at least three sibling
 * articles. The article bodies do not do that reliably — one has no links at
 * all — so the links are added as a module below the article instead.
 */
export function getRelatedPosts(
  current: BlogPost,
  all: BlogPost[],
  limit = 3
): BlogPost[] {
  const currentTokens = new Set([
    ...tokens(current.title),
    ...tokens(current.excerpt ?? ""),
  ]);

  const currentSlug = canonicalSlug(current.slug, BLOG_SLUG_RENAMES);

  const scored = all
    .filter((p) => canonicalSlug(p.slug, BLOG_SLUG_RENAMES) !== currentSlug)
    .map((p) => {
      const other = new Set([...tokens(p.title), ...tokens(p.excerpt ?? "")]);
      let shared = 0;
      for (const t of other) if (currentTokens.has(t)) shared += 1;
      // A shared category is a stronger signal than a shared word.
      const categoryBonus =
        p.category && p.category === current.category ? 3 : 0;
      return { post: p, score: shared + categoryBonus };
    })
    .sort(
      (a, b) =>
        b.score - a.score || a.post.title.localeCompare(b.post.title)
    );

  return scored.slice(0, limit).map((s) => s.post);
}

const MARKDOWN_LINK = /\[([^\]]*)\]\(([^)\s]+)\)/g;

/**
 * The products an article already points at, in the order it mentions them.
 *
 * Using the article's own product links keeps the module relevant without
 * inventing a topical relationship, and it gives every article the two
 * product links SEO-RULES §2.5 asks for.
 */
export function getLinkedProducts(post: BlogPost): string[] {
  const slugs: string[] = [];
  const seen = new Set<string>();

  for (const match of post.content.matchAll(MARKDOWN_LINK)) {
    const m = match[2].match(/\/en\/products\/([a-z0-9-]+)/i);
    if (!m) continue;
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    slugs.push(m[1]);
  }

  return slugs;
}

/**
 * Used when an article links to fewer than two product pages.
 */
const RELATED_PRODUCT_FALLBACKS: Record<string, string[]> = {
  "acrylic-signs-types-benefits-applications-and-customization-guide": [
    "acrylic-sign",
    "acrylic-wayfinding-signs",
    "acrylic-business-signs",
  ],
  "developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype": [
    "custom-acrylic-sign",
    "acrylic-guide-sign",
    "display-box",
  ],
  "how-to-choose-acrylic-thickness-for-your-project": [
    "acrylic-barrier",
    "acrylic-led-neon-sign",
    "acrylic-sign",
  ],
  "uv-resistant-acrylic-board-buying-guide": [
    "acrylic-retail-shelves",
    "acrylic-sign",
  ],
  "uv-resistant-vs-standard-acrylic-difference": [
    "acrylic-specimen-display-window",
    "acrylic-display-tray",
  ],
  "cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose": [
    "acrylic-specimen-display-window",
    "acrylic-display-tray",
  ],
  "acrylic-vs-pvc-sheet-differences": ["acrylic-barrier", "acrylic-display-tray"],
  "acrylic-vs-petg-differences": [
    "acrylic-retail-shelves",
    "acrylic-display-tray",
    "acrylic-bakery-display-case",
  ],
  "acrylic-vs-polycarbonate-for-custom-displays": [
    "acrylic-specimen-display-window",
    "acrylic-display-tray",
  ],
  "acrylic-vs-glass-for-custom-displays": [
    "acrylic-display-tray",
    "acrylic-retail-shelves",
    "acrylic-bakery-display-case",
  ],
  "a-complete-guide-to-acrylic-cutting-methods": [
    "display-stand",
    "acrylic-sign",
    "acrylic-3d-letter-sign",
  ],
  "how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist": [
    "acrylic-retail-shelves",
    "acrylic-display-tray",
    "acrylic-watch-display-stand",
  ],
};

/**
 * The product pages to show below an article.
 *
 * The article's own product links come first; anything missing is topped up
 * from the fallback list so the module always has at least two entries.
 */
export function getRelatedProducts(
  post: BlogPost,
  products: Product[],
  limit = 3
): Product[] {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const chosen: Product[] = [];
  const used = new Set<string>();

  for (const slug of getLinkedProducts(post)) {
    const product = bySlug.get(slug);
    if (!product || used.has(product.slug)) continue;
    used.add(product.slug);
    chosen.push(product);
    if (chosen.length >= limit) break;
  }

  if (chosen.length < 2) {
    // The database keeps the old slug until the Batch 2 migration runs, so
    // the fallback table is keyed on the canonical slug.
    const fallback =
      RELATED_PRODUCT_FALLBACKS[canonicalSlug(post.slug, BLOG_SLUG_RENAMES)] ?? [];
    for (const slug of fallback) {
      if (chosen.length >= 2) break;
      const product = bySlug.get(slug);
      if (!product || used.has(product.slug)) continue;
      used.add(product.slug);
      chosen.push(product);
    }
  }

  return chosen;
}
