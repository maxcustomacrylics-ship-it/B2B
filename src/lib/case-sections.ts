/**
 * The canonical list of sections a project (case study) page is made of.
 *
 * The admin editor and the public renderer must agree on this list exactly:
 * the editor writes the "show / hide" flags and the bodies, the renderer
 * reads them. Keeping the definition in one module is what stops the two
 * from drifting apart — a section added here appears in the editor and on
 * the page at the same time, with the same heading.
 *
 * This module is imported by client components, so it must stay free of
 * server-only imports.
 */

export type CaseSectionId =
  | "project-overview"
  | "solution"
  | "results"
  | "client-background"
  | "design-constraints"
  | "material-and-process-selection"
  | "dimensions-and-tolerances"
  | "quality-control"
  | "delivery"
  | "client-outcomes"
  | "manufacturing-parameters"
  | "products-used"
  | "processes-applied"
  | "related-projects";

/**
 * `column` — the body lives in a `case_studies` column (challenge / solution /
 *   results).
 * `doc` — the body lives in the case document, keyed by heading.
 * `table` — a label/value table (manufacturing parameters).
 * `products` / `services` / `cases` — pick lists that render as internal links.
 */
export type CaseSectionKind =
  | "text"
  | "table"
  | "products"
  | "services"
  | "cases";

export type CaseSectionDef = {
  id: CaseSectionId;
  /** The heading as it appears on the public page. */
  label: string;
  kind: CaseSectionKind;
  /** Where the editable body of this section lives. */
  source: "column" | "doc" | "doc-list";
  /** Shown under the toggle in the admin editor. */
  hint: string;
};

/**
 * The 14 sections of a project page, in the order they are rendered.
 *
 * The first three take their text from the `case_studies` row; the seven
 * middle ones from the case document's `sections` array (matched by heading);
 * the last four are structured lists.
 */
export const CASE_SECTIONS: CaseSectionDef[] = [
  {
    id: "project-overview",
    label: "Project Overview",
    kind: "text",
    source: "column",
    hint: "The brief: client type, industry and the challenge that was solved.",
  },
  {
    id: "solution",
    label: "Solution",
    kind: "text",
    source: "column",
    hint: "How the project was approached and manufactured.",
  },
  {
    id: "results",
    label: "Results",
    kind: "text",
    source: "column",
    hint: "The outcome the client got from the finished parts.",
  },
  {
    id: "client-background",
    label: "Client Background",
    kind: "text",
    source: "doc",
    hint: "Who the client is and what they were trying to achieve.",
  },
  {
    id: "design-constraints",
    label: "Design Constraints",
    kind: "text",
    source: "doc",
    hint: "Structural, load, optical and safety constraints on the design.",
  },
  {
    id: "material-and-process-selection",
    label: "Material and Process Selection",
    kind: "text",
    source: "doc",
    hint: "Why this acrylic grade and this manufacturing route were chosen.",
  },
  {
    id: "dimensions-and-tolerances",
    label: "Dimensions and Tolerances",
    kind: "text",
    source: "doc",
    hint: "Key dimensions and the tolerances they were held to.",
  },
  {
    id: "quality-control",
    label: "Quality Control",
    kind: "text",
    source: "doc",
    hint: "The inspection and QA steps run on the parts.",
  },
  {
    id: "delivery",
    label: "Delivery",
    kind: "text",
    source: "doc",
    hint: "Lead time, packaging and logistics.",
  },
  {
    id: "client-outcomes",
    label: "Client Outcomes",
    kind: "text",
    source: "doc",
    hint: "What the client reported back after delivery.",
  },
  {
    id: "manufacturing-parameters",
    label: "Manufacturing Parameters",
    kind: "table",
    source: "doc-list",
    hint: "Label/value table of the build specification.",
  },
  {
    id: "products-used",
    label: "Products Used",
    kind: "products",
    source: "doc-list",
    hint: "Links to the product pages this project used.",
  },
  {
    id: "processes-applied",
    label: "Processes Applied",
    kind: "services",
    source: "doc-list",
    hint: "Links to the service pages for the processes used.",
  },
  {
    id: "related-projects",
    label: "Related Projects",
    kind: "cases",
    source: "doc-list",
    hint: "Links to other project pages on this site.",
  },
];

export const CASE_SECTION_IDS: CaseSectionId[] = CASE_SECTIONS.map((s) => s.id);

/**
 * Services that have a routable page under /en/services/{slug}.
 *
 * Only these six may be linked from a project page. `flame-polishing` and
 * `thermoforming` exist in `src/data/service-pages.ts` but are 301 redirect
 * targets (see `src/lib/legacy-redirects.mjs`) — linking to them would send
 * a crawler through a redirect for no reason.
 *
 * The labels below are the anchor text the public page has always used.
 * `src/data/service-pages.ts` uses slightly different wording for three of
 * them; changing the anchor text of a live page is an internal-link change
 * and has to be approved before it ships, so the live wording is kept.
 */
export const LINKABLE_SERVICES: { slug: string; label: string }[] = [
  { slug: "laser-cutting", label: "Laser Cutting" },
  { slug: "cnc-machining", label: "CNC Machining" },
  { slug: "diamond-polishing", label: "Diamond Edge Polishing" },
  { slug: "uv-printing", label: "UV Printing" },
  { slug: "bonding-assembly", label: "Bonding and Assembly" },
  { slug: "oem-project-support", label: "Quality Control and OEM Support" },
];

export function isLinkableService(slug: string): boolean {
  return LINKABLE_SERVICES.some((s) => s.slug === slug);
}

export function serviceLabel(slug: string): string | undefined {
  return LINKABLE_SERVICES.find((s) => s.slug === slug)?.label;
}

/**
 * Map a stored section heading back to its section id.
 *
 * The seven document-backed sections are matched by their heading, so a
 * heading that does not match any known section is simply not toggleable
 * (it still renders).
 */
export function sectionIdByHeading(heading: string): CaseSectionId | null {
  const needle = heading.trim().toLowerCase();
  const hit = CASE_SECTIONS.find(
    (s) => s.source === "doc" && s.label.toLowerCase() === needle,
  );
  return hit ? hit.id : null;
}

export function sectionLabel(id: string): string {
  return CASE_SECTIONS.find((s) => s.id === id)?.label ?? id;
}
