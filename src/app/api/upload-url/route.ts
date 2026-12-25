import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { checkRateLimit } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase";
import { ENQUIRY_BUCKET } from "@/lib/storage";
import { isAllowedAttachment } from "@/lib/attachment-rules";

export const dynamic = "force-dynamic";

/**
 * Issues a signed upload URL for the private `enquiries`
 * bucket. The browser uploads the file directly to Supabase Storage, so the
 * request never hits Vercel's ~4.5 MB serverless body limit. Only the small
 * storage path is later submitted with the enquiry form.
 */
export async function POST(request: Request) {
  try {
    const limit = checkRateLimit(request, "upload-url", 30, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many upload attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
      );
    }

    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const size = Number(body?.size);
    const type = typeof body?.type === "string" ? body.type.toLowerCase() : "";

    if (!name || name.length > 255 || name.includes("/") || name.includes("\\")) {
      return NextResponse.json({ error: "Invalid file name." }, { status: 400 });
    }
    const validationError = isAllowedAttachment(name, size, type);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const sb = getSupabaseAdmin();
    if (!sb) {
      return NextResponse.json(
        { error: "Upload service is temporarily unavailable. Please email your drawing instead." },
        { status: 503 }
      );
    }

    const safeName = name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-120);
    const objectPath = `inquiries/${new Date().toISOString().slice(0, 10)}/${Date.now()}-${randomUUID().slice(0, 8)}-${safeName}`;
    const { data, error } = await sb.storage
      .from(ENQUIRY_BUCKET)
      .createSignedUploadUrl(objectPath);

    if (error || !data) {
      console.error("[upload-url] could not sign upload:", error?.message ?? error);
      return NextResponse.json(
        { error: "Could not prepare upload. Please try again." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      path: objectPath,
      token: data.token,
      signedUrl: data.signedUrl,
    });
  } catch (error) {
    console.error("[upload-url] error:", error);
    return NextResponse.json({ error: "Could not prepare upload." }, { status: 500 });
  }
}
