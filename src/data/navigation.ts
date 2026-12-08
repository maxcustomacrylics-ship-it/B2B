import type { NavItem } from "@/lib/types";

/**
 * The site is served under a mandatory locale prefix ("always"), so every
 * internal link needs the "/en" segment. Without it each click costs an
 * extra 307 redirect from the middleware, and the link target disagrees with
 * the canonical URL the page publishes.
 */
const L = "/en";

export const mainNav: NavItem[] = [
  { label: "home", href: L },
  {
    label: "capabilities", href: "",
    children: [
      { label: "Materials", href: `${L}/materials` },
      { label: "Laser Cutting", href: `${L}/services/laser-cutting` },
      { label: "CNC Machining", href: `${L}/services/cnc-machining` },
      { label: "Diamond Polishing", href: `${L}/services/diamond-polishing` },
      { label: "UV Printing", href: `${L}/services/uv-printing` },
      { label: "Assembly & Packaging", href: `${L}/services/bonding-assembly` },
      { label: "Quality Control", href: `${L}/services/oem-project-support` },
    ],
  },
  { label: "products", href: `${L}/products` },
  { label: "projects", href: `${L}/projects` },
  {
    label: "resources",
    href: `${L}/blog`,
    children: [
      { label: "All Articles", href: `${L}/blog` },
      { label: "Guides", href: `${L}/blog/guides` },
    ],
  },
  { label: "about", href: `${L}/about` },
  { label: "contact", href: `${L}/contact` },
];

export const footerProducts: NavItem[] = [
  { label: "Display Solutions", href: `${L}/products` },
  { label: "Signage", href: `${L}/products` },
  { label: "Storage & Organization", href: `${L}/products` },
  { label: "Retail Fixtures", href: `${L}/products` },
  { label: "Protective Products", href: `${L}/products` },
  { label: "Custom Components", href: `${L}/products` },
];

export const footerServices: NavItem[] = [
  { label: "Laser Cutting", href: `${L}/services/laser-cutting` },
  { label: "CNC Machining", href: `${L}/services/cnc-machining` },
  { label: "Diamond Polishing", href: `${L}/services/diamond-polishing` },
  { label: "UV Printing", href: `${L}/services/uv-printing` },
  { label: "Assembly & Packaging", href: `${L}/services/bonding-assembly` },
  { label: "Quality Control", href: `${L}/services/oem-project-support` },
  { label: "Materials", href: `${L}/materials` },
  // /en/capabilities had zero inbound internal links (measured 2026-12-08) —
  // it is a hub that links out to all six service pages, so it was a dead end
  // for the crawler. A footer link on every page fixes that.
  { label: "All Capabilities", href: `${L}/capabilities` },
];

export const footerCompany: NavItem[] = [
  { label: "About Us", href: `${L}/about` },
  { label: "Projects", href: `${L}/projects` },
  { label: "Knowledge Center", href: `${L}/blog` },
  { label: "Guides", href: `${L}/blog/guides` },
  { label: "Contact Us", href: `${L}/contact` },
  // /en/quote is the quote calculator — the page that turns a visitor into an
  // enquiry. It also had zero inbound internal links, which SEO-RULES §2.6
  // explicitly forbids ("/en/quote 不能是孤岛").
  { label: "Quote Calculator", href: `${L}/quote` },
];

export const footerLegal: NavItem[] = [
  { label: "Privacy Policy", href: `${L}/privacy` },
  { label: "Terms of Service", href: `${L}/terms` },
  { label: "Refund Policy", href: `${L}/refund` },
  { label: "Shipping Policy", href: `${L}/shipping` },
];
