import EditableBody from "@/components/shared/EditableBody";
import { notFound } from "next/navigation";
import { withPageSeo, getPageSeoOverride, pickSeoH1, pickSeoIntro } from "@/lib/page-seo-overrides";
import { getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import Button from "@/components/ui/Button";
import SchemaOrg from "@/components/shared/SchemaOrg";
import {
  generateArticleSchema,
  generateBreadcrumbSchema,
} from "@/lib/schema";
import { getCaseBySlug } from "@/lib/data-store";
import { buildOpenGraph } from "@/lib/opengraph";
import { SITE_URL } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCaseBySlug(slug);
  if (!c) return {};

  return withPageSeo(`/en/cases/${slug}`, {
    title: c.title,
    description: c.challenge,
    openGraph: buildOpenGraph({
      title: c.title,
      description: c.challenge,
      path: `/en/cases/${slug}`,
      images: c.image ? [c.image] : undefined,
      type: "article",
    }),
  });
}

export default async function CaseDetailPage({ params }: Props) {
  const { slug } = await params;
  const seo = await getPageSeoOverride(`/en/cases/${slug}`);
  const c = await getCaseBySlug(slug);
  if (!c) notFound();

  const t = await getTranslations("cases");

  const articleSchema = generateArticleSchema(c);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: SITE_URL },
    { name: "Case Studies", url: `${SITE_URL}/cases` },
    { name: c.title, url: `${SITE_URL}/cases/${c.slug}` },
  ]);

  return (
    <>
      <SchemaOrg data={[articleSchema, breadcrumbSchema]} />
      <Container className="py-12">
        <Breadcrumb
          items={[
            { label: "Home", href: "/en" },
            { label: t("title"), href: "/en/cases" },
            { label: c.title },
          ]}
        />

        <Link
          href="/en/cases"
          className="mt-6 inline-flex items-center gap-2 text-sm text-muted hover:text-primary-600 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("backToList")}
        </Link>

        <article className="mt-8 mx-auto max-w-3xl">
          <div className="flex gap-3 text-sm font-medium text-primary-600">
            <span>{c.industry}</span>
            <span className="text-border">|</span>
            <span>{c.client}</span>
          </div>

          <h1 className="mt-3 text-3xl font-bold text-foreground sm:text-4xl">
            {pickSeoH1(`/en/cases/${slug}`, c.title, seo)}
          </h1>
          {seo.firstParagraph?.trim() && (
            <p className="mt-4 text-muted leading-relaxed">{seo.firstParagraph.trim()}</p>
          )}

          <EditableBody path={`/en/cases/${slug}`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="mt-10 space-y-8">
            <section>
              <h2 className="text-xl font-semibold text-foreground">Challenge</h2>
              <p className="mt-2 text-muted leading-relaxed">{c.challenge}</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">{t("solution")}</h2>
              <p className="mt-2 text-muted leading-relaxed">{c.solution}</p>
            </section>

            <section>
              <h2 className="text-xl font-semibold text-foreground">Results</h2>
              <p className="mt-2 text-muted leading-relaxed">{c.results}</p>
            </section>
          </div>
          </EditableBody>
        </article>

        <div className="mt-16 text-center">
          <Button href="/en/contact" variant="primary">
            Start Your Project
          </Button>
        </div>
      </Container>
    </>
  );
}
