import { SITE_URL, SITE_NAME } from "@/lib/utils";

/**
 * Build an openGraph block that keeps the site-level fields.
 *
 * Next.js replaces the whole openGraph object when a page defines its own, so
 * pages that only set a title silently dropped og:site_name, og:url and
 * og:locale — and left og:image pointing at nothing. Spreading the defaults
 * in first keeps every field present.
 */
export function buildOpenGraph({
  title,
  description,
  path,
  images,
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  images?: string[];
  type?: "website" | "article";
}) {
  return {
    type,
    siteName: SITE_NAME,
    locale: "en_US",
    title,
    description,
    url: `${SITE_URL}${path}`,
    images: images?.length
      ? images.map((url) => ({ url, width: 1200, height: 630, alt: title }))
      : undefined,
  };
}
