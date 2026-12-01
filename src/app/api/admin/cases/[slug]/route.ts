import { NextResponse } from "next/server";
import {
  getCaseStudies,
  getCaseDocument,
  saveCaseStudy,
  saveCaseDocument,
} from "@/lib/data-store";
import { withAdminWrite } from "@/lib/admin-api";
import { requireAdmin } from "@/lib/auth";
import { CASE_SECTIONS, LINKABLE_SERVICES } from "@/lib/case-sections";
import type { CaseDocument, CaseStudy } from "@/lib/types";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

const KNOWN_SECTION_IDS = new Set<string>(CASE_SECTIONS.map((s) => s.id));
const LINKABLE_SERVICE_SLUGS = new Set(LINKABLE_SERVICES.map((s) => s.slug));

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asBool(value: unknown): boolean {
  return value === true || value === "true";
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

/**
 * The one project, with everything the editor needs.
 *
 * `case` is the merged view (database row + repository copy + saved
 * document); `doc` is what is actually stored in `case_documents`, so the
 * editor can tell "this was edited" from "this is still the repository
 * copy".
 */
export async function GET(_request: Request, { params }: Params) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const { slug } = await params;
  const all = await getCaseStudies();
  const found = all.find((c) => c.slug === slug);
  if (!found) {
    return NextResponse.json({ error: `No project with the slug "${slug}"` }, { status: 404 });
  }

  const doc = await getCaseDocument(slug);
  return NextResponse.json({
    case: found,
    doc: doc ? { content: doc.content ?? {}, image: doc.image } : null,
  });
}

/**
 * Save one project: the nine columns of `case_studies` plus the long-form
 * document in `case_documents`.
 *
 * The two are written as one unit — a saved document on top of an unsaved
 * row would render content that belongs to a different set of headings.
 */
export async function PUT(request: Request, { params }: Params) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const { slug } = await params;
  const body = await request.json();

  const all = await getCaseStudies();
  const existing = all.find((c) => c.slug === slug);
  if (!existing) {
    return NextResponse.json({ error: `No project with the slug "${slug}"` }, { status: 404 });
  }

  const existingDoc = await getCaseDocument(slug);
  const warnings: string[] = [];

  // ── the row ──────────────────────────────────────────────────────────────
  const row: CaseStudy = {
    ...existing,
    title: asString(body.title).trim() || existing.title,
    client: asString(body.client).trim(),
    industry: asString(body.industry).trim(),
    challenge: asString(body.challenge),
    solution: asString(body.solution),
    results: asString(body.results),
    featured: asBool(body.featured),
  };

  // ── the document ─────────────────────────────────────────────────────────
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
      : existing.word_count,
    meta_description: asString(body.meta_description).trim(),
    image_width: Number.isFinite(Number(body.image_width))
      ? Number(body.image_width)
      : undefined,
    image_height: Number.isFinite(Number(body.image_height))
      ? Number(body.image_height)
      : undefined,
  };

  // ── the hero image ───────────────────────────────────────────────────────
  // The image lives in its own column of `case_documents` so that the
  // listing pages can fetch it without pulling the whole document. When the
  // editor did not touch the image, the stored value is kept as it is —
  // otherwise the repository copy would be copied into the database on the
  // first save and would never be refreshed again.
  let image = existingDoc?.image ?? null;
  if (typeof body.image === "string") {
    const requested = body.image.trim();
    if (requested !== existing.image) {
      image = requested || null;
    }
  }

  return withAdminWrite(async () => {
    // The document is written first: if the `case_documents` table does not
    // exist yet, the edit is rejected as a whole instead of leaving a row
    // that was saved with a body that was not.
    await saveCaseDocument(slug, content, image);
    // The hero image is written to the document, not to the row: the row
    // still carries the image that shipped with the repository, and writing
    // the merged value back would copy it into the database.
    const { image: _rowImage, ...rowWithoutImage } = row;
    await saveCaseStudy(rowWithoutImage as CaseStudy);
    return {
      success: true,
      slug,
      warnings,
    };
  });
}
