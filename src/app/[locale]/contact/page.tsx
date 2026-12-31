import EditableBody from "@/components/shared/EditableBody";
import type { Metadata } from "next";
import { withPageSeo, getPageSeoOverride, pickSeoH1, pickSeoIntro } from "@/lib/page-seo-overrides";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import InquiryForm from "@/components/products/InquiryForm";
import SchemaOrg from "@/components/shared/SchemaOrg";
import { generateBreadcrumbSchema, generateOrganizationSchema } from "@/lib/schema";
import { buildOpenGraph } from "@/lib/opengraph";
import { SITE_URL } from "@/lib/utils";
import { socialLinks, whatsappLink } from "@/data/social-links";
import SocialIcon from "@/components/shared/SocialIcon";
import { getSettings } from "@/lib/data-store";
import { Phone, Mail, MapPin, Clock, MessageCircle } from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en/contact", {
  title: "Contact Us — Custom Acrylic Solutions",
  description: "Get in touch for custom acrylic products. Request a quote, upload drawings, or contact our engineering team for project support.",
  openGraph: buildOpenGraph({
    title: "Contact Us",
    description:
      "Get in touch for custom acrylic products. Request a quote, upload drawings, or contact our engineering team.",
    path: "/en/contact",
  }),
});
}

export default async function ContactPage() {
  const seo = await getPageSeoOverride("/en/contact");
  const settings = await getSettings();
  const orgSchema = generateOrganizationSchema(settings);
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: SITE_URL },
    { name: "Contact Us", url: `${SITE_URL}/contact` },
  ]);

  const contactItems = [
    { icon: Phone, label: "Phone", value: settings.phone, href: `tel:${settings.phone}` },
    { icon: Mail, label: "Email", value: settings.email, href: `mailto:${settings.email}` },
    { icon: MessageCircle, label: "WhatsApp", value: settings.phone, href: whatsappLink.href },
    { icon: MapPin, label: "Address", value: settings.address, href: "#" },
    { icon: Clock, label: "Hours", value: settings.businessHours, href: "#" },
  ];

  return (
    <>
      <SchemaOrg data={[orgSchema, breadcrumbSchema]} />
      <Container className="py-12">
        <Breadcrumb items={[{ label: "Home", href: "/en" }, { label: "Contact Us" }]} />
        <div className="mt-6 max-w-3xl">
          <h1 className="text-4xl font-bold text-[#0F2744] sm:text-5xl">{pickSeoH1("/en/contact", "Contact Us", seo)}</h1>
          <p className="mt-4 text-base text-gray-500 leading-relaxed sm:text-lg">{pickSeoIntro("/en/contact", "Get in touch for custom acrylic products. Request a quote, upload drawings, or contact our engineering team.", seo)}</p>
        </div>

        <EditableBody path={`/en/contact`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-2">
          {/* Form */}
          <div>
            <h2 className="text-xl font-semibold text-[#0F2744]">Send Us a Message</h2>
            <p className="mt-2 text-sm text-gray-500">Fill out the form and our team will respond within 24 hours.</p>
            <div className="mt-6">
              <InquiryForm />
            </div>
          </div>

          {/* Contact Info */}
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              Contact Information
            </h2>
            <p className="mt-2 text-sm text-muted">Reach out through any of these channels</p>

            <div className="mt-6 space-y-6">
              {contactItems.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target={item.href.startsWith("http") ? "_blank" : undefined}
                  rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="flex items-start gap-4 rounded-lg border border-border p-4 transition-all hover:border-primary-200 hover:shadow-sm"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-foreground">
                      {item.label}
                    </div>
                    <div className="text-sm text-muted">{item.value}</div>
                  </div>
                </a>
              ))}
            </div>

            {/* Social & messaging profiles */}
            <div className="mt-8 border-t border-border pt-6">
              <h2 className="text-xl font-semibold text-foreground">
                Social &amp; Messaging
              </h2>
              <p className="mt-2 text-sm text-muted">
                Follow our updates or start a chat on the platform you prefer.
              </p>
              <ul className="mt-4 flex flex-wrap gap-3">
                {socialLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Max Custom Acrylics on ${link.label}`}
                      title={link.label}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border text-[#0F2744] transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700"
                    >
                      <SocialIcon name={link.icon} className="h-5 w-5" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Map placeholder */}
            <div className="mt-8 aspect-video rounded-xl bg-gray-100 flex items-center justify-center border border-border">
              <div className="text-center text-muted">
                <MapPin className="h-8 w-8 mx-auto mb-2" />
                <p className="text-sm">Hefei, Anhui, China</p>
                <p className="text-xs mt-1">Map placeholder</p>
              </div>
            </div>

            {/* Outbound links — the contact page must not be a one-way sink */}
            <nav aria-label="Browse our content" className="mt-8 border-t border-border pt-6">
              <h2 className="text-sm font-semibold text-foreground">While you wait for a reply</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  { href: "/en/quote", anchor: "price calculator", note: "Estimate your cost by size, material, process and quantity" },
                  { href: "/en/products", anchor: "custom acrylic products", note: "Displays, boxes, signs, trays and protective parts" },
                  { href: "/en/services", anchor: "acrylic fabrication services", note: "Six processes we coordinate and what each one holds" },
                  { href: "/en/materials", anchor: "acrylic material compatibility", note: "Grades, limits and food-contact rules" },
                  { href: "/en/projects", anchor: "custom acrylic projects", note: "Retail rollout, museum vitrines and exhibition work" },
                  { href: "/en/blog", anchor: "acrylic insights", note: "Material and process guides, written by our engineers" },
                ].map((item) => (
                  <li key={item.href} className="rounded-lg border border-border p-4">
                    <Link href={item.href} className="text-sm font-medium text-[#0F2744] underline underline-offset-4 hover:text-blue-700">
                      {item.anchor}
                    </Link>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{item.note}</p>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
        </EditableBody>
      </Container>
    </>
  );
}
