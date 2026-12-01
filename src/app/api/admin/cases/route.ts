import { NextResponse } from "next/server";
import { getCaseStudies, saveCaseStudies, saveCaseStudy, saveCaseDocument } from "@/lib/data-store";
import { withAdminWrite } from "@/lib/admin-api";
import { requireAdmin } from "@/lib/auth";
import { buildCaseDocument, buildCaseRow } from "@/lib/case-document";

export const dynamic = "force-dynamic";

/** Lowercase, hyphenated, URL-safe. Mirrors the blog slug rule. */
function slugify(input: string): string {
  return String(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET() {
  const cases = await getCaseStudies();
  return NextResponse.json(cases);
}

/**
 * Save every project row at once.
 *
 * Kept for backwards compatibility — the admin list page no longer uses it.
 * Editing one project goes through PUT /api/admin/cases/[slug], which writes
 * the row and the long-form document together. This endpoint only touches the
 * nine `case_studies` columns and rewrites every row it is given.
 */
export async function PUT(request: Request) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const body = await request.json();
  return withAdminWrite(async () => {
    await saveCaseStudies(body);
    return { success: true };
  });
}

/**
 * Create a new case study.
 *
 * The public route for a case is /en/projects/{slug}, so the slug decides
 * the URL. It is derived from the title unless one is supplied.
 *
 * The row and the long-form body are written as one unit, exactly like the
 * edit endpoint does: the new-project form carries all fourteen page
 * sections, the manufacturing parameter table and the internal links, and
 * they are stored in the same request. The document is written first — if
 * the `case_documents` table does not exist, nothing is created at all
 * rather than a project with an empty body.
 */
export async function POST(request: Request) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const body = await request.json();
  const title = String(body.title ?? "").trim();
  if (!title) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }

  const slug = slugify(body.slug || title);
  if (!slug) {
    return NextResponse.json({ error: "Could not derive a slug from that title" }, { status: 400 });
  }

  const existing = await getCaseStudies();
  if (existing.some((c) => c.slug === slug)) {
    return NextResponse.json(
      { error: `A case study with the slug "${slug}" already exists` },
      { status: 409 },
    );
  }

  const row = buildCaseRow(body, null);
  const { content, warnings } = buildCaseDocument(body, slug);

  // The hero image is stored in `case_documents`, not in the row: the row
  // keeps the image that shipped with the repository, and the document
  // carries the one that was uploaded. A new project has no repository copy,
  // so the document holds it alone — the row gets it too, because the
  // listing pages read the row.
  const image = String(body.image ?? "").trim();
  row.slug = slug;
  row.title = title;
  row.image = image;

  return withAdminWrite(
    async () => {
      // The document first: a project row without its body would render as
      // an empty page.
      await saveCaseDocument(slug, content, image || null);
      await saveCaseStudy(row);
      return { ...row, warnings };
    },
    201,
  );
}
