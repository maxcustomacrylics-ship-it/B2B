import EditableBody from "@/components/shared/EditableBody";
import type { Metadata } from "next";
import { withPageSeo } from "@/lib/page-seo-overrides";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import SectionHeading from "@/components/ui/SectionHeading";
import InquiryForm from "@/components/products/InquiryForm";
import { liveServicePages } from "@/data/service-pages";
import SchemaOrg from "@/components/shared/SchemaOrg";
import { generateBreadcrumbSchema, generateServiceSchema } from "@/lib/schema";
import { SITE_URL } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/custom-solutions/fabrication", {
  title: "Custom Acrylic Fabrication Services",
  description: "Custom acrylic fabrication services — cut to size, laser cutting, CNC machining, hot bending, solvent bonding, diamond edge polishing, assembly and packaging.",
});
}

export default function FabricationPage() {
  return (
    <Container className="py-12">
      <SchemaOrg
        data={[
          generateBreadcrumbSchema([
            { name: "Home", url: SITE_URL },
            { name: "Custom Solutions", url: `${SITE_URL}/en/custom-solutions` },
            { name: "Fabrication", url: `${SITE_URL}/en/custom-solutions/fabrication` },
          ]),
          generateServiceSchema({
            name: "Custom Acrylic Fabrication Services",
            description:
              "Custom acrylic fabrication services — cut to size, laser cutting, CNC machining, hot bending, solvent bonding, diamond edge polishing, assembly and packaging.",
            path: "/en/custom-solutions/fabrication",
          }),
        ]}
      />
      <Breadcrumb items={[{ label: "Home", href: "/en" }, { label: "Custom Solutions", href: "/en/custom-solutions" }, { label: "Fabrication" }]} />
      <SectionHeading as="h1" title="Custom Acrylic Fabrication Services" subtitle="Custom acrylic fabrication from drawing to finished part — cut to size, machined, polished, bonded and packed to your specification." />

      <EditableBody path={`/en/custom-solutions/fabrication`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {liveServicePages.map((s) => (
          <Link key={s.slug} href={`/en/services/${s.slug}`} className="group rounded-xl border border-border bg-white p-6 hover:shadow-md hover:border-primary-200 transition-all">
            <h3 className="font-semibold text-foreground group-hover:text-primary-600 transition-colors">{s.title}</h3>
            <p className="mt-2 text-sm text-muted">{s.metaDesc}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {s.applications.slice(0, 4).map((f) => (
                <span key={f} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{f}</span>
              ))}
            </ul>
          </Link>
        ))}
      </div>

      </EditableBody>
      <div className="mt-12 rounded-xl bg-primary-600 p-8 text-center text-white">
        <h2 className="text-2xl font-bold">Discuss Your Fabrication Needs</h2>
        <p className="mt-2 text-primary-100">Share your project details and we will recommend the optimal manufacturing process.</p>
        <div className="mt-6 max-w-md mx-auto"><InquiryForm /></div>
      </div>
    </Container>
  );
}
