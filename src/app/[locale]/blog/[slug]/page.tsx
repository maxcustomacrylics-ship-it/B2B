import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import SchemaOrg from "@/components/shared/SchemaOrg";
import {
  generateArticleSchema,
  generateBreadcrumbSchema,
} from "@/lib/schema";
import { safeJsonLd } from "@/lib/jsonld";
import { buildOpenGraph } from "@/lib/opengraph";
import { getBlogBySlug, getBlogPosts, getProducts } from "@/lib/data-store";
import { correctBlogLink, getRelatedPosts, getRelatedProducts } from "@/lib/blog-links";
import { BLOG_SLUG_RENAMES, canonicalSlug } from "@/lib/slug-renames";
import { blogPath, productPath } from "@/lib/urls";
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

  return {
    title: post.title,
    description: post.excerpt,
    openGraph: buildOpenGraph({
      title: post.title,
      description: post.excerpt,
      path: blogPath(slug),
      images: post.images?.[0] ? [post.images[0]] : undefined,
      type: "article",
    }),
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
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
            <span className="font-medium text-primary-600 uppercase">
              {post.category}
            </span>
            <span className="text-border">|</span>
            <span className="text-muted">{post.date}</span>
          </div>

          <h1 className="mt-3 text-3xl font-bold text-foreground sm:text-4xl">
            {post.title}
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
            {(() => {
              // Inline formatter: [text](url) → link, **text** → bold
              function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
                const re = /(\[.+?\]\(.+?\)|\*\*[^*]+\*\*)/g;
                const parts = text.split(re);
                return parts.map((part, j) => {
                  if (!part) return null;
                  // Link: [text](url)
                  if (part.startsWith("[")) {
                    const m = part.match(/^\[(.+?)\]\((.+?)\)$/);
                    if (m) {
                      // Correct the links that point at the wrong target or
                      // carry an anchor text that misdescribes it.
                      const link = correctBlogLink(postSlug, m[1], m[2]);
                      // Internal links open in the same tab; only genuinely
                      // external links open a new one. Opening internal links
                      // in a new tab breaks the back button and splits the
                      // article → product → enquiry path across tabs.
                      const isExternal =
                        /^https?:\/\//i.test(link.href) &&
                        !/^https?:\/\/(www\.)?maxcustomacrylics\.com/i.test(link.href);
                      return (
                        <a
                          key={`${keyPrefix}-a-${j}`}
                          href={link.href}
                          {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                          className="text-primary-600 hover:underline font-medium"
                        >
                          {renderInline(link.anchor, `${keyPrefix}-a-${j}`)}
                        </a>
                      );
                    }
                  }
                  // Bold: **text**
                  if (part.startsWith("**") && part.endsWith("**")) {
                    return <strong key={`${keyPrefix}-b-${j}`}>{renderInline(part.slice(2, -2), `${keyPrefix}-b-${j}`)}</strong>;
                  }
                  // Plain text
                  return <span key={`${keyPrefix}-s-${j}`}>{part}</span>;
                });
              }

              // Pre-group consecutive table rows and bullet lists into blocks
              const lines = post.content.split("\n");
              const blocks: {
                type: "line" | "table" | "list";
                data: string | string[];
              }[] = [];
              for (let li = 0; li < lines.length; li++) {
                const l = lines[li];
                const isTableRow = /^\|.+\|/.test(l) && l.split("|").filter(Boolean).length >= 2;
                const isBullet = /^- /.test(l);
                if (isTableRow) {
                  const group: string[] = [];
                  while (li < lines.length && /^\|.+\|/.test(lines[li])) {
                    group.push(lines[li]);
                    li++;
                  }
                  li--;
                  blocks.push({ type: "table", data: group });
                } else if (isBullet) {
                  // Group consecutive bullets so they render inside a real
                  // <ul> — a bare <li> without a list parent is invalid HTML.
                  const group: string[] = [];
                  while (li < lines.length && /^- /.test(lines[li])) {
                    group.push(lines[li].replace(/^- /, ""));
                    li++;
                  }
                  li--;
                  blocks.push({ type: "list", data: group });
                } else {
                  blocks.push({ type: "line", data: l });
                }
              }

              return blocks.map((block, bi) => {
                // ── List block: consecutive bullets inside a real <ul> ──
                if (block.type === "list") {
                  return (
                    <ul key={`ul-${bi}`} className="ml-5 list-disc space-y-1.5 text-muted leading-relaxed">
                      {(block.data as string[]).map((item, ii) => (
                        <li key={`li-${bi}-${ii}`}>{renderInline(item, `li-${bi}-${ii}`)}</li>
                      ))}
                    </ul>
                  );
                }

                // ── Table block: multi-column markdown table ──
                if (block.type === "table") {
                  const rows = (block.data as string[]).map(r =>
                    r.split("|").slice(1, -1).map(c => c.trim())
                  );
                  const separatorIdx = rows.findIndex(r => r.every(c => /^:?-{2,}:?$/.test(c)));
                  const header = separatorIdx > 0 ? rows[0] : null;
                  const body = separatorIdx > 0 ? rows.slice(separatorIdx + 1) : rows;
                  if (!header) {
                    // No header — render as simple key-value rows (legacy 2-col)
                    return rows.map((r, j) => {
                      if (r.length < 2) return null;
                      return (
                        <div key={`t-${bi}-${j}`} className="flex justify-between py-1.5 text-sm border-b border-border">
                          <span className="text-muted">{renderInline(r[0], `t1-${bi}-${j}`)}</span>
                          <span className="font-medium text-foreground">{renderInline(r.slice(1).join(" "), `t2-${bi}-${j}`)}</span>
                        </div>
                      );
                    });
                  }
                  return (
                    <div key={`tbl-${bi}`} className="my-6 overflow-x-auto">
                      <table className="w-full text-sm border-collapse">
                        <thead>
                          <tr className="bg-gray-50">
                            {header.map((h, j) => (
                              <th key={j} className="px-4 py-3 text-left font-semibold text-[#0F2744] border-b-2 border-gray-200">
                                {renderInline(h, `th-${bi}-${j}`)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {body.map((r, j) => (
                            <tr key={j} className="hover:bg-gray-50/50">
                              {r.map((c, k) => (
                                <td key={k} className="px-4 py-3 text-gray-600 border-b border-gray-100">
                                  {renderInline(c, `td-${bi}-${j}-${k}`)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                }

                const line = block.data as string;
                const i = bi;
                // ── Image markers: {{image:0}}, {{image:1}} etc. (supports : and ：) ──
                const markerRe = /\{\{image[:：](\d+)\}\}/g;
                const markers = [...line.matchAll(markerRe)];

                if (markers.length > 0) {
                  const cleanText = line.replace(markerRe, "").trim();
                  const validImages = markers
                    .map(m => ({ idx: parseInt(m[1], 10), url: post.images?.[parseInt(m[1], 10)] }))
                    .filter(m => m.url);

                  if (!cleanText) {
                    return validImages.map((m, j) => (
                      <figure key={`${i}-${j}`} className="my-6">
                        <img src={m.url} alt={`${post.title} — image ${m.idx + 1}`} className="w-full rounded-xl object-cover" />
                      </figure>
                    ));
                  }

                  return (
                    <div key={i}>
                      <p className="text-muted leading-relaxed mt-2">{renderInline(cleanText, `l${i}`)}</p>
                      {validImages.map((m, j) => (
                        <figure key={`${i}-img-${j}`} className="my-4">
                          <img src={m.url} alt={`${post.title} — image ${m.idx + 1}`} className="w-full rounded-xl object-cover" />
                        </figure>
                      ))}
                    </div>
                  );
                }

                if (line.startsWith("# ")) {
                  // Rendered as an h2 — the page already has an h1 with the
                  // article title, and a second h1 breaks the heading outline.
                  return (
                    <h2 key={i} className="text-3xl font-bold text-foreground mt-10 mb-4">
                      {renderInline(line.replace("# ", ""), `h2-${i}`)}
                    </h2>
                  );
                }
                if (line.startsWith("## ")) {
                  return (
                    <h2 key={i} className="text-2xl font-bold text-foreground mt-8 mb-4">
                      {renderInline(line.replace("## ", ""), `h2-${i}`)}
                    </h2>
                  );
                }
                if (line.startsWith("### ")) {
                  return (
                    <h3 key={i} className="text-xl font-semibold text-foreground mt-6 mb-3">
                      {renderInline(line.replace("### ", ""), `h3-${i}`)}
                    </h3>
                  );
                }
                // `* Title` → h2, `** Title` → h3 (asterisk heading style)
                if (/^\*\s+/.test(line) && !/^\*\*/.test(line)) {
                  return (
                    <h2 key={i} className="text-2xl font-bold text-foreground mt-8 mb-4">
                      {renderInline(line.replace(/^\*\s+/, ""), `h2-${i}`)}
                    </h2>
                  );
                }
                if (/^\*\*\s+/.test(line)) {
                  return (
                    <h3 key={i} className="text-xl font-semibold text-foreground mt-6 mb-3">
                      {renderInline(line.replace(/^\*\*\s+/, ""), `h3-${i}`)}
                    </h3>
                  );
                }
                if (line.trim() === "") return <br key={i} />;
                return (
                  <p key={i} className="text-muted leading-relaxed mt-2">
                    {renderInline(line, `p-${i}`)}
                  </p>
                );
              });
            })()}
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
