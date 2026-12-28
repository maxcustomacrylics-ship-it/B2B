/**
 * Phase 1 keyword-ownership title overrides (2026-12-28).
 *
 * Blog titles and excerpts live in the Supabase `blog_posts` table, which cannot
 * be written from this checkout (no service_role key). Applying the override at
 * render time — the same pattern as `src/data/blog-link-corrections.json` —
 * makes the canonical title, H1, meta description, Open Graph, JSON-LD and
 * blog cards agree immediately, with no database migration.
 *
 * When the admin panel next saves any blog post, `saveBlogPosts()` reads through
 * `getBlogPosts()` and upserts the whole table, so these titles are persisted
 * into Supabase automatically. This table can then be removed.
 *
 * Each primary keyword must appear at the start of its page's title, and no two
 * pages may claim the same primary:
 *   - acrylic-signs-types-...        → types of acrylic signs (not "acrylic signs")
 *   - uv-resistant-vs-standard-...   → uv resistant acrylic (merged with the
 *                                      retired buying-guide article)
 *   - how-to-find-...-in-china       → custom acrylic manufacturer china (sourcing flow)
 *   - how-to-choose-...-checklist    → acrylic display quality checklist (QC only)
 */
export type BlogTitleOverride = {
  title: string;
  excerpt?: string;
};

export const BLOG_TITLE_OVERRIDES: Record<string, BlogTitleOverride> = {
  "acrylic-signs-types-benefits-applications-and-customization-guide": {
    title: "Types of Acrylic Signs: Benefits, Applications & Customization",
    excerpt:
      "Compare types of acrylic signs — logo panels, dimensional letters, wayfinding and room signs — with mounting, finish and customization options for B2B buyers.",
  },
  "uv-resistant-vs-standard-acrylic-difference": {
    title: "UV Resistant Acrylic Board vs Standard Acrylic: Differences, Applications & Buying Guide",
    excerpt:
      "Compare UV-resistant and standard acrylic sheets for yellowing, light transmission and outdoor life. Includes a B2B buying checklist for displays and signage.",
  },
  "how-to-find-the-right-custom-acrylic-manufacturer-in-china": {
    title: "How to Find a Custom Acrylic Manufacturer in China: Factory vs Trading Partner",
    excerpt:
      "A step-by-step B2B sourcing guide for custom acrylic products in China: factory vs trading company, MOQ, samples, certifications and quotation checks.",
  },
  "how-to-choose-an-acrylic-display-manufacturer-in-china-a-sourcing-agent-s-checklist": {
    title: "Acrylic Display Quality Checklist: Avoid Cracking, Cheap Sheets & Polishing Shortcuts",
    excerpt:
      "A practical QC checklist for custom acrylic displays: spot cast-vs-extruded substitution, edge-cracking, poor polishing and bonding defects before shipment.",
  },
};
