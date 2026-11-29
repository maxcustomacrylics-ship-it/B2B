/**
 * Internal URL builders.
 *
 * Every internal link goes through here so the "/en" prefix is impossible to
 * forget and so a slug that is about to be renamed resolves to the URL it
 * will have after the database migration, rather than the one it has today.
 */

import {
  BLOG_SLUG_RENAMES,
  PRODUCT_SLUG_RENAMES,
  canonicalSlug,
} from "./slug-renames";

export function productPath(slug: string): string {
  return `/en/products/${canonicalSlug(slug, PRODUCT_SLUG_RENAMES)}`;
}

export function blogPath(slug: string): string {
  return `/en/blog/${canonicalSlug(slug, BLOG_SLUG_RENAMES)}`;
}

/** Absolute URL, for canonical tags, sitemaps and JSON-LD. */
export function productUrl(siteUrl: string, slug: string): string {
  return `${siteUrl}${productPath(slug)}`;
}

export function blogUrl(siteUrl: string, slug: string): string {
  return `${siteUrl}${blogPath(slug)}`;
}
