import { CASE_SECTIONS, LINKABLE_SERVICES } from "@/lib/case-sections";
import type { CaseDocument, CaseStudy } from "@/lib/types";

/**
 * The long-form document of a project page.
 *
 * Both the create endpoint (`POST /api/admin/cases`) and the edit endpoint
 * (`PUT /api/admin/cases/[slug]`) build the document the same way, so a
 * project created through the new-project form is byte-for-byte the same
 * shape as a project that was edited later on.
 */

const KNOWN_SECTION_IDS = new Set<string>(CASE_SECTIONS.map((s) => s.id));
const LINKABLE_SERVICE_SLUGS = new Set(LINKABLE_SERVICES.map((s) => s.slug));

export function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function asBool(value: unknown): boolean {
  return value === true || value === "true";
}

export function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

export type BuiltDocument = {
  content: CaseDocument;
  warnings: string[];
};

/**
 * Build the document from the request body.
 *
 * `slug` is the project the document belongs to — a project may not link to
 * itself, and only services that have a page of their own may be linked.
 */
export function buildCaseDocument(body: Record<string, unknown>, slug: string): BuiltDocument {
  const warnings: string[] = [];

  const sections = Array.isArray(body.sections)
    ? (body.sections as { heading?: unknown; body?: unknown }[])
        .map((s) => ({ heading: asString(s.heading).trim(), body: asString(s.body) }))
        .filter((s) => s.heading)
    : [];

  // Only services that have a routable page may be linked: flame-polishing
  // and thermoforming are 301 redirect targets (see legacy-redirects.mjs),
  // and a link to them sends a crawler through a redirect for nothing.
  const requestedServices = asStringArray(body.related_services);
  const relatedServices = requestedServices.filter((s) => LINKABLE_SERVICE_SLUGS.has(s));
  for (const s of requestedServices) {
    if (!LINKABLE_SERVICE_SLUGS.has(s)) {
      warnings.push(
        `"${s}" was removed from Processes Applied — there is no /en/services/${s} page.`,
      );
    }
  }

  // A project may not link to itself.
  const requestedCases = asStringArray(body.related_cases);
  const relatedCases = requestedCases.filter((s) => s !== slug);
  for (const s of requestedCases) {
    if (s === slug) {
      warnings.push("The project was removed from its own Related Projects list.");
    }
  }

  const hiddenSections = asStringArray(body.hidden_sections).filter((id) =>
    KNOWN_SECTION_IDS.has(id),
  );

  const specTable = Array.isArray(body.spec_table)
    ? (body.spec_table as { label?: unknown; value?: unknown }[])
        .map((r) => ({ label: asString(r.label).trim(), value: asString(r.value).trim() }))
        .filter((r) => r.label)
    : [];

  const content: CaseDocument = {
    client_type: asString(body.client_type).trim(),
    sections,
    process_steps: asStringArray(body.process_steps).filter(Boolean),
    spec_table: specTable,
    gallery: asStringArray(body.gallery).filter(Boolean),
    related_products: asStringArray(body.related_products).filter(Boolean),
    related_services: relatedServices,
    related_cases: relatedCases,
    hidden_sections: hiddenSections,
    word_count: Number.isFinite(Number(body.word_count))
      ? Number(body.word_count)
      : undefined,
    meta_description: asString(body.meta_description).trim(),
    image_width: Number.isFinite(Number(body.image_width))
      ? Number(body.image_width)
      : undefined,
    image_height: Number.isFinite(Number(body.image_height))
      ? Number(body.image_height)
      : undefined,
  };

  return { content, warnings };
}

/**
 * The row columns of `case_studies`, taken from the request body.
 *
 * `existing` is the row as it is stored right now; it is used as the
 * fallback for the fields the body does not carry.
 */
export function buildCaseRow(
  body: Record<string, unknown>,
  existing: CaseStudy | null,
): CaseStudy {
  const base = (existing ?? {
    slug: "",
    title: "",
    client: "",
    industry: "",
    challenge: "",
    solution: "",
    results: "",
    image: "",
    featured: false,
  }) as CaseStudy;

  return {
    ...base,
    title: asString(body.title).trim() || base.title,
    client: asString(body.client).trim(),
    industry: asString(body.industry).trim(),
    challenge: asString(body.challenge),
    solution: asString(body.solution),
    results: asString(body.results),
    featured: asBool(body.featured),
  };
}
