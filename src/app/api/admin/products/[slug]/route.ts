import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getProducts, saveProduct } from "@/lib/data-store";
import { TAGS } from "@/lib/data-cache";
import { requireAdmin } from "@/lib/auth";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const products = await getProducts();
  const product = products.find((p) => p.slug === slug);
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(product);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const { slug } = await params;
  const body = await request.json();
  const products = await getProducts();
  const index = products.findIndex((p) => p.slug === slug);
  if (index === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  products[index] = { ...products[index], ...body, slug };
  await saveProduct(products[index]);
  return NextResponse.json(products[index]);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const { slug } = await params;

  // 1. Delete from Supabase directly.
  // Writes must use the service-role key — never fall back to the public anon key.
  const supabaseUrl = "https://xwchzipgujhughzngolj.supabase.co";
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseKey) {
    console.error("[supabase] SUPABASE_SERVICE_ROLE_KEY not set — refusing silent delete");
    return NextResponse.json(
      { error: "Delete failed: the database write key is not configured." },
      { status: 500 }
    );
  }

  let deleteResponse: Response;
  try {
    deleteResponse = await fetch(
      `${supabaseUrl}/rest/v1/products?slug=eq.${encodeURIComponent(slug)}`,
      {
        method: "DELETE",
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          Prefer: "return=minimal",
        },
      }
    );
  } catch (e) {
    console.error("[supabase] delete product request failed:", e);
    return NextResponse.json(
      { error: "Delete failed: could not reach the database." },
      { status: 502 }
    );
  }

  // The old handler ignored the response and always returned success, so a
  // rejected delete looked fine in the admin UI while the row stayed live.
  if (!deleteResponse.ok) {
    const detail = (await deleteResponse.text()).slice(0, 300);
    console.error("[supabase] delete product rejected:", deleteResponse.status, detail);
    return NextResponse.json(
      { error: "Delete failed: the database rejected the request.", detail },
      { status: 502 }
    );
  }

  // 2. Update the local development mirror. On Vercel this is a per-instance
  // /tmp file and is not authoritative; Supabase is.
  const DATA_DIR = process.env.VERCEL ? "/tmp/data" : path.join(process.cwd(), "src", "data");
  const products = (await getProducts()).filter((p) => p.slug !== slug);
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(path.join(DATA_DIR, "products.json"), JSON.stringify(products, null, 2), "utf-8");
  } catch {}

  // 3. getProducts()/getProductBySlug() are wrapped in unstable_cache with a
  // 300s fallback. Without this invalidation the deleted product keeps
  // rendering on every page that reads the cached catalogue.
  revalidateTag(TAGS.products);

  return NextResponse.json({ success: true });
}
