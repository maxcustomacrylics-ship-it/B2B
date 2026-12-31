import EditableBody from "@/components/shared/EditableBody";
import type { Metadata } from "next";
import { withPageSeo } from "@/lib/page-seo-overrides";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import SectionHeading from "@/components/ui/SectionHeading";
import InquiryForm from "@/components/products/InquiryForm";
import SchemaOrg from "@/components/shared/SchemaOrg";
import { generateBreadcrumbSchema } from "@/lib/schema";
import { SITE_URL } from "@/lib/utils";
import { Cog, Wrench, ArrowRight } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/custom-solutions", {
  title: "Custom Acrylic Solutions for B2B Projects",
  description: "Custom acrylic solutions provider for B2B projects — OEM and ODM support, private label, prototype to production, design review and low MOQ.",
});
}

const solutions = [
  { title: "OEM & ODM", href: "/en/custom-solutions/oem-odm", desc: "Private label manufacturing, custom design, prototyping, and mass production for brands worldwide.", icon: Cog },
  { title: "Custom Fabrication", href: "/en/custom-solutions/fabrication", desc: "Laser cutting, CNC machining, diamond polishing, UV printing — full manufacturing capabilities, managed for you.", icon: Wrench },
];

export default function CustomSolutionsPage() {
  const bcSchema = generateBreadcrumbSchema([{ name: "Home", url: SITE_URL }, { name: "Custom Acrylic Solutions", url: `${SITE_URL}/custom-solutions` }]);

  return (
    <>
      <SchemaOrg data={[bcSchema]} />
      <Container className="py-12">
        <Breadcrumb items={[{ label: "Home", href: "/en" }, { label: "Custom Acrylic Solutions" }]} />
        <SectionHeading as="h1" title="Custom Acrylic Solutions for B2B Projects" subtitle="A custom acrylic solutions provider for B2B projects — from design review and prototyping to coordinated production and delivery, built to your exact specification." />

        <EditableBody path={`/en/custom-solutions`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mt-12 grid gap-8 sm:grid-cols-2">
          {solutions.map((s) => (
            <Link key={s.href} href={s.href} className="group rounded-xl border border-border bg-white p-8 hover:shadow-lg hover:border-primary-200 transition-all">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-50 text-primary-600"><s.icon className="h-6 w-6" /></div>
              <h2 className="mt-4 text-xl font-semibold text-foreground group-hover:text-primary-600 transition-colors">{s.title}</h2>
              <p className="mt-2 text-sm text-muted leading-relaxed">{s.desc}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary-600"><ArrowRight className="h-4 w-4" /></span>
            </Link>
          ))}
        </div>

        </EditableBody>
        <div className="mt-16 rounded-xl bg-primary-600 p-8 text-center text-white">
          <h2 className="text-2xl font-bold">Need a Custom Solution?</h2>
          <p className="mt-2 text-primary-100 max-w-xl mx-auto">Tell us your requirements and our team will provide a tailored manufacturing solution.</p>
          <div className="mt-6 max-w-md mx-auto"><InquiryForm /></div>
        </div>
      </Container>
    </>
  );
}
