"use client";

import { usePathname } from "next/navigation";
import { useSettings } from "@/components/providers/SettingsProvider";

export type ClientPageSeo = {
  seoTitle?: string;
  metaDescription?: string;
  h1?: string;
  firstParagraph?: string;
};

/** Read the current page's SEO overrides from the settings already loaded by the layout. */
export function usePageSeoOverride(): ClientPageSeo {
  const settings = useSettings();
  const pathname = usePathname() || "";
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  try {
    const map = JSON.parse(settings.page_seo_overrides || "{}");
    return (map && typeof map === "object" ? map[path] : null) || {};
  } catch {
    return {};
  }
}
