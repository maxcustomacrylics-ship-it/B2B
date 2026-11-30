import { NextResponse } from "next/server";
import { getCaseStudies, saveCaseStudies } from "@/lib/data-store";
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
 * Note: the long-form body (sections / spec table / gallery) is not part of
 * this row — it lives in src/data/case-details.json and is overlaid onto
 * the database row by mergeCaseDetails(). A case created here will render
 * without a long-form body until an entry is added to that file.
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
      await saveCaseStudies([...existing, newCase]);
      return newCase;
    },
    201,
  );
}
