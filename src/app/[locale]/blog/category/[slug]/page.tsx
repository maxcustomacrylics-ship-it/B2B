import EditableBody from "@/components/shared/EditableBody";
import type { Metadata } from "next";
import { withPageSeo, getPageSeoOverride, pickSeoH1, pickSeoIntro } from "@/lib/page-seo-overrides";
import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import BlogCard from "@/components/blog/BlogCard";
import SchemaOrg from "@/components/shared/SchemaOrg";
import {
  generateItemListSchema,
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
} from "@/lib/schema";
import { getBlogPosts } from "@/lib/data-store";
import { SITE_URL } from "@/lib/utils";
import { blogPath } from "@/lib/urls";
import {
  BLOG_CATEGORIES,
  blogCategoryPath,
  categoryBySlug,
} from "@/lib/blog-categories";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const cat = categoryBySlug(slug);
  if (!cat) return { title: "Category not found" };
  const url = `${SITE_URL}${blogCategoryPath(cat.slug)}`;
  return withPageSeo(blogCategoryPath(cat.slug), {
    title: cat.title,
    description: cat.description,
    alternates: { canonical: url },
    openGraph: { title: cat.title, description: cat.description, url, type: "website" },
  });
}

export default async function BlogCategoryPage({ params }: Params) {
  const { slug } = await params;
  const seo = await getPageSeoOverride(blogCategoryPath(slug));
  const cat = categoryBySlug(slug);
  if (!cat) notFound();

  const allPosts = await getBlogPosts();
  const posts = allPosts
    .filter((p) => (p.category || "").trim().toLowerCase() === cat.name.toLowerCase())
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  const categoryUrl = `${SITE_URL}${blogCategoryPath(cat.slug)}`;
  const itemListSchema = generateItemListSchema(
    posts.map((p) => ({ name: p.title, url: `${SITE_URL}${blogPath(p.slug)}` }))
  );

  return (
    <>
      <SchemaOrg
        data={[
          generateCollectionPageSchema({
            name: cat.title,
            description: cat.description,
            url: categoryUrl,
          }),
          itemListSchema,
          generateBreadcrumbSchema([
            { name: "Home", url: SITE_URL },
            { name: "Knowledge Center", url: `${SITE_URL}/en/blog` },
            { name: cat.name, url: categoryUrl },
          ]),
        ]}
      />

      <section className="relative bg-white" aria-labelledby="category-hero">
        <Container className="py-12 lg:py-16">
          <Breadcrumb
            items={[
              { label: "Home", href: "/en" },
              { label: "Knowledge Center", href: "/en/blog" },
              { label: cat.name },
            ]}
          />
          <div className="mt-6 max-w-3xl">
            <span className="text-xs font-semibold uppercase tracking-wide text-primary-600">
              {cat.name}
            </span>
            <h1
              id="category-hero"
              className="mt-2 text-4xl font-bold tracking-tight text-[#0F2744] sm:text-5xl"
            >
              {pickSeoH1(blogCategoryPath(slug), cat.title, seo)}
            </h1>
            <p className="mt-4 text-base text-gray-500 leading-relaxed sm:text-lg">
              {pickSeoIntro(blogCategoryPath(slug), cat.description, seo)}
            </p>
          </div>
        </Container>
      </section>

      <EditableBody path={`/en/blog/category/${slug}`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <section className="bg-gray-50" aria-labelledby="category-list-heading">
        <Container className="py-16 lg:py-20">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h2 id="category-list-heading" className="text-2xl font-bold text-[#0F2744]">
              {posts.length} {posts.length === 1 ? "article" : "articles"}
            </h2>
            <Link
              href="/en/blog"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F2744] hover:text-blue-700 transition-colors"
            >
              View all articles
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
            </Link>
          </div>

          {/* Category switcher — kept above the article grid so visitors can
              jump to another category without scrolling to the bottom. */}
          <nav aria-label="Filter articles by category" className="mb-10 flex flex-wrap gap-2">
            <Link
              href="/en/blog"
              className="rounded-full border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-600 hover:border-[#0F2744] hover:text-[#0F2744] transition-colors"
            >
              All articles
            </Link>
            {BLOG_CATEGORIES.map((c) => (
              <Link
                key={c.slug}
                href={blogCategoryPath(c.slug)}
                aria-current={c.slug === cat.slug ? "page" : undefined}
                className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  c.slug === cat.slug
                    ? "border-[#0F2744] bg-[#0F2744] text-white"
                    : "border-gray-300 bg-white text-gray-600 hover:border-[#0F2744] hover:text-[#0F2744]"
                }`}
              >
                {c.name}
              </Link>
            ))}
          </nav>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <BlogCard key={post.slug} post={post} />
            ))}
          </div>
        </Container>
      </section>
      </EditableBody>
    </>
  );
}
