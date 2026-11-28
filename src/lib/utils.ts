export function cn(...classes: (string | undefined | false | null)[]) {
  return classes.filter(Boolean).join(" ");
}

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.maxcustomacrylics.com";

// Single brand name across the whole site. Two names ("AcrylicPro Custom" and
// "Max Custom Acrylics") were both published, which splits the brand entity
// in search engines.
export const SITE_NAME = "Max Custom Acrylics";

export const SITE_DESCRIPTION =
  "Professional B2B acrylic board customization service — precision manufacturing, global shipping. Clear, colored, frosted, and mirror acrylic sheets with custom cutting, UV printing, and assembly services.";
