import { NextResponse } from "next/server";
import { getMessagesData, saveMessagesData } from "@/lib/data-store";
import { withAdminWrite } from "@/lib/admin-api";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await getMessagesData("en");
  return NextResponse.json(data);
}

export async function PUT(request: Request) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const body = await request.json();
  return withAdminWrite(async () => {
    await saveMessagesData(body, "en");
    return { success: true };
  });
}
