import "server-only";
import { unstable_cache } from "next/cache";

/**
 * Read-through cache for the database reads that every page render does.
 *
 * Why this exists (measured 2026-12-08):
 *
 *   GET /rest/v1/products?select=*   →  310 KB, 1 549 ms
 *   GET /rest/v1/settings?select=*   →   27 KB,   683 ms
 *   GET /rest/v1/blog_posts          →  191 KB,   935 ms
 *
 * A single product page triggered the products query three or four times
 * (getProductBySlug for the metadata, getProductBySlug again for the page,
 * getProducts for the related-products list, getSettings twice) — every one
 * of them with `cache: "no-store"`, so nothing was ever reused. Measured
 * TTFB: median 2 293 ms, p90 3 360 ms, max 4 578 ms.
 *
 * The pages stay `force-dynamic` on purpose: the admin panel writes to
 * Supabase and has to show the change on the next request (a static page
 * would not). What we cache is the *data*, not the page — so the render
 * still happens per request, but it no longer waits on the network.
 *
 * `unstable_cache` is used rather than `fetch(..., { next: { revalidate } })`
 * because a `force-dynamic` route sets `fetchCache = "force-no-store"`,
 * which ignores the per-fetch cache hints. `unstable_cache` keeps its own
 * cache and is unaffected by that setting.
 *
 * The tags are invalidated explicitly from the save* functions in
 * data-store.ts, so an admin edit is visible on the very next request
 * without waiting for the time-based revalidation.
 */
export const TAGS = {
  products: "data:products",
  settings: "data:settings",
  blog: "data:blog",
  cases: "data:cases",
  services: "data:services",
  guides: "data:guides",
  testimonials: "data:testimonials",
  pricing: "data:pricing",
  messages: "data:messages",
  productOptions: "data:product-options",
} as const;

/**
 * Time-based fallback. The tag invalidation above is the primary path;
 * this only bounds how stale a cached read can get if a save happens
 * somewhere that forgets to invalidate (for example a direct SQL edit in
 * the Supabase dashboard).
 */
export const REVALIDATE_SECONDS = 300;

/**
 * Wrap a database read so repeat requests are served from the cache.
 *
 * `name` becomes part of the cache key, so two reads with different names
 * never collide. Arguments are part of the key automatically.
 */
export function cached<A extends unknown[], T>(
  fn: (...args: A) => Promise<T>,
  name: string,
  tag: string,
): (...args: A) => Promise<T> {
  return unstable_cache(fn, ["data-store", name], {
    tags: [tag],
    revalidate: REVALIDATE_SECONDS,
  });
}
