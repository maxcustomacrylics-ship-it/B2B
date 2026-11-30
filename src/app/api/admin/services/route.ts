import { NextResponse } from "next/server";
import { getServices, saveServices } from "@/lib/data-store";
import { withAdminWrite } from "@/lib/admin-api";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const list = await getServices();
  return NextResponse.json(list);
}

export async function PUT(request: Request) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const body = await request.json();
  return withAdminWrite(async () => {
    await saveServices(body);
    return { success: true };
  });
}
