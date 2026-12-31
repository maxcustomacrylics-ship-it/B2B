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
  // P01 pillar internal links were persisted into the Supabase body by an
  // earlier admin save, so inserts here would duplicate every one of them.
  // They are rewritten in place via BLOG_CONTENT_REPLACEMENTS below instead.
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

/**
 * P01 pillar: remove the standalone "For X, see Y" link paragraphs that were
 * persisted into the Supabase body, and weave each internal link into the
 * surrounding prose once. An empty `to` removes the whole paragraph.
 */
export const BLOG_CONTENT_REPLACEMENTS: Record<
  string,
  { from: string; to: string }[]
> = {
  "complete-guide-to-custom-acrylic-products": [
    // Remove duplicated / templated link paragraphs
    {
      from: "Where impact resistance matters more than surface hardness, see [acrylic vs. polycarbonate for custom displays](/en/blog/acrylic-vs-polycarbonate-for-custom-displays). For parts installed in direct sunlight, our [UV resistant acrylic board](/en/blog/uv-resistant-vs-standard-acrylic-difference) guide explains how to specify a UV-stabilised grade.",
      to: "",
    },
    {
      from: "Buyers comparing alternative clear plastics can also read [acrylic vs. PVC sheet](/en/blog/acrylic-vs-pvc-sheet-differences), [acrylic vs. PETG](/en/blog/acrylic-vs-petg-differences) and [anti-static acrylic board for electronics](/en/blog/anti-static-acrylic-board-for-electronics-and-cleanroom-applications).",
      to: "",
    },
    {
      from: "For box formats, lids and foam inserts, see our guide to [acrylic display boxes](/en/blog/everything-you-need-to-know-about-acrylic-display-boxes).",
      to: "",
    },
    {
      from: "The choice between cell-cast and extruded sheet is set out in [cast acrylic vs. extruded acrylic](/en/blog/cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose).",
      to: "",
    },
    {
      from: "Once the outline is cut, the edge finish decides how the part reads up close; the options are compared in [acrylic polishing methods](/en/blog/the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications).",
      to: "",
    },
    {
      from: "Temperature control is what separates a clean bend from a bubbled or stressed one — see [acrylic hot bending temperature control](/en/blog/acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends).",
      to: "",
    },
    {
      from: "If you are choosing between the two most common decoration methods, compare [UV printing vs. laser engraving on acrylic](/en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project).",
      to: "",
    },
    {
      from: "For machined components, covers and jigs made to a drawing rather than a catalogue item, see our [custom acrylic parts](/en/products/custom-acrylic-parts) range.",
      to: "",
    },
    {
      from: "For a worked example of how a drawing becomes a first prototype, see [developing a custom acrylic map display from drawings to the first prototype](/en/blog/developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype).",
      to: "",
    },
    {
      from: "If you are sourcing from China, start with our [Custom Acrylic Manufacturer in China](/en/blog/how-to-find-the-right-custom-acrylic-manufacturer-in-china) sourcing flow, then use the [Acrylic Display Quality Checklist](/en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist) to check sheet grade, edges and bonding before shipment.",
      to: "",
    },
    // Weave the links into the existing prose
    {
      from: "acrylic should be compared against other materials such as polycarbonate rather than decided on transparency or appearance alone.",
      to: "acrylic should be compared against [polycarbonate](/en/blog/acrylic-vs-polycarbonate-for-custom-displays) rather than decided on transparency or appearance alone.",
    },
    {
      from: "sheet with specific properties such as UV resistance or surface scratch resistance.",
      to: "sheet with specific properties such as [UV resistance](/en/blog/uv-resistant-vs-standard-acrylic-difference) or surface scratch resistance.",
    },
    {
      from: "Acrylic boxes can be designed as product display boxes, dust covers,",
      to: "Acrylic boxes can be designed as [product display boxes](/en/blog/everything-you-need-to-know-about-acrylic-display-boxes), dust covers,",
    },
    {
      from: "Common acrylic sheet mainly includes cast and extruded.",
      to: "Common acrylic sheet mainly includes [cast and extruded](/en/blog/cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose) sheet.",
    },
    {
      from: "After cutting, mechanical polishing, flame polishing or other edge treatment can be applied",
      to: "After cutting, [mechanical polishing, flame polishing or other edge treatment](/en/blog/the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications) can be applied",
    },
    {
      from: "so that poor structural design does not affect appearance or assembly.",
      to: "so that poor structural design does not affect appearance or assembly. [Temperature control](/en/blog/acrylic-hot-bending-temperature-control-tips-for-smooth-bubble-free-bends) during heating is what keeps the bend free of bubbles and stress marks.",
    },
    {
      from: "When selecting a process, confirm the graphic colour, position and accuracy, and whether wear resistance or weather resistance is required.",
      to: "When choosing between [UV printing and laser engraving on acrylic](/en/blog/uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project), confirm the graphic colour, position and accuracy, and whether wear resistance or weather resistance is required.",
    },
    {
      from: "A clear custom project normally starts with confirming requirements.",
      to: "Projects that start from a technical drawing rather than a catalogue item — such as [machined components, covers and jigs](/en/products/custom-acrylic-parts) or a one-off prototype like the [custom acrylic map display](/en/blog/developing-a-custom-acrylic-map-display-from-design-drawings-to-the-first-prototype) — follow the same workflow outlined below. A clear custom project normally starts with confirming requirements.",
    },
    {
      from: "for projects involving multiple processes or several parts, consider further whether the supplier can coordinate across process stages.",
      to: "for projects involving multiple processes or several parts, consider further whether the supplier can coordinate across process stages. Buyers evaluating [sourcing from China](/en/blog/how-to-find-the-right-custom-acrylic-manufacturer-in-china) can use the [acrylic display quality checklist](/en/blog/how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist) to verify sheet grade, edges and bonding before shipment.",
    },
  ],
};

/**
 * Heading text repairs for legacy articles whose markdown had two headings
 * concatenated on one line (no separator between them), or where the same
 * heading was reused twice on one page. Applied to the heading text only, so
 * the surrounding `##` / `* ` prefix and all body paragraphs stay untouched.
 * `occurrence` (1-based) disambiguates repeated headings.
 */
type HeadingFix = { from: string; to: string; occurrence?: number };

export const BLOG_HEADING_REPLACEMENTS: Record<string, HeadingFix[]> = {
  "acrylic-vs-glass-for-custom-displays": [
    { from: "What Is Acrylic?&Key Characteristics of Acrylic", to: "What Is Acrylic? & Key Characteristics of Acrylic" },
    { from: "What Is Glass?&Key Characteristics of Glass", to: "What Is Glass? & Key Characteristics of Glass" },
  ],
  "acrylic-vs-pvc-sheet-differences": [
    { from: "What Is Acrylic?&Key Characteristics of Acrylic", to: "What Is Acrylic? & Key Characteristics of Acrylic" },
    { from: "What Is PVC?&Key Characteristics of PVC", to: "What Is PVC? & Key Characteristics of PVC" },
  ],
  "acrylic-vs-petg-differences": [
    { from: "What Is Acrylic?&Key Characteristics of Acrylic", to: "What Is Acrylic? & Key Characteristics of Acrylic" },
    { from: "What Is PETG?&Key Characteristics of PETG", to: "What Is PETG? & Key Characteristics of PETG" },
  ],
  "acrylic-vs-polycarbonate-for-custom-displays": [
    { from: "What Is Acrylic?&Key Characteristics of Acrylic", to: "What Is Acrylic? & Key Characteristics of Acrylic" },
    { from: "What Is Polycarbonate?&Key Characteristics", to: "What Is Polycarbonate? & Key Characteristics" },
  ],
  "uv-resistant-vs-standard-acrylic-difference": [
    { from: "Characteristics of Standard Acrylic&Limitations of Standard Acrylic", to: "Characteristics & Limitations of Standard Acrylic" },
    { from: "How UV-Resistant Acrylic Works&Key Benefits of UV-Resistant Acrylic", to: "How UV-Resistant Acrylic Works & Key Benefits" },
  ],
  "uv-printing-vs-laser-engraving-on-acrylic-which-is-the-better-choice-for-your-project": [
    { from: "Key Advantages&Typical Applications", to: "Key Advantages & Typical Applications of UV Printing", occurrence: 1 },
    { from: "Key Advantages&Typical Applications", to: "Key Advantages & Typical Applications of Laser Engraving", occurrence: 2 },
  ],
  "acrylic-signs-types-benefits-applications-and-customization-guide": [
    // First occurrence introduces indoor vs outdoor; the second introduces the comparison table.
    { from: "Acrylic Signs for Indoor vs Outdoor Use", to: "Indoor vs Outdoor Acrylic Signs: Comparison", occurrence: 2 },
  ],
};

function applyContentOverrides(post: BlogPost): BlogPost {
  let content = post.content || "";
  const headingFixes = BLOG_HEADING_REPLACEMENTS[post.slug];
  if (headingFixes?.length) {
    for (const { from, to, occurrence } of headingFixes) {
      if (occurrence) {
        let seen = 0;
        content = content.split(from).map((part, i, parts) => {
          if (i === parts.length - 1) return part;
          seen += 1;
          return seen === occurrence ? to : from;
        }).join("");
      } else if (content.includes(from)) {
        content = content.split(from).join(to);
      }
    }
  }
  const replacements = BLOG_CONTENT_REPLACEMENTS[post.slug];
  if (replacements?.length) {
    for (const { from, to } of replacements) {
      const target = to === "" ? from + "\n\n" : from;
      if (content.includes(target)) {
        content = content.split(target).join(to);
      }
    }
  }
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
