import type { Product, BlogPost, CaseStudy, Guide } from "@/lib/types";
import { PRODUCT_SLUG_RENAMES, canonicalSlug } from "@/lib/slug-renames";
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from "@/lib/utils";
import { socialProfileLinks, whatsappLink } from "@/data/social-links";

export function generateOrganizationSchema(settings?: Record<string, string>) {
  // Read the real company details from settings when they are available.
  // Hardcoded placeholder values here would tell search engines a phone
  // number and address that do not match the ones on the contact page.
  const telephone = settings?.phone || "";
  const email = settings?.email || "";
  const address = settings?.address || "";

  // The address is one comma-separated string, e.g.
  // "Room 403, Floor 4, Building 2, Phase 3 E-Commerce Industry Park,
  //  No. 1201 Wenshui Road, Shushan Economic Development Zone,
  //  Shushan District, Hefei, Anhui 230061, China"
  // → street / city / region / postal code / country.
  // The last part is the country. A trailing "<Region> <Postcode>" part
  // carries the region and the postal code, and the part before it is the
  // city. Without a postcode in the tail the older three-part layout
  // ("street, street, city, country") still parses the way it always did.
  const addressParts = address.split(",").map((p) => p.trim()).filter(Boolean);
  const addressCountry = addressParts.length >= 1 ? addressParts[addressParts.length - 1] : "";
  const head = addressParts.slice(0, -1);
  const tail = head.length ? head[head.length - 1] : "";
  const tailMatch = tail.match(/^(.*?)\s*(\d{4,6})$/);
  let streetParts = head;
  let addressLocality = "";
  let addressRegion = "";
  let postalCode = "";
  if (tailMatch) {
    addressRegion = tailMatch[1].trim();
    postalCode = tailMatch[2];
    streetParts = head.slice(0, -1);
    addressLocality = streetParts.length ? streetParts[streetParts.length - 1] : "";
    streetParts = streetParts.slice(0, -1);
  } else if (head.length) {
    addressLocality = tail;
    streetParts = head.slice(0, -1);
  }
  const streetAddress = streetParts.join(", ");

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    // The Organization name is the brand entity search engines key on. It is
    // taken from the single source of truth rather than the `settings` row:
    // the seeded settings still carried the previous brand, which split the
    // entity across two names.
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    logo: `${SITE_URL}/images/logo.svg`,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "sales",
      availableLanguage: ["English"],
      // WhatsApp is a direct contact action, not an identity profile, so it
      // belongs on the ContactPoint rather than in `sameAs`.
      url: whatsappLink.href,
      ...(telephone ? { telephone } : {}),
      ...(email ? { email } : {}),
    },
    // Official profiles let search engines reconcile the website with the
    // same organization on other platforms. Tracking parameters from the
    // links supplied by the owner are intentionally stripped.
    sameAs: socialProfileLinks.map((link) => link.href),
    ...(streetAddress || addressLocality
      ? {
          address: {
            "@type": "PostalAddress",
            ...(streetAddress ? { streetAddress } : {}),
            ...(addressLocality ? { addressLocality } : {}),
            ...(addressRegion ? { addressRegion } : {}),
            ...(postalCode ? { postalCode } : {}),
            ...(addressCountry ? { addressCountry } : {}),
          },
        }
      : {}),
  };
}

/**
 * Build a BreadcrumbList schema.
 *
 * The site serves every page under a mandatory locale prefix, so the URLs
 * handed in here (which are written without it) are normalised to their
 * canonical form. Publishing "/about" while the page actually lives at
 * "/en/about" tells search engines the wrong address.
 */
export function generateBreadcrumbSchema(
  items: { name: string; url: string }[]
) {
  const withLocale = (url: string) => {
    if (!url.startsWith(SITE_URL)) return url;
    const path = url.slice(SITE_URL.length) || "/";
    // The homepage's canonical is /en, so the root of the site is /en too.
    if (path === "/") return `${SITE_URL}/en`;
    if (path.startsWith("/en")) return url;
    return `${SITE_URL}/en${path}`;
  };

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: withLocale(item.url),
    })),
  };
}

export function generateWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
  };
}

/**
 * Product schema for quote-only (no published price) products.
 *
 * Deliberately omits `offers`: Google requires a price > 0 for merchant
 * listings, and a price of "0" is interpreted as a genuinely free product.
 * Including `name`, `description`, `sku`, `mpn`, `brand` and `image` lets
 * search engines and AI answer engines understand the product without
 * asserting a price we have not committed to. `aggregateRating` is likewise
 * omitted — fabricating it violates Google's structured data policy.
 */
export function generateProductSchema(
  product: Product,
  imageUrl?: string,
  categoryLabel?: string,
  overrides?: { name?: string; description?: string }
) {
  const images = product.images
    .map((img) => (typeof img === "string" ? img : img.src))
    .filter(Boolean)
    .slice(0, 5);

  // The schema must advertise the URL the product will live at, not the slug
  // the database still carries while a rename migration is pending.
  const slug = canonicalSlug(product.slug, PRODUCT_SLUG_RENAMES);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: overrides?.name || product.name,
    description: overrides?.description || product.description,
    sku: slug,
    mpn: slug,
    category: categoryLabel || product.category,
    url: `${SITE_URL}/en/products/${slug}`,
    ...(imageUrl ? { image: imageUrl } : images.length > 0 ? { image: images } : {}),
    brand: {
      "@type": "Brand",
      name: SITE_NAME,
    },
    // No `manufacturer`: Max Custom Acrylics coordinates production with partner
    // workshops and is not the manufacturer of the parts it supplies.
  };
}

/**
 * Service schema for the fabrication-process pages.
 *
 * These pages describe a process we perform rather than a product with a
 * published price, so `offers` is omitted for the same reason as in
 * generateProductSchema(): a price of "0" reads as genuinely free, and there
 * is no committed price for a custom quote.
 */
export function generateServiceSchema(opts: {
  name: string;
  description: string;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: opts.name,
    description: opts.description,
    serviceType: opts.name,
    url: `${SITE_URL}${opts.path}`,
    provider: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
  };
}

export function generateFAQSchema(
  faqs: { question: string; answer: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function generateArticleSchema(post: BlogPost | CaseStudy) {
  const isBlog = "date" in post;
  // Case studies had no date column, so they published without a
  // datePublished value at all. Both dates now come from something real:
  // the blog post date, or the case study's created_at.
  const published = isBlog ? post.date : (post as CaseStudy).createdAt;
  const modified = (post as BlogPost).updatedAt ?? (post as CaseStudy).updatedAt;

  const image = isBlog
    ? post.images?.[0]
    : (post as CaseStudy).image;
  const absoluteImage = image
    ? image.startsWith("http")
      ? image
      : `${SITE_URL}${image.startsWith("/") ? "" : "/"}${image}`
    : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: "excerpt" in post ? post.excerpt : post.challenge,
    image: absoluteImage,
    datePublished: published ? new Date(published).toISOString() : undefined,
    dateModified: modified
      ? new Date(modified).toISOString()
      : published
      ? new Date(published).toISOString()
      : undefined,
    author: "author" in post ? { "@type": "Person", name: post.author } : undefined,
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
    },
  };
}

/**
 * Article schema for the long-form guides under /en/blog/guides.
 *
 * A guide is an article, but the data model carries no author and no
 * publication date for it — so only the fields we can actually back up are
 * emitted. Claiming a date we cannot verify is worse than omitting it.
 */
export function generateGuideSchema(guide: Guide) {
  const image = guide.image
    ? guide.image.startsWith("http")
      ? guide.image
      : `${SITE_URL}${guide.image.startsWith("/") ? "" : "/"}${guide.image}`
    : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.desc,
    ...(image ? { image } : {}),
    author: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
    },
  };
}

export function generateItemListSchema(
  items: { name: string; url: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: item.url,
    })),
  };
}

/**
 * CollectionPage marks a hub that groups same-type child pages (industry
 * application pages, guide collections). It sits alongside BreadcrumbList so
 * the hub itself can carry a description.
 */
export function generateCollectionPageSchema(opts: {
  name: string;
  description: string;
  url: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: opts.name,
    description: opts.description,
    url: opts.url,
  };
}
