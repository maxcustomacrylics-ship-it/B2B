import EditableBody from "@/components/shared/EditableBody";
import { notFound } from "next/navigation";
import { withPageSeo, getPageSeoOverride, pickSeoH1, pickSeoIntro } from "@/lib/page-seo-overrides";
import { getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import BlogContentRenderer from "@/components/blog/BlogContentRenderer";
import Breadcrumb from "@/components/ui/Breadcrumb";
import SchemaOrg from "@/components/shared/SchemaOrg";
import {
  generateArticleSchema,
  generateBreadcrumbSchema,
} from "@/lib/schema";
import { safeJsonLd } from "@/lib/jsonld";
import { buildOpenGraph } from "@/lib/opengraph";
import { getBlogBySlug, getBlogPosts, getProducts } from "@/lib/data-store";
import { getRelatedPosts, getRelatedProducts } from "@/lib/blog-links";
import { BLOG_SLUG_RENAMES, canonicalSlug } from "@/lib/slug-renames";
import { blogPath, productPath } from "@/lib/urls";
import { categoryByName, blogCategoryPath } from "@/lib/blog-categories";
import { SITE_URL } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogBySlug(slug);
  if (!post) return {};

  return withPageSeo(`/en/blog/${slug}`, {
    title: post.title,
    description: post.excerpt,
    openGraph: buildOpenGraph({
      title: post.title,
      description: post.excerpt,
      path: blogPath(slug),
      images: post.images?.[0] ? [post.images[0]] : undefined,
      type: "article",
    }),
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const seo = await getPageSeoOverride(`/en/blog/${slug}`);
  const post = await getBlogBySlug(slug);
  if (!post) notFound();

  const t = await getTranslations("blog");

  const articleSchema = generateArticleSchema(post);

  // SEO-RULES §2.5: every article links to at least three sibling articles
  // and two product pages. The article bodies do not do that reliably, so the
  // module below the article supplies them.
  // The database keeps the old slug until the Batch 2 migration runs, and the
  // new slug afterwards. Key the corrections on the canonical slug so they
  // apply in either state.
  const postSlug = canonicalSlug(post.slug, BLOG_SLUG_RENAMES);
  const category = categoryByName(post.category);
  const relatedPosts = getRelatedPosts(post, await getBlogPosts(), 3);
  const relatedProducts = getRelatedProducts(post, await getProducts(), 3);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: SITE_URL },
    { name: "Blog", url: `${SITE_URL}/en/blog` },
    { name: post.title, url: `${SITE_URL}${blogPath(post.slug)}` },
  ]);

  return (
    <>
      <SchemaOrg data={[articleSchema, breadcrumbSchema]} />
      <Container className="py-12">
        <Breadcrumb
          items={[
            { label: "Home", href: "/en" },
            { label: "Blog", href: "/en/blog" },
            { label: post.title },
          ]}
        />

        <Link
          href="/en/blog"
          className="mt-6 inline-flex items-center gap-2 text-sm text-muted hover:text-primary-600 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("backToBlog")}
        </Link>

        {/* Cover Image */}
        {post.images?.[0] && (
          <div className="mt-8 mx-auto max-w-3xl">
            <Image
              src={post.images[0]}
              alt={post.title}
              width={1200}
              height={675}
              sizes="(max-width: 768px) 100vw, 768px"
              className="w-full rounded-xl object-cover aspect-video"
              priority
            />
          </div>
        )}

        <article className="mt-8 mx-auto max-w-3xl">
          <div className="flex items-center gap-3 text-sm">
            {category ? (
              <Link
                href={blogCategoryPath(category.slug)}
                className="font-medium text-primary-600 uppercase hover:underline"
              >
                {post.category}
              </Link>
            ) : (
              <span className="font-medium text-primary-600 uppercase">{post.category}</span>
            )}
            <span className="text-border">|</span>
            <span className="text-muted">{post.date}</span>
          </div>

          <h1 className="mt-3 text-3xl font-bold text-foreground sm:text-4xl">
            {pickSeoH1(`/en/blog/${slug}`, post.title, seo)}
          </h1>

          <div className="mt-6 flex items-center gap-3 border-b border-border pb-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 text-sm font-medium text-primary-600">
              {post.author.charAt(0)}
            </div>
            <div>
              <div className="font-medium text-foreground text-sm">
                {post.author}
              </div>
              <div className="text-xs text-muted">Author</div>
            </div>
          </div>

          <div className="mt-8 prose prose-gray max-w-none">
            <EditableBody path={`/en/blog/${slug}`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <BlogContentRenderer
              content={post.content}
              images={post.images}
              title={post.title}
              postSlug={postSlug}
              firstParagraphOverride={pickSeoIntro(`/en/blog/${slug}`, "", seo)}
            />
            </EditableBody>
          </div>

        </article>

        {/* FAQ Section */}
        {post.faq && post.faq.length > 0 && (
          <section className="mt-12 max-w-3xl mx-auto" aria-labelledby="faq-heading">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              "mainEntity": post.faq.map(f => ({
                "@type": "Question",
                "name": f.question,
                "acceptedAnswer": { "@type": "Answer", "text": f.answer },
              })),
            }) }} />
            <h2 id="faq-heading" className="text-2xl font-bold text-[#0F2744] mb-6">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {post.faq.map((item, i) => (
                <details key={i} className="group rounded-xl border border-gray-200 bg-white" open={i === 0}>
                  <summary className="px-5 py-4 cursor-pointer text-sm font-semibold text-[#0F2744] hover:text-blue-700 transition-colors flex items-center justify-between [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <span className="text-gray-300 group-open:rotate-45 transition-transform text-lg shrink-0 ml-3">+</span>
                  </summary>
                  <div className="px-5 pb-4 text-sm text-gray-500 leading-relaxed">{item.answer}</div>
                </details>
              ))}
            </div>
          </section>
        )}

        {/* Related reading + products */}
        {(relatedPosts.length > 0 || relatedProducts.length > 0) && (
          <section className="mt-12 max-w-3xl mx-auto" aria-labelledby="related-heading">
            <h2 id="related-heading" className="text-2xl font-bold text-[#0F2744] mb-6">
              Related reading and products
            </h2>

            {relatedPosts.length > 0 && (
              <div className="mb-8">
                <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-gray-400 mb-3">
                  More guides
                </h3>
                <ul className="space-y-2">
                  {relatedPosts.map((rp) => (
                    <li key={rp.slug}>
                      <Link
                        href={blogPath(rp.slug)}
                        className="text-primary-600 hover:underline font-medium"
                      >
                        {rp.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {relatedProducts.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-[0.15em] text-gray-400 mb-3">
                  Products in this guide
                </h3>
                <ul className="space-y-2">
                  {relatedProducts.map((rp) => (
                    <li key={rp.slug}>
                      <Link
                        href={productPath(rp.slug)}
                        className="text-primary-600 hover:underline font-medium"
                      >
                        {rp.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* CTA */}
        <div className="mt-16 rounded-xl bg-[#0F2744] p-8 text-center text-white max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold">Need a Custom Acrylic Solution?</h2>
          <p className="mt-2 text-blue-200 max-w-xl mx-auto">Our engineering team will review your requirements and provide a detailed quotation within 24 hours.</p>
          <div className="mt-6"><Link href="/en/contact" className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-[#0F2744] hover:bg-blue-50">Request a Quote</Link></div>
        </div>
      </Container>
    </>
  );
}
