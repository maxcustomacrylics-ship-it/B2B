/**
 * Blog category taxonomy — the single source of truth for turning the
 * `category` string stored on each blog post into a stable public URL and
 * SEO copy.
 *
 * The admin editor offers these same names (see BlogEditor CATEGORIES), so a
 * post's category always resolves to one of the slugs below. Categories with
 * no posts yet (e.g. Design Hub) are still defined here so the taxonomy is
 * stable, but no category page is published for them until they have content.
 */

export type BlogCategory = {
  name: string;
  slug: string;
  title: string;
  description: string;
};

export const BLOG_CATEGORIES: BlogCategory[] = [
  {
    name: "Material Hub",
    slug: "material-hub",
    title: "Acrylic Material Guides",
    description:
      "Compare cast vs extruded acrylic, and how acrylic stacks up against polycarbonate, PVC, glass and PETG — plus anti-static and UV-resistant grades.",
  },
  {
    name: "Manufacturing Hub",
    slug: "manufacturing-hub",
    title: "Acrylic Manufacturing Guides",
    description:
      "How custom acrylic is actually made: laser cutting, CNC machining, hot bending, polishing, UV printing and choosing a manufacturing partner.",
  },
  {
    name: "Application Hub",
    slug: "application-hub",
    title: "Acrylic Application Guides",
    description:
      "Real-world uses of custom acrylic — signage, displays, retail fixtures and more — with the design and material choices behind each application.",
  },
  {
    name: "Buying Guide",
    slug: "buying-guide",
    title: "Acrylic Buying Guides",
    description:
      "Practical buying guides for custom acrylic: choosing sheet thickness, specifying material, comparing suppliers and getting a comparable quote.",
  },
  {
    name: "Design Hub",
    slug: "design-hub",
    title: "Acrylic Design Guides",
    description:
      "Design considerations for custom acrylic projects — tolerances, edge finishes, mounting and designing a part that survives production.",
  },
  {
    name: "Case Studies",
    slug: "case-studies",
    title: "Custom Acrylic Case Studies",
    description:
      "Step-by-step case studies of finished custom acrylic projects, from the first drawing and prototype through tooling, production and QC.",
  },
  {
    name: "FAQs",
    slug: "faqs",
    title: "Custom Acrylic FAQs",
    description:
      "Answers to the questions buyers ask most about custom acrylic — finding a manufacturer, lead times, minimums, pricing and specification.",
  },
];

const BY_NAME = new Map(BLOG_CATEGORIES.map((c) => [c.name.toLowerCase(), c]));
const BY_SLUG = new Map(BLOG_CATEGORIES.map((c) => [c.slug, c]));

/** Resolve a post's `category` string to its taxonomy entry (case-insensitive). */
export function categoryByName(name?: string | null): BlogCategory | undefined {
  if (!name) return undefined;
  return BY_NAME.get(name.trim().toLowerCase());
}

/** Resolve a public URL slug to its taxonomy entry. */
export function categoryBySlug(slug?: string | null): BlogCategory | undefined {
  if (!slug) return undefined;
  return BY_SLUG.get(slug.trim().toLowerCase());
}

/** Stable internal path for a category page. */
export function blogCategoryPath(slug: string): string {
  return `/en/blog/category/${slug}`;
}
