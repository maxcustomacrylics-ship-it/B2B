import { NextResponse } from "next/server";
import { getBlogPosts, saveBlogPosts } from "@/lib/data-store";
import { requireAdmin } from "@/lib/auth";
import { withAdminWrite } from "@/lib/admin-api";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const posts = await getBlogPosts();
  const post = posts.find((p) => p.slug === slug);
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(post);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const { slug } = await params;
  const body = await request.json();
  const posts = await getBlogPosts();
  const index = posts.findIndex((p) => p.slug === slug);
  if (index === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // The editor allows changing the slug. Honour body.slug when supplied, but
  // reject collisions with a different post so URLs stay unique.
  const newSlug = (body.slug || slug).trim();
  if (!newSlug) {
    return NextResponse.json({ error: "Slug cannot be empty" }, { status: 400 });
  }
  if (newSlug !== slug && posts.some((p) => p.slug === newSlug)) {
    return NextResponse.json({ error: "A post with this slug already exists" }, { status: 409 });
  }

  const updated = { ...posts[index], ...body, slug: newSlug };
  posts[index] = updated;
  return withAdminWrite(async () => {
    await saveBlogPosts(posts);
    return { ...updated, previousSlug: slug };
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const { slug } = await params;

  // Remove from Supabase directly
  // Writes must use the service-role key — never fall back to the public anon key.
  const supabaseUrl = "https://xwchzipgujhughzngolj.supabase.co";
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (supabaseKey) {
    try {
      await fetch(`${supabaseUrl}/rest/v1/blog_posts?slug=eq.${encodeURIComponent(slug)}`, {
        method: "DELETE",
        headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}`, Prefer: "return=minimal" },
      });
    } catch (e) { console.error("[supabase] delete blog failed:", e); }
  } else {
    console.error("[supabase] SUPABASE_SERVICE_ROLE_KEY not set — skipping direct delete");
  }

  // Remove from local JSON
  let posts = await getBlogPosts();
  posts = posts.filter((p) => p.slug !== slug);
  await saveBlogPosts(posts);
  return NextResponse.json({ success: true });
}
