import { NextResponse } from "next/server";
import {
  getCaseBySlug,
  getCaseDocument,
  saveCaseStudy,
  saveCaseDocument,
} from "@/lib/data-store";
import { withAdminWrite } from "@/lib/admin-api";
import { requireAdmin } from "@/lib/auth";
import { buildCaseDocument, buildCaseRow } from "@/lib/case-document";
import type { CaseStudy } from "@/lib/types";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

/**
 * The one project, with everything the editor needs.
 *
 * `case` is the merged view (database row + repository copy + saved
 * document, the document winning); `doc` is what is actually stored in
 * `case_documents`, so the editor can tell "this was edited" from "this is
 * still the repository copy".
 */
export async function GET(_request: Request, { params }: Params) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const { slug } = await params;
  const found = await getCaseBySlug(slug);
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

  const existing = await getCaseBySlug(slug);
  if (!existing) {
    return NextResponse.json({ error: `No project with the slug "${slug}"` }, { status: 404 });
  }

  const existingDoc = await getCaseDocument(slug);

  // ── the row and the document ────────────────────────────────────────────
  const row: CaseStudy = buildCaseRow(body, existing);
  const { content, warnings } = buildCaseDocument(body, slug);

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
