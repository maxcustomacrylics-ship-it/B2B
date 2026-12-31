import type { Metadata } from "next";
import { withPageSeo, getPageSeoOverride, pickSeoH1 } from "@/lib/page-seo-overrides";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { getSettings } from "@/lib/data-store";
import { sanitizeHtml } from "@/lib/sanitize-html";
import SchemaOrg from "@/components/shared/SchemaOrg";
import { generateBreadcrumbSchema } from "@/lib/schema";
import { SITE_URL } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/terms", {
  // Thin boilerplate page (103-185 words) — linked from the footer on every
  // page, but not worth an index slot. `follow` keeps the links on it alive.
  robots: { index: false, follow: true },
  title: "Terms of Service",
  description: "The terms governing use of this site and orders placed with Max Custom Acrylics — warranties, liability, intellectual property and governing law.",
});
}

export default async function TermsPage() {
  const seo = await getPageSeoOverride("/en/terms");
  const s = await getSettings();
  const title = s.termsTitle || "Terms of Service";
  const content = s.termsContent || "";
  return (
    <Container className="py-12">
      <SchemaOrg
        data={generateBreadcrumbSchema([
          { name: "Home", url: SITE_URL },
          { name: title, url: `${SITE_URL}/en/terms` },
        ])}
      />
      <Breadcrumb items={[{ label: "Home", href: "/en" }, { label: title }]} />
      <div className="mt-6 max-w-3xl">
        <h1 className="text-4xl font-bold text-[#0F2744]">{pickSeoH1("/en/terms", title, seo)}</h1>
        {seo.firstParagraph?.trim() && <p className="mt-4 text-gray-500">{seo.firstParagraph.trim()}</p>}
        {content ? <div className="mt-6 prose max-w-none" dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }} /> : (
          <div className="mt-6 text-gray-500"><p>Content can be edited in the admin panel under Legal Pages.</p></div>
        )}
      </div>
    </Container>
  );
}
