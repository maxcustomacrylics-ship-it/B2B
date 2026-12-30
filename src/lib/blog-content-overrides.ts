/**
 * Phase 2 keyword-ownership content overrides (2026-12-28).
 *
 * Article bodies live in Supabase `blog_posts`, which cannot be written from
 * this checkout (no service_role key). These render-time overrides follow the
 * same pattern as `blog-title-overrides.ts` and `blog-link-corrections.json`:
 * they make the live article and the admin preview agree immediately, and the
 * next admin save of any blog post persists them into Supabase via
 * `saveBlogPosts()` (which upserts the full table from `getBlogPosts()`).
 *
 * Scope is deliberately limited to internal links and opening paragraphs:
 * no article is rewritten from scratch.
 */
import type { BlogPost } from "./types";

/** Markdown paragraphs inserted right after the exact heading line. */
export const BLOG_CONTENT_INSERTS: Record<
  string,
  { afterHeading: string; markdown: string }[]
> = {
  // P01 pillar: 13 new links to sibling guides. Four targets from
  // seo-actions/03-internal-links-and-keyword-map.md were already linked in
  // the stored body (acrylic-vs-glass, acrylic-signs-types, thickness,
  // cutting methods) and the UV buying-guide link now points to the retained
  // UV article, so each target appears exactly once.
  "complete-guide-to-custom-acrylic-products": [
    {
      afterHeading: "### Limitations of Acrylic",
      markdown:
        "Where impact resistance matters more than surface hardness, see [acrylic vs. polycarbonate for custom displays](/en/blog/acrylic-vs-polycarbonate-for-custom-displays). For parts installed in direct sunlight, our [UV resistant acrylic board](/en/blog/uv-resistant-vs-standard-acrylic-difference) guide explains how to specify a UV-stabilised grade.",
    },
    {
      afterHeading: "### Commercial Value of Acrylic",
      markdown:
        "Buyers comparing alternative clear plastics can also read [acrylic vs. PVC sheet](/en/blog/acrylic-vs-pvc-sheet-differences), [acrylic vs. PETG](/en/blog/acrylic-vs-petg-differences) and [anti-static acrylic board for electronics](/en/blog/anti-static-acrylic-board-for-electronics-and-cleanroom-applications).",
    },
    {
      afterHeading: "### Custom Acrylic Boxes and Storage Products",
      markdown:
        "For box formats, lids and foam inserts, see our guide to [acrylic display boxes](/en/blog/everything-you-need-to-know-about-acrylic-display-boxes).",
    },
    {
      afterHeading: "### Common Acrylic Sheet Types",
      markdown:
        "The choice between cell-cast and extruded sheet is set out in [cast acrylic vs. extruded acrylic](/en/blog/cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose).",
    },
    {
      afterHeading: "### [Cutting and Edge Polishing](/en/blog/a-complete-guide-to-acrylic-cutting-methods)",
      markdown:
        "Once the outline is cut, the edge finish decides how the part reads up close; the options are compared in [acrylic polishing methods](/en/blog/the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications).",
    },
    {
      afterHeading: "### Heat Bending and Forming",
      markdown:
        "Temperature control is what separates a clean bend from a bubbled or stressed one — see [acrylic hot bending temperature control](/en/blog/acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends).",
    },
    {
      afterHeading: "### Engraving and Printing",
      markdown:
        "If you are choosing between the two most common decoration methods, compare [UV printing vs. laser engraving on acrylic](/en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project).",
    },
    {
      afterHeading: "## How to Order Custom Acrylic Products",
      markdown:
        "For a worked example of how a drawing becomes a first prototype, see [developing a custom acrylic map display from drawings to the first prototype](/en/blog/developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype). For machined components, covers and jigs made to a drawing rather than a catalogue item, see our [custom acrylic parts](/en/products/custom-acrylic-parts) range.",
    },
    {
      afterHeading: "## How to Choose an Acrylic Product Supplier",
      markdown:
        "If you are sourcing from China, start with our [Custom Acrylic Manufacturer in China](/en/blog/how-to-find-the-right-custom-acrylic-manufacturer-in-china) sourcing flow, then use the [Acrylic Display Quality Checklist](/en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist) to check sheet grade, edges and bonding before shipment.",
    },
  ],
};

/**
 * Replacement for the first body paragraph (heading lines are skipped).
 * Each opening paragraph states the page's single primary keyword and its
 * boundary relative to the neighbouring article, per seo-actions/01 and 02.
 * Trailing {{image:N}} markers from the original paragraph are preserved.
 */
export const BLOG_FIRST_PARAGRAPH_OVERRIDES: Record<string, string> = {
  "uv-resistant-vs-standard-acrylic-difference":
    "UV-resistant acrylic is specified when a clear PMMA panel has to stay colour-stable and transparent under sunlight or strong artificial UV. This guide compares UV-resistant acrylic board with standard acrylic on yellowing, light transmission, outdoor life and fabrication, and gives B2B buyers a practical checklist for specifying sheet grade, thickness and supplier quality for displays, signage and illuminated fixtures. It brings together the material comparison and the outdoor buying criteria previously published in our separate UV buying guide.",
  "how-to-find-the-right-custom-acrylic-manufacturer-in-china":
    "Finding a custom acrylic manufacturer in China is not difficult — a quick search returns hundreds of factories offering custom acrylic products. The real work is narrowing that list to a production partner whose equipment, processes and project management match your drawing and volume. This guide covers the sourcing flow from end to end: identifying factories versus trading partners, preparing a first RFQ, comparing MOQ and sampling terms, checking certifications and export experience, and moving from a prototype to a repeat order. Material substitution and defect inspection are covered separately in our acrylic display quality checklist.",
  "how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist":
    "A cheap quote on custom acrylic displays usually means one of three things: a thinner sheet, a shortcut at the edge, or a bonding process that will crack under load. This acrylic display quality checklist gives B2B buyers a practical way to catch those problems before shipment — checking cast-versus-extruded substitution, edge-cracking, flame and diamond polishing quality, bonding defects, print adhesion and export packaging. Supplier discovery and MOQ negotiation are covered in our guide to finding a custom acrylic manufacturer in China.",
};

function applyContentOverrides(post: BlogPost): BlogPost {
  let content = post.content || "";
  const inserts = BLOG_CONTENT_INSERTS[post.slug];
  if (inserts?.length) {
    for (const { afterHeading, markdown } of inserts) {
      const lines = content.split("\n");
      const idx = lines.findIndex((l) => l.trim() === afterHeading);
      if (idx >= 0) {
        lines.splice(idx + 1, 0, markdown);
        content = lines.join("\n");
      }
    }
  }
  const firstParagraph = BLOG_FIRST_PARAGRAPH_OVERRIDES[post.slug];
  if (firstParagraph) {
    const lines = content.split("\n");
    const idx = lines.findIndex(
      (l) => l.trim() !== "" && !/^(#|\*\s|\*\*\s)/.test(l.trim()),
    );
    if (idx >= 0) {
      const images = lines[idx].match(/\{\{image[:：]\d+\}\}/g) ?? [];
      lines[idx] = firstParagraph + (images.length ? " " + images.join(" ") : "");
      content = lines.join("\n");
    }
  }
  return content === post.content ? post : { ...post, content };
}

export function applyBlogContentOverrides(posts: BlogPost[]): BlogPost[] {
  return posts.map(applyContentOverrides);
}
