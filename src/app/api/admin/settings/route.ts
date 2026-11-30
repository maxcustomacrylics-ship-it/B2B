import { NextResponse } from "next/server";
import { getSettings, saveSettings } from "@/lib/data-store";
import { withAdminWrite } from "@/lib/admin-api";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await getSettings();
  return NextResponse.json(s);
}

export async function PUT(request: Request) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const body = await request.json();
  return withAdminWrite(async () => {
    await saveSettings(body);
    return { success: true };
  });
}
