import { NextResponse } from "next/server";
import { getCaseStudies, saveCaseStudies, saveCaseStudy } from "@/lib/data-store";
import { withAdminWrite } from "@/lib/admin-api";
import { requireAdmin } from "@/lib/auth";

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
 * Only the row is created here. The long-form body (the page sections, the
 * manufacturing parameter table, the gallery and the internal links) is
 * written to the `case_documents` table by the per-project editor at
 * /en/admin/cases/[slug], which opens right after this form is submitted.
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

  const newCase = {
    slug,
    title,
    client: String(body.client ?? "").trim(),
    industry: String(body.industry ?? "").trim(),
    challenge: String(body.challenge ?? "").trim(),
    solution: String(body.solution ?? "").trim(),
    results: String(body.results ?? "").trim(),
    image: String(body.image ?? "").trim(),
    featured: Boolean(body.featured),
  };

  return withAdminWrite(
    async () => {
      await saveCaseStudy(newCase);
      return newCase;
    },
    201,
  );
}
