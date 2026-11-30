import { NextResponse } from "next/server";
import { getProducts, saveProducts } from "@/lib/data-store";
import { withAdminWrite } from "@/lib/admin-api";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const list = await getProducts();
  return NextResponse.json(list);
}

export async function POST(request: Request) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const body = await request.json();
  const products = await getProducts();
  const maxSort = Math.max(0, ...products.map((p: any) => p.sort || 0));
  const newProduct = { ...body, slug: body.name.toLowerCase().replace(/\s+/g, "-"), sort: maxSort + 1 };
  products.push(newProduct);
  return withAdminWrite(
    async () => {
      await saveProducts(products);
      return newProduct;
    },
    201,
  );
}
