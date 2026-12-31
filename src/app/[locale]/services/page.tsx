import EditableBody from "@/components/shared/EditableBody";
import type { Metadata } from "next";
import { withPageSeo, getPageSeoOverride, pickSeoH1, pickSeoIntro } from "@/lib/page-seo-overrides";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import InquiryForm from "@/components/products/InquiryForm";
import { liveServicePages } from "@/data/service-pages";
import { ArrowRight } from "lucide-react";
import SchemaOrg from "@/components/shared/SchemaOrg";
import {
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
  generateItemListSchema,
} from "@/lib/schema";
import { SITE_URL } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/services", {
  title: "Custom Acrylic Services",
  description: "Complete custom acrylic fabrication services — laser cutting, CNC machining, diamond polishing, UV printing, bonding & assembly, and OEM project support.",
});
}

export default async function ServicesPage() {
  const seo = await getPageSeoOverride("/en/services");
  return (
    <Container className="py-12">
      <SchemaOrg
        data={[
          generateCollectionPageSchema({
            name: "Custom Acrylic Services",
            description:
              "Complete custom acrylic fabrication services — laser cutting, CNC machining, diamond polishing, UV printing, bonding & assembly, and OEM project support.",
            url: `${SITE_URL}/en/services`,
          }),
          // Every entry is a page that actually exists — the two legacy
          // service entries that are 301 targets are not rendered at all.
          generateItemListSchema(
            liveServicePages.map((s) => ({
              name: s.title,
              url: `${SITE_URL}/en/services/${s.slug}`,
            }))
          ),
          generateBreadcrumbSchema([
            { name: "Home", url: SITE_URL },
            { name: "Services", url: `${SITE_URL}/en/services` },
          ]),
        ]}
      />
      <Breadcrumb items={[{ label: "Home", href: "/en" },{ label: "Services" }]} />
      <div className="mt-6">
        <h1 className="text-3xl font-bold text-[#0F2744] sm:text-4xl">{pickSeoH1("/en/services", "Custom Acrylic Services", seo)}</h1>
        <p className="mt-4 max-w-2xl text-gray-500">{pickSeoIntro("/en/services", "Engineering-driven custom acrylic fabrication — from single prototypes to full production runs. Every service backed by professional project management and quality inspection.", seo)}</p>
      </div>

      <EditableBody path={`/en/services`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {liveServicePages.map((s) => (
          <Link key={s.slug} href={`/en/services/${s.slug}`} className="group rounded-xl border border-gray-200 bg-white p-6 hover:shadow-md hover:border-blue-200 transition-all">
            <h2 className="text-xl font-semibold text-[#0F2744] group-hover:text-blue-700">{s.title}</h2>
            <p className="mt-2 text-sm text-gray-500 line-clamp-2">{s.metaDesc}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-[#0F2744]"><ArrowRight className="h-4 w-4" /></span>
          </Link>
        ))}
      </div>

      </EditableBody>
      <div className="mt-16 rounded-xl bg-[#0F2744] p-8 text-center text-white">
        <h2 className="text-2xl font-bold">Not Sure Which Service You Need?</h2>
        <p className="mt-2 text-blue-200">Tell us about your project and our engineers will recommend the best approach.</p>
        <div className="mt-6 max-w-md mx-auto"><InquiryForm /></div>
      </div>
    </Container>
  );
}
