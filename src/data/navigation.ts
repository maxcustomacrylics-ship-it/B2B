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
  {
    label: "industries",
    href: `${L}/industries`,
    children: [
      { label: "Retail Display", href: `${L}/industries/retail-display` },
      { label: "Cosmetics Display", href: `${L}/industries/cosmetics-display` },
      { label: "Jewelry Display", href: `${L}/industries/jewelry-display` },
      { label: "Museum & Art Gallery", href: `${L}/industries/museum-art-gallery` },
      { label: "Exhibition & Trade Show", href: `${L}/industries/exhibition-trade-show` },
      { label: "Medical & Healthcare", href: `${L}/industries/medical-healthcare` },
      { label: "Advertising & Signage", href: `${L}/industries/advertising-signage` },
      { label: "All Industries", href: `${L}/industries` },
    ],
  },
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
];

export const footerCompany: NavItem[] = [
  { label: "About Us", href: `${L}/about` },
  { label: "Industries", href: `${L}/industries` },
  { label: "Projects", href: `${L}/projects` },
  { label: "Knowledge Center", href: `${L}/blog` },
  { label: "Guides", href: `${L}/blog/guides` },
  { label: "Contact Us", href: `${L}/contact` },
];

export const footerLegal: NavItem[] = [
  { label: "Privacy Policy", href: `${L}/privacy` },
  { label: "Terms of Service", href: `${L}/terms` },
  { label: "Refund Policy", href: `${L}/refund` },
  { label: "Shipping Policy", href: `${L}/shipping` },
];
