import type { MetadataRoute } from "next";
import { getProducts, getCaseStudies, getBlogPosts, getGuides } from "@/lib/data-store";
import { SITE_URL } from "@/lib/utils";
import { BLOG_SLUG_RENAMES, PRODUCT_SLUG_RENAMES, canonicalSlug } from "@/lib/slug-renames";
import { BLOG_CATEGORIES, blogCategoryPath } from "@/lib/blog-categories";

const BASE_URL = SITE_URL;
// The site is served under a mandatory locale prefix ("always"), so every
// sitemap entry must include it — otherwise Google is handed 145 redirecting
// URLs instead of the final ones.
const LOCALE = "en";

/**
 * The sitemap must be generated per request, never baked at build time.
 *
 * Until 2026-12-09 this route had no `dynamic` export, so Next.js treated it
 * as static and froze whatever the build could reach. The build could not
 * reach Supabase, `readProducts()` fell back to the seed catalogue, and the
 * sitemap was published with 35 seed products instead of the 125 live ones —
 * hiding 85 product pages and 13 blog posts from Google and advertising 4
 * seed-only URLs that 404. It stayed that way until someone re-ran the build.
 *
 * `force-dynamic` makes the sitemap read the live database on every request,
 * and the `strict` reads below make a database outage surface as a failed
 * sitemap (Google retries and keeps the last good copy) rather than a wrong
 * one (Google believes it).
 */
export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Next.js renders sitemap URLs into <loc> without XML-escaping, so a slug
 * containing "&" would produce invalid XML and break the whole file.
 * Encode the URL and escape the XML entities that are not allowed raw.
 */
function toLoc(path: string): string {
  return path
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Slugs that are not valid public URLs (numeric ids, stray suffixes). */
function isUsableSlug(slug: string | undefined | null): slug is string {
  if (!slug) return false;
  if (/^\d+$/.test(slug)) return false; // numeric database id
  if (slug.includes("meta-description")) return false; // SEO text leaked into slug
  if (slug.startsWith("he-")) return false; // truncated slug
  if (slug.includes("&")) return false; // undecodable in the route
  return true;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    { url: `${BASE_URL}/${LOCALE}`, changeFrequency: "weekly" as const, priority: 1 },
    { url: `${BASE_URL}/${LOCALE}/products`, changeFrequency: "weekly" as const, priority: 0.9 },
    { url: `${BASE_URL}/${LOCALE}/projects`, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/blog`, changeFrequency: "weekly" as const, priority: 0.8 },
    // Hub pages that were missing entirely — /en/blog/guides returned 404,
    // leaving 4 guide pages orphaned.
    { url: `${BASE_URL}/${LOCALE}/blog/guides`, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/materials`, changeFrequency: "monthly" as const, priority: 0.7 },
    { url: `${BASE_URL}/${LOCALE}/about`, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/contact`, changeFrequency: "monthly" as const, priority: 0.7 },
    { url: `${BASE_URL}/${LOCALE}/quote`, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/capabilities`, changeFrequency: "monthly" as const, priority: 0.7 },
    { url: `${BASE_URL}/${LOCALE}/manufacturing`, changeFrequency: "monthly" as const, priority: 0.7 },
    { url: `${BASE_URL}/${LOCALE}/services`, changeFrequency: "monthly" as const, priority: 0.8 },
    // Custom solutions
    { url: `${BASE_URL}/${LOCALE}/custom-solutions`, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/custom-solutions/fabrication`, changeFrequency: "monthly" as const, priority: 0.7 },
    { url: `${BASE_URL}/${LOCALE}/custom-solutions/oem-odm`, changeFrequency: "monthly" as const, priority: 0.7 },
    // Product category landing pages
    { url: `${BASE_URL}/${LOCALE}/products/acrylic-displays-2`, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/products/acrylic-boxes-2`, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/products/acrylic-signs-2`, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/products/acrylic-trays-shelves`, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/products/protective-products-2`, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/products/acrylic-furniture`, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/products/acrylic-trophies`, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/products/acrylic-accessories`, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/products/custom-acrylic-products`, changeFrequency: "weekly" as const, priority: 0.8 },
    // Capabilities
    { url: `${BASE_URL}/${LOCALE}/services/laser-cutting`, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/services/cnc-machining`, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/services/diamond-polishing`, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/services/uv-printing`, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/services/bonding-assembly`, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/${LOCALE}/services/oem-project-support`, changeFrequency: "monthly" as const, priority: 0.8 },
    // Legal pages are deliberately NOT in the sitemap.
    //
    // They carry 103–185 words of boilerplate each (terms 105, refund 103,
    // shipping 103, privacy 185 — measured 2026-12-08). They are linked from
    // the footer on every page, so Google finds and crawls them anyway, but
    // listing them here spends crawl budget on pages that have no business
    // ranking. They are `noindex, follow` (see the page metadata), which
    // keeps the links they carry flowing while taking them out of the index.
  ].map((r) => ({ ...r, url: toLoc(r.url), lastModified: new Date() }));

  const products = await getProducts({ strict: true });
  const productRoutes = products
    // The slug is checked *after* the rename, so a product still stored under
    // "1" is listed at the URL it will have once the migration has run.
    .map((p) => ({ ...p, slug: canonicalSlug(p.slug, PRODUCT_SLUG_RENAMES) }))
    .filter((p) => isUsableSlug(p.slug))
    .map((p) => ({
      url: toLoc(`${BASE_URL}/${LOCALE}/products/${p.slug}`),
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }));

  const projects = await getCaseStudies({ strict: true });
  const projectRoutes = projects
    .filter((c) => isUsableSlug(c.slug))
    .map((c) => ({
      url: toLoc(`${BASE_URL}/${LOCALE}/projects/${c.slug}`),
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }));

  const blogs = await getBlogPosts({ strict: true });
  const blogRoutes = blogs
    .map((b) => ({ ...b, slug: canonicalSlug(b.slug, BLOG_SLUG_RENAMES) }))
    .filter((b) => isUsableSlug(b.slug))
    .map((b) => ({
      url: toLoc(`${BASE_URL}/${LOCALE}/blog/${b.slug}`),
      lastModified: new Date(b.date || new Date()),
      changeFrequency: "weekly" as const,
      priority: 0.5,
    }));

  // Blog category pages — only for categories that actually have posts, so
  // Google never crawls an empty hub. Derived from the live blog rows so a
  // newly used category is picked up without a code change.
  const usedCategories = new Set(
    blogs.map((b) => (b.category || "").trim().toLowerCase()).filter(Boolean)
  );
  const categoryRoutes = BLOG_CATEGORIES.filter((c) =>
    usedCategories.has(c.name.toLowerCase())
  ).map((c) => ({
    url: toLoc(`${BASE_URL}${blogCategoryPath(c.slug)}`),
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  // Buying guides
  const guides = await getGuides({ strict: true });
  const guideRoutes = guides
    .filter((g) => isUsableSlug(g.slug))
    .map((g) => ({
      url: toLoc(`${BASE_URL}/${LOCALE}/blog/guides/${g.slug}`),
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }));

  return [
    ...staticRoutes,
    ...productRoutes,
    ...projectRoutes,
    ...blogRoutes,
    ...categoryRoutes,
    ...guideRoutes,
  ];
}
