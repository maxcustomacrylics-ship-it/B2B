import "server-only";
import type { Metadata } from "next";
import { getSettings } from "@/lib/data-store";

/**
 * Per-page SEO overrides managed from the admin panel.
 *
 * Stored as a single JSON row in the existing `settings` table under
 * `page_seo_overrides`, keyed by canonical path (e.g. `/en/products/acrylic-boxes-2`).
 * Reusing `settings` avoids a schema migration and inherits the existing
 * `revalidateTag(TAGS.settings)` invalidation on save, so an edit is visible
 * on the very next request.
 *
 * Empty strings mean "not overridden" — the page keeps rendering its
 * template default. Deleting a key restores the default completely.
 */
export const PAGE_SEO_SETTINGS_KEY = "page_seo_overrides";

export type PageSeoFields = {
  seoTitle: string;
  metaDescription: string;
  h1: string;
  firstParagraph: string;
};

export type PageSeoOverride = Partial<PageSeoFields>;
export type PageSeoMap = Record<string, PageSeoOverride>;

export const EMPTY_PAGE_SEO: PageSeoFields = {
  seoTitle: "",
  metaDescription: "",
  h1: "",
  firstParagraph: "",
};

/** Normalise any path to the canonical key used by the overrides table. */
export function normalisePagePath(path: string): string {
  const clean = path.split("?")[0].split("#")[0].replace(/\/+$/, "");
  return clean.startsWith("/") ? clean : `/${clean}`;
}

export async function getPageSeoMap(): Promise<PageSeoMap> {
  try {
    const settings = await getSettings();
    const raw = settings?.[PAGE_SEO_SETTINGS_KEY];
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as PageSeoMap;
  } catch {
    return {};
  }
}

export async function getPageSeoOverride(path: string): Promise<PageSeoOverride> {
  const map = await getPageSeoMap();
  return map[normalisePagePath(path)] || {};
}

/** Apply Title / Description overrides while preserving canonical, OG and robots. */
export function applySeoOverride(
  path: string,
  meta: Metadata,
  override: PageSeoOverride | undefined,
): Metadata {
  if (!override) return meta;
  // The layout template appends the brand suffix automatically. Strip it if
  // the operator pasted a full <title> from the Excel audit, so it never
  // appears twice.
  const title = override.seoTitle?.trim().replace(/\s*\|\s*Max Custom Acrylics\s*$/i, "") || undefined;
  const description = override.metaDescription?.trim() || undefined;
  if (!title && !description) return meta;

  const out: Metadata = { ...meta };
  if (title) {
    // Keep the layout's title.template when present — replacing the whole
    // title object with a string would drop " | Max Custom Acrylics" from
    // every child page whose generateMetadata returns a plain string.
    if (meta.title && typeof meta.title === "object" && "template" in meta.title) {
      out.title = { ...meta.title, default: title };
    } else {
      out.title = title;
    }
  }
  if (description) out.description = description;
  if (out.openGraph && typeof out.openGraph === "object") {
    out.openGraph = {
      ...out.openGraph,
      ...(title ? { title: `${title} | Max Custom Acrylics` } : {}),
      ...(description ? { description } : {}),
    };
  }
  if (out.twitter && typeof out.twitter === "object") {
    out.twitter = {
      ...out.twitter,
      ...(title ? { title: `${title} | Max Custom Acrylics` } : {}),
      ...(description ? { description } : {}),
    };
  }
  return out;
}

/** Convenience wrapper for generateMetadata: reads overrides and applies them. */
export async function withPageSeo(path: string, meta: Metadata): Promise<Metadata> {
  return applySeoOverride(path, meta, await getPageSeoOverride(path));
}

/** Return the overridden H1 if set, otherwise the template default. */
export function pickSeoH1(
  path: string,
  fallback: string,
  override?: PageSeoOverride,
): string {
  return override?.h1?.trim() || fallback;
}

/** Return the overridden first paragraph if set, otherwise the template default. */
export function pickSeoIntro(
  path: string,
  fallback: string,
  override?: PageSeoOverride,
): string {
  return override?.firstParagraph?.trim() || fallback;
}
