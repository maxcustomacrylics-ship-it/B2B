import Link from "next/link";
import Container from "@/components/ui/Container";
import { footerServices, footerCompany, footerLegal } from "@/data/navigation";
import { socialLinks } from "@/data/social-links";
import SocialIcon from "@/components/shared/SocialIcon";

const productLinks = [
  { label: "Custom Acrylic Parts", href: "/en/products/custom-acrylic-products" },
  { label: "Custom Acrylic Displays", href: "/en/products/acrylic-displays-2" },
  { label: "Custom Acrylic Boxes", href: "/en/products/acrylic-boxes-2" },
  { label: "Custom Acrylic Signs", href: "/en/products/acrylic-signs-2" },
  { label: "Custom Acrylic Protective Products", href: "/en/products/protective-products-2" },
];

export default function Footer({
  email = "info@maxcustomacrylics.com",
  address = "",
}: {
  email?: string;
  address?: string;
}) {
  return (
    <footer className="bg-gray-950 text-gray-400">
      <Container className="py-20">
        <div className="grid grid-cols-2 gap-10 lg:grid-cols-5">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-2">
            <Link href="/en" className="text-2xl font-bold text-white tracking-tight">Max Custom Acrylics</Link>
            <p className="mt-4 text-sm leading-relaxed text-gray-400 max-w-sm">Custom acrylic products engineered for your business. From design review to worldwide delivery.</p>
            <a href={`mailto:${email}`} className="mt-5 inline-block text-sm text-gray-400 hover:text-white transition-colors">{email}</a>
            {address ? (
              <address className="mt-4 max-w-sm text-sm not-italic leading-relaxed text-gray-400">
                {address}
              </address>
            ) : null}
            <div className="mt-6">
              <h4 className="text-xs font-semibold uppercase tracking-[0.15em] text-gray-300 mb-3">Follow &amp; Chat</h4>
              <ul className="flex flex-wrap gap-2">
                {socialLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Max Custom Acrylics on ${link.label}`}
                      title={link.label}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-700 text-gray-400 transition-colors hover:border-gray-500 hover:bg-gray-900 hover:text-white"
                    >
                      <SocialIcon name={link.icon} className="h-4 w-4" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Products */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.15em] text-gray-300 mb-4">Products</h4>
            <ul className="space-y-2.5">
              {productLinks.map((item) => (
                <li key={item.href}><Link href={item.href} className="text-sm text-gray-400 hover:text-white transition-colors">{item.label}</Link></li>
              ))}
            </ul>
          </div>

          {/* Capabilities */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.15em] text-gray-300 mb-4">Capabilities</h4>
            <ul className="space-y-2.5">
              {footerServices.map((item) => (
                <li key={item.href}><Link href={item.href} className="text-sm text-gray-400 hover:text-white transition-colors">{item.label}</Link></li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.15em] text-gray-300 mb-4">Company</h4>
            <ul className="space-y-2.5">
              {footerCompany.map((item) => (
                <li key={item.href}><Link href={item.href} className="text-sm text-gray-400 hover:text-white transition-colors">{item.label}</Link></li>
              ))}
            </ul>
          </div>
        </div>
      </Container>

      <div className="border-t border-gray-800">
        <Container className="py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-gray-500">&copy; {new Date().getFullYear()} Max Custom Acrylics. All rights reserved.</p>
          <div className="flex gap-x-6 text-xs text-gray-500">
            {footerLegal.map((item) => (
              <Link key={item.href} href={item.href} className="hover:text-white transition-colors">{item.label}</Link>
            ))}
          </div>
        </Container>
      </div>
    </footer>
  );
}
