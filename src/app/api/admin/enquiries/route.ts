import { NextResponse } from "next/server";
import { listEnquiries, setEnquiryStatus } from "@/lib/enquiry-store";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const enquiries = await listEnquiries();
  return NextResponse.json(enquiries);
}

export async function PUT(request: Request) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  let body: { id?: number | null; localKey?: string | null; status?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  // A Supabase row is addressed by id; a row in the local JSONL fallback has
  // no database id and is addressed by its localKey.
  const rawId = body.id;
  const id =
    rawId === null || rawId === undefined
      ? null
      : Number.isFinite(Number(rawId))
        ? Number(rawId)
        : null;
  const localKey = body.localKey ? String(body.localKey) : null;
  const status = String(body.status || "");

  if ((id === null && !localKey) || !["new", "read", "handled"].includes(status)) {
    return NextResponse.json({ error: "Invalid id or status" }, { status: 400 });
  }
  if (id !== null && !Number.isFinite(id)) {
    return NextResponse.json({ error: "Invalid id or status" }, { status: 400 });
  }

  const ok = await setEnquiryStatus(id, localKey, status as "new" | "read" | "handled");
  if (!ok) {
    return NextResponse.json(
      { error: "Could not update the enquiry status" },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
