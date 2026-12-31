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
  return withPageSeo("/en/privacy", {
  // Thin boilerplate page (103-185 words) — linked from the footer on every
  // page, but not worth an index slot. `follow` keeps the links on it alive.
  robots: { index: false, follow: true },
  title: "Privacy Policy",
  description: "How we collect, use and protect your personal information when you request a quote or contact our team. Read our full privacy policy.",
});
}

export default async function PrivacyPage() {
  const seo = await getPageSeoOverride("/en/privacy");
  const s = await getSettings();
  const title = s.privacyTitle || "Privacy Policy";
  const content = s.privacyContent || "";
  return (
    <Container className="py-12">
      <SchemaOrg
        data={generateBreadcrumbSchema([
          { name: "Home", url: SITE_URL },
          { name: title, url: `${SITE_URL}/en/privacy` },
        ])}
      />
      <Breadcrumb items={[{ label: "Home", href: "/en" }, { label: title }]} />
      <div className="mt-6 max-w-3xl">
        <h1 className="text-4xl font-bold text-[#0F2744]">{pickSeoH1("/en/privacy", title, seo)}</h1>
        {seo.firstParagraph?.trim() && <p className="mt-4 text-gray-500">{seo.firstParagraph.trim()}</p>}
        {content ? <div className="mt-6 prose max-w-none" dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }} /> : (
          <div className="mt-6 text-gray-500 space-y-4">
            <p>This Privacy Policy describes how we collect, use, and protect your personal information when you use our website or services.</p>
            <h2 className="text-lg font-semibold text-[#0F2744]">Information We Collect</h2>
            <p>We collect information you provide directly, such as your name, email address, company name, and project details when you submit an inquiry form.</p>
            <h2 className="text-lg font-semibold text-[#0F2744]">How We Use Your Information</h2>
            <p>We use your information to respond to inquiries, provide quotations, and deliver our services. We do not sell or share your personal information with third parties.</p>
            <h2 className="text-lg font-semibold text-[#0F2744]">Contact Us</h2>
            <p>If you have questions about this Privacy Policy, please contact us through our website.</p>
          </div>
        )}
      </div>
    </Container>
  );
}
