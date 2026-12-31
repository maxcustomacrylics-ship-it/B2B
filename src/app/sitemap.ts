import type { MetadataRoute } from "next";
import {
  getProducts,
  getCaseStudies,
  getBlogPosts,
  getGuides,
  getGuidesUpdatedAt,
} from "@/lib/data-store";
import { SITE_URL } from "@/lib/utils";
import { BLOG_SLUG_RENAMES, PRODUCT_SLUG_RENAMES, canonicalSlug } from "@/lib/slug-renames";
import { PART_PRODUCT_SLUGS } from "@/lib/category-groups";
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

type ChangeFrequency = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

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

// ─────────────────────────────────────────────────────────────────────────────
// lastmod
//
// Until 2026-12-25 every entry was stamped `new Date()` at request time, so
// the whole file claimed to have changed the moment Google fetched it. That
// is the one thing Google's sitemap documentation singles out as making
// lastmod worthless: "if lastmod is always the same or always current, Google
// ignores it". Meanwhile the blog entries already carried their real publish
// date, which is the right idea.
//
// The rule now is: a page's lastmod is the newest timestamp of the records it
// actually renders, and nothing else.
//   product page      → products.updated_at        (single-row saves bump one row)
//   project page      → case_studies.updated_at
//   blog post         → blog_posts.date
//   blog category     → newest post date in it
//   guide pages       → settings(guides_data).updated_at
//   category page     → newest product in that category
//   hub pages         → newest child record
//   code-only pages   → no lastmod at all (optional in the protocol; a made-up
//                       date is worse than an absent one)
//
// Why blog posts use `date` and not blog_posts.updated_at: the admin writes
// the blog table as one array (`saveBlogPosts`), so editing one post stamps
// every row with the same `updated_at` — all 19 posts were 2026-12-25T02:31
// after a single bulk save. That column cannot tell which post changed, so
// the publish date is the honest lower bound until single-post saves exist.
// ─────────────────────────────────────────────────────────────────────────────

/** Normalise a stored timestamp to a UTC midnight date; invalid or future → undefined. */
function toDay(value: unknown): Date | undefined {
  if (!value) return undefined;
  const d = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(d.getTime())) return undefined;
  const day = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  // A lastmod in the future is rejected by Google and flags the file as unreliable.
  return day.getTime() > Date.now() ? undefined : day;
}

/** Newest valid date among the candidates. */
function latest(...values: unknown[]): Date | undefined {
  let best: Date | undefined;
  for (const value of values) {
    const day = toDay(value);
    if (day && (!best || day > best)) best = day;
  }
  return best;
}

/** Build one sitemap entry, leaving `lastModified` out when there is no real date. */
function entry(
  url: string,
  changeFrequency: ChangeFrequency,
  priority: number,
  lastModified?: Date,
): MetadataRoute.Sitemap[number] {
  return {
    url: toLoc(url),
    ...(lastModified ? { lastModified } : {}),
    changeFrequency,
    priority,
  };
}

/**
 * Which live record set each hub page renders. `undefined` means the page copy
 * lives in code (and in some cases in the database schema rather than a row),
 * so there is no per-page date to report.
 */
type RecordSource = "products" | "projects" | "blog" | "guides";

const STATIC_PAGES: {
  path: string;
  changeFrequency: ChangeFrequency;
  priority: number;
  source?: RecordSource;
}[] = [
  { path: `/${LOCALE}`, changeFrequency: "weekly", priority: 1, source: "products" },
  { path: `/${LOCALE}/products`, changeFrequency: "weekly", priority: 0.9, source: "products" },
  { path: `/${LOCALE}/projects`, changeFrequency: "monthly", priority: 0.8, source: "projects" },
  { path: `/${LOCALE}/blog`, changeFrequency: "weekly", priority: 0.8, source: "blog" },
  // Hub pages that were missing entirely — /en/blog/guides returned 404,
  // leaving 4 guide pages orphaned.
  { path: `/${LOCALE}/blog/guides`, changeFrequency: "monthly", priority: 0.8, source: "guides" },
  { path: `/${LOCALE}/materials`, changeFrequency: "monthly", priority: 0.7 },
  { path: `/${LOCALE}/about`, changeFrequency: "monthly", priority: 0.8 },
  { path: `/${LOCALE}/contact`, changeFrequency: "monthly", priority: 0.7 },
  { path: `/${LOCALE}/quote`, changeFrequency: "monthly", priority: 0.8 },
  { path: `/${LOCALE}/capabilities`, changeFrequency: "monthly", priority: 0.7 },
  { path: `/${LOCALE}/manufacturing`, changeFrequency: "monthly", priority: 0.7 },
  { path: `/${LOCALE}/services`, changeFrequency: "monthly", priority: 0.8 },
  // Custom solutions
  { path: `/${LOCALE}/custom-solutions`, changeFrequency: "monthly", priority: 0.8 },
  { path: `/${LOCALE}/custom-solutions/fabrication`, changeFrequency: "monthly", priority: 0.7 },
  { path: `/${LOCALE}/custom-solutions/oem-odm`, changeFrequency: "monthly", priority: 0.7 },
  // Service detail pages: static route folders in src/app/[locale]/services/*.
  { path: `/${LOCALE}/services/laser-cutting`, changeFrequency: "monthly", priority: 0.8 },
  { path: `/${LOCALE}/services/cnc-machining`, changeFrequency: "monthly", priority: 0.8 },
  { path: `/${LOCALE}/services/diamond-polishing`, changeFrequency: "monthly", priority: 0.8 },
  { path: `/${LOCALE}/services/uv-printing`, changeFrequency: "monthly", priority: 0.8 },
  { path: `/${LOCALE}/services/bonding-assembly`, changeFrequency: "monthly", priority: 0.8 },
  { path: `/${LOCALE}/services/oem-project-support`, changeFrequency: "monthly", priority: 0.8 },
  // Legal pages are deliberately NOT in the sitemap.
  //
  // They carry 103–185 words of boilerplate each (terms 105, refund 103,
  // shipping 103, privacy 185 — measured 2026-12-08). They are linked from
  // the footer on every page, so Google finds and crawls them anyway, but
  // listing them here spends crawl budget on pages that have no business
  // ranking. They are `noindex, follow` (see the page metadata), which
  // keeps the links they carry flowing while taking them out of the index.
];

/**
 * Product-category value behind each category landing page. Mirrors the
 * `oldCats` field of `catMap` in src/app/[locale]/products/[slug]/page.tsx —
 * if a category is re-mapped there, update it here too.
 */
const CATEGORY_PAGE_CATEGORIES: { slug: string; categories: string[] }[] = [
  { slug: "acrylic-displays-2", categories: ["acrylic-displays"] },
  { slug: "acrylic-boxes-2", categories: ["acrylic-boxes"] },
  { slug: "acrylic-signs-2", categories: ["acrylic-signage"] },
  { slug: "acrylic-trays-shelves", categories: ["acrylic-home-office"] },
  { slug: "protective-products-2", categories: ["acrylic-protective"] },
  { slug: "acrylic-furniture", categories: ["acrylic-furniture"] },
  { slug: "acrylic-trophies", categories: ["acrylic-trophies"] },
  { slug: "acrylic-accessories", categories: ["acrylic-accessories"] },
  { slug: "custom-acrylic-keychain", categories: ["acrylic-keychains"] },
  { slug: "custom-acrylic-parts", categories: [] },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getProducts({ strict: true });
  const projects = await getCaseStudies({ strict: true });
  const blogs = await getBlogPosts({ strict: true });
  const guides = await getGuides({ strict: true });
  const guidesUpdatedAt = await getGuidesUpdatedAt();

  // Apply slug renames before anything reads a slug, so a product still stored
  // under an old slug is listed at the URL it will have.
  const productRows = products
    .map((p) => ({ ...p, slug: canonicalSlug(p.slug, PRODUCT_SLUG_RENAMES) }))
    .filter((p) => isUsableSlug(p.slug));
  // BLOG_SLUG_RENAMES maps the DB row "acrylic-sustainability-recycling" to
  // "uv-resistant-acrylic-board-buying-guide", which now 301s to
  // "uv-resistant-vs-standard-acrylic-difference". Never hand Google a URL
  // that redirects — list only the canonical destination.
  const RETIRED_BLOG_SLUGS = new Set(["uv-resistant-acrylic-board-buying-guide"]);
  const blogRows = blogs
    .map((b) => ({ ...b, slug: canonicalSlug(b.slug, BLOG_SLUG_RENAMES) }))
    .filter((b) => isUsableSlug(b.slug) && !RETIRED_BLOG_SLUGS.has(b.slug));

  const sourceLastMod: Record<RecordSource, Date | undefined> = {
    products: latest(...productRows.map((p) => p.updatedAt ?? p.createdAt)),
    projects: latest(...projects.map((c) => c.updatedAt ?? c.createdAt)),
    // Publish date, not updated_at — see the lastmod note at the top.
    blog: latest(...blogRows.map((b) => b.date)),
    guides: toDay(guidesUpdatedAt),
  };

  // The homepage also shows the newest guides, so it moves when they do.
  const homeLastMod = latest(sourceLastMod.products, sourceLastMod.projects, sourceLastMod.blog, sourceLastMod.guides);

  const staticRoutes: MetadataRoute.Sitemap = STATIC_PAGES.map((page) => {
    const lastModified =
      page.path === `/${LOCALE}`
        ? homeLastMod
        : page.source
          ? sourceLastMod[page.source]
          : undefined;
    return entry(`${BASE_URL}${page.path}`, page.changeFrequency, page.priority, lastModified);
  });

  const categoryRoutes: MetadataRoute.Sitemap = CATEGORY_PAGE_CATEGORIES.map(({ slug, categories }) => {
    const inCategory = slug === "custom-acrylic-parts"
      ? productRows.filter((p) => PART_PRODUCT_SLUGS.has(p.slug))
      : productRows.filter((p) => categories.includes(p.category));
    const lastModified = latest(...inCategory.map((p) => p.updatedAt ?? p.createdAt));
    return entry(`${BASE_URL}/${LOCALE}/products/${slug}`, "weekly", 0.8, lastModified);
  });

  const productRoutes: MetadataRoute.Sitemap = productRows.map((p) =>
    entry(
      `${BASE_URL}/${LOCALE}/products/${p.slug}`,
      "monthly",
      0.6,
      toDay(p.updatedAt ?? p.createdAt),
    ),
  );

  const projectRoutes: MetadataRoute.Sitemap = projects
    .filter((c) => isUsableSlug(c.slug))
    .map((c) =>
      entry(
        `${BASE_URL}/${LOCALE}/projects/${c.slug}`,
        "monthly",
        0.6,
        toDay(c.updatedAt ?? c.createdAt),
      ),
    );

  const blogRoutes: MetadataRoute.Sitemap = blogRows.map((b) =>
    entry(`${BASE_URL}/${LOCALE}/blog/${b.slug}`, "weekly", 0.5, toDay(b.date)),
  );

  // Blog category pages — only for categories that actually have posts, so
  // Google never crawls an empty hub. Derived from the live blog rows so a
  // newly used category is picked up without a code change.
  const usedCategories = new Set(
    blogRows.map((b) => (b.category || "").trim().toLowerCase()).filter(Boolean),
  );
  const blogCategoryRoutes: MetadataRoute.Sitemap = BLOG_CATEGORIES.filter((c) =>
    usedCategories.has(c.name.toLowerCase()),
  ).map((c) => {
    const inCategory = blogRows.filter(
      (b) => (b.category || "").trim().toLowerCase() === c.name.toLowerCase(),
    );
    return entry(
      `${BASE_URL}${blogCategoryPath(c.slug)}`,
      "weekly",
      0.6,
      latest(...inCategory.map((b) => b.date)),
    );
  });

  // Buying guides — one settings row holds all of them.
  const guideRoutes: MetadataRoute.Sitemap = guides
    .filter((g) => isUsableSlug(g.slug))
    .map((g) =>
      entry(
        `${BASE_URL}/${LOCALE}/blog/guides/${g.slug}`,
        "monthly",
        0.6,
        sourceLastMod.guides,
      ),
    );

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...productRoutes,
    ...projectRoutes,
    ...blogRoutes,
    ...blogCategoryRoutes,
    ...guideRoutes,
  ];
}
