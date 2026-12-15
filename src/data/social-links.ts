/**
 * Official social and messaging links for Max Custom Acrylics.
 *
 * These are the clean, canonical destinations. The URLs supplied by the
 * owner carried QR-code, referral and in-app navigation parameters
 * (`?dmpr=...`, `?_t=...`, `?skipRedirect=true`, etc.); those parameters are
 * tracking/UI state and must not be published on the site or in structured
 * data.
 */

export type SocialIconName =
  | "instagram"
  | "tiktok"
  | "youtube"
  | "linkedin"
  | "whatsapp"
  | "threads"
  | "pinterest";

export type SocialLink = {
  label: string;
  href: string;
  handle: string;
  icon: SocialIconName;
};

export const socialLinks: SocialLink[] = [
  {
    label: "Instagram",
    handle: "@sht17856929026",
    href: "https://www.instagram.com/sht17856929026/",
    icon: "instagram",
  },
  {
    label: "TikTok",
    handle: "@maxacrylic",
    href: "https://www.tiktok.com/@maxacrylic",
    icon: "tiktok",
  },
  {
    label: "YouTube",
    handle: "Max Custom Acrylics",
    href: "https://www.youtube.com/channel/UComCjlXdjpNRASEh0JjcC9w",
    icon: "youtube",
  },
  {
    label: "LinkedIn",
    handle: "Max Custom Acrylic",
    href: "https://www.linkedin.com/company/max-custom-acrylic/",
    icon: "linkedin",
  },
  {
    label: "WhatsApp",
    handle: "+86 178 5692 9026",
    href: "https://wa.me/8617856929026?text=Hello%2C%20I%27m%20interested%20in%20your%20acrylic%20products.",
    icon: "whatsapp",
  },
  {
    label: "Threads",
    handle: "@sht17856929026",
    href: "https://www.threads.com/@sht17856929026",
    icon: "threads",
  },
  {
    label: "Pinterest",
    handle: "@customacrylicsm",
    href: "https://www.pinterest.com/customacrylicsm/",
    icon: "pinterest",
  },
];

/**
 * `sameAs` is for URLs that unambiguously identify the organization.
 * A WhatsApp deep link is a contact action rather than an identity profile,
 * so it is exposed as Organization.contactPoint.url instead.
 */
export const socialProfileLinks = socialLinks.filter(
  (link) => link.label !== "WhatsApp"
);

export const whatsappLink = socialLinks.find(
  (link) => link.label === "WhatsApp"
)!;
