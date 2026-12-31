import EditableBody from "@/components/shared/EditableBody";
import { getTranslations } from "next-intl/server";
import { withPageSeo, getPageSeoOverride, pickSeoH1, pickSeoIntro } from "@/lib/page-seo-overrides";
import type { Metadata } from "next";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import BlogCard from "@/components/blog/BlogCard";
import SchemaOrg from "@/components/shared/SchemaOrg";
import {
  generateItemListSchema,
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
} from "@/lib/schema";
import { getBlogPosts, getGuides } from "@/lib/data-store";
import { SITE_URL } from "@/lib/utils";
import { blogPath } from "@/lib/urls";
import { BLOG_CATEGORIES, blogCategoryPath } from "@/lib/blog-categories";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/blog", {
    title: "Knowledge Center",
    description: "Explore practical guides, design ideas, material knowledge and manufacturing insights for custom acrylic projects.",
  });
}

export default async function BlogPage() {
  const seo = await getPageSeoOverride("/en/blog");
  const t = await getTranslations("blog");
  const allPosts = await getBlogPosts();

  // Newest first. `getBlogPosts()` returns rows in whatever order Supabase
  // hands them back — no ORDER BY, so it is physical row order, and a newly
  // published post is appended to the end of the table. That put the newest
  // article at the bottom of "Latest Articles", which read as "my post did
  // not publish". `date` is YYYY-MM-DD text, so lexicographic order is
  // chronological; Array.prototype.sort is stable, so posts sharing a date
  // keep their existing relative order.
  //
  // Sorted here rather than in getBlogPosts() on purpose: the homepage takes
  // posts.slice(0, 2) for its "Industry Insights" block, and reordering that
  // would change which two articles the homepage shows.
  const posts = [...allPosts].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  // Only show a category chip when it actually has posts, so an empty
  // taxonomy bucket never sends visitors to a dead category page.
  const categoryCounts = new Map<string, number>();
  for (const p of posts) {
    const name = (p.category || "").trim();
    if (name) categoryCounts.set(name, (categoryCounts.get(name) || 0) + 1);
  }
  const activeCategories = BLOG_CATEGORIES.filter((c) => categoryCounts.get(c.name));

  const guides = await getGuides();

  // blogPath() applies the pending-rename table and keeps the mandatory
  // locale prefix, so the list always points at the URL the article lives at.
  const itemListSchema = generateItemListSchema(
    posts.map((p) => ({
      name: p.title,
      url: `${SITE_URL}${blogPath(p.slug)}`,
    }))
  );
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: SITE_URL },
    { name: "Knowledge Center", url: `${SITE_URL}/blog` },
  ]);

  return (
    <>
      <SchemaOrg
        data={[
          generateCollectionPageSchema({
            name: "Knowledge Center",
            description:
              "Practical guides, design ideas, material knowledge and manufacturing insights for custom acrylic projects.",
            url: `${SITE_URL}/en/blog`,
          }),
          itemListSchema,
          breadcrumbSchema,
        ]}
      />

      {/* ========== HERO ========== */}
      <section className="relative bg-white" aria-labelledby="knowledge-hero">
        <Container className="py-12 lg:py-16">
          <Breadcrumb items={[{ label: "Home", href: "/en" }, { label: "Knowledge Center" }]} />
          <div className="mt-6 max-w-3xl">
            <h1 id="knowledge-hero" className="text-4xl font-bold tracking-tight text-[#0F2744] sm:text-5xl lg:text-[56px] lg:leading-tight">{pickSeoH1("/en/blog", "Knowledge Center", seo)}</h1>
            <p className="mt-4 text-base text-gray-500 leading-relaxed sm:text-lg">{pickSeoIntro("/en/blog", "Explore practical guides, design ideas, material knowledge and manufacturing insights for custom acrylic projects.", seo)}</p>
          </div>
        </Container>
      </section>

      {/* ========== FEATURED GUIDES ========== */}
      <EditableBody path={`/en/blog`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <section className="bg-gray-50" aria-labelledby="guides-heading">
        <Container className="py-16 lg:py-20">
          <div className="mb-12">
            <h2 id="guides-heading" className="text-3xl font-bold text-[#0F2744] sm:text-4xl">Featured Guides</h2>
            <p className="mt-3 text-gray-500 max-w-2xl leading-relaxed">
              Explore our most popular resources to help you plan and specify custom acrylic projects.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            {guides.map((guide) => (
              <Link
                key={guide.slug}
                href={`/en/blog/guides/${guide.slug}`}
                className="group rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
              >
                <div className={`aspect-[16/9] bg-gradient-to-br ${guide.imageColor || "from-blue-100 to-blue-200/60"} flex items-center justify-center relative`}>
                  {guide.image ? (
                    <img src={guide.image} alt={guide.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <svg className="w-12 h-12 text-gray-400/25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                    </svg>
                  )}
                </div>
                <div className="p-5 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#0F2744] group-hover:text-blue-700 transition-colors">{guide.title}</h3>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0F2744] group-hover:text-blue-700 transition-colors shrink-0">
                    Learn More
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* ========== ARTICLES ========== */}
      <Container className="py-16 lg:py-20">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-[#0F2744] sm:text-4xl">Latest Articles</h2>
          <p className="mt-3 text-gray-500 max-w-2xl leading-relaxed">
            Practical guides, design insights, and manufacturing knowledge for custom acrylic projects.
          </p>
        </div>

        {/* Category filter — each chip is a real, indexable category page */}
        <nav aria-label="Filter articles by category" className="mb-10 flex flex-wrap gap-2">
          <Link
            href="/en/blog"
            aria-current="page"
            className="rounded-full border border-[#0F2744] bg-[#0F2744] px-4 py-2 text-xs font-medium text-white"
          >
            All articles ({posts.length})
          </Link>
          {activeCategories.map((c) => (
            <Link
              key={c.slug}
              href={blogCategoryPath(c.slug)}
              className="rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-600 hover:border-[#0F2744] hover:text-[#0F2744] transition-colors"
            >
              {c.name} ({categoryCounts.get(c.name)})
            </Link>
          ))}
        </nav>

        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <BlogCard key={post.slug} post={post} />
          ))}
        </div>
      </Container>

      {/* ========== FINAL CTA ========== */}
      </EditableBody>
      <section className="bg-white" aria-labelledby="blog-cta">
        <Container className="py-20 lg:py-28">
          <div className="max-w-[640px] mx-auto text-center">
            <h2 id="blog-cta" className="text-3xl font-bold text-[#0F2744] sm:text-4xl lg:text-5xl">
              Need Help With Your Acrylic Project?
            </h2>
            <p className="mt-5 text-base text-gray-500 leading-relaxed sm:text-lg">
              Whether you're planning a new product or looking for technical
              guidance, we're here to help.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center" role="group" aria-label="Call to action buttons">
              <Link href="/en/contact" className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2744] px-8 py-4 text-sm font-semibold text-white hover:bg-[#1a3a5c] transition-colors shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2">
                Request a Quote
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
              </Link>
              <Link href="/en/contact" className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#0F2744] bg-white px-8 py-4 text-sm font-semibold text-[#0F2744] hover:bg-blue-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg>
                Upload Your Drawing
              </Link>
            </div>
            <p className="mt-8 text-sm text-gray-400">
              Our team typically responds within one business day.
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
