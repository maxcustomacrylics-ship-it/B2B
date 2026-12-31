import EditableBody from "@/components/shared/EditableBody";
import { getTranslations } from "next-intl/server";
import { withPageSeo, getPageSeoOverride, pickSeoH1, pickSeoIntro } from "@/lib/page-seo-overrides";
import type { Metadata } from "next";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import QuoteCalculator from "@/components/products/QuoteCalculator";
import SchemaOrg from "@/components/shared/SchemaOrg";
import { generateBreadcrumbSchema, generateOrganizationSchema } from "@/lib/schema";
import { buildOpenGraph } from "@/lib/opengraph";
import { getSettings } from "@/lib/data-store";
import { SITE_URL } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("quote");

  return withPageSeo("/en/quote", {
    title: t("title"),
    description: t("subtitle"),
    openGraph: buildOpenGraph({
      title: `${t("title")} | Max Custom Acrylics`,
      description: t("subtitle"),
      path: "/en/quote",
    }),
  });
}

export default async function QuotePage() {
  const seo = await getPageSeoOverride("/en/quote");
  const t = await getTranslations("quote");
  const settings = await getSettings();
  const orgSchema = generateOrganizationSchema(settings);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: t("breadcrumbHome"), url: `${SITE_URL}/en` },
    { name: t("breadcrumbQuote"), url: `${SITE_URL}/en/quote` },
  ]);

  return (
    <>
      <SchemaOrg data={[orgSchema, breadcrumbSchema]} />
      <Container className="py-12">
        <Breadcrumb
          items={[{ label: t("breadcrumbHome"), href: "/en" }, { label: t("breadcrumbQuote") }]}
        />

        <div className="mt-8">
          <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
            {pickSeoH1("/en/quote", t("title"), seo)}
          </h1>
          <p className="mt-4 max-w-3xl text-muted">{pickSeoIntro("/en/quote", t("subtitle"), seo)}</p>
        </div>

        <EditableBody path={`/en/quote`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mt-10">
          <QuoteCalculator />
        </div>
        </EditableBody>
      </Container>
    </>
  );
}
