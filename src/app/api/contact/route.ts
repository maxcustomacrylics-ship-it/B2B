import { NextResponse } from "next/server";
import path from "path";
import { checkRateLimit, isHoneypotTripped } from "@/lib/rate-limit";
import { saveEnquiry, updateEnquiryDelivery } from "@/lib/enquiry-store";
import { notifyEnquiry } from "@/lib/enquiry-notify";
import { parseDirectAttachments } from "@/lib/direct-attachments";

export const dynamic = "force-dynamic";
// Browsers report wildly inconsistent MIME types for CAD files (.dwg/.dxf/
// .step/.stl/.ai) — often an empty string, image/vnd.dwg, model/stl, etc.
// Gating on both extension AND MIME rejected real customer drawings with a
// 400 even though the file selector accepted them. The extension whitelist
// plus private storage and signed download URLs is the real safety boundary;
// MIME is only used to block actively dangerous types.
const BLOCKED_ATTACHMENT_TYPES = [
  "text/html",
  "application/xhtml+xml",
  "application/javascript",
  "text/javascript",
  "application/x-msdownload",
  "application/x-msdos-program",
  "application/x-sh",
  "application/x-bat",
];
const ALLOWED_ATTACHMENT_EXTENSIONS = [
  ".pdf", ".jpg", ".jpeg", ".png", ".webp", ".avif",
  ".doc", ".docx", ".xls", ".xlsx", ".dxf", ".dwg", ".ai", ".eps",
  ".stp", ".step", ".igs", ".iges", ".stl", ".txt",
];
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    // Rate limit per client IP — each request sends an email, so this bounds
    // mail-bombing and Resend quota abuse.
    const limit = checkRateLimit(request, "contact", 5, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
      );
    }

    const formData = await request.formData();

    // Honeypot — hidden field, silently accept without sending mail.
    if (isHoneypotTripped(formData)) {
      return NextResponse.json({ message: "Inquiry received successfully" }, { status: 200 });
    }

    const name = formData.get("name")?.toString() || "";
    const email = formData.get("email")?.toString() || "";
    const company = formData.get("company")?.toString() || "";
    const phone = formData.get("phone")?.toString() || "";
    const productInterest = formData.get("productInterest")?.toString() || "";
    const message = formData.get("message")?.toString() || "";
    const productSlug = formData.get("productSlug")?.toString() || "";
    const drawing = formData.get("drawing") as File | null;

    // Structured specifications chosen in the product-page selector.
    let specs: Record<string, string> = {};
    const specsRaw = formData.get("specs")?.toString() || "";
    if (specsRaw) {
      try {
        const parsed = JSON.parse(specsRaw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          for (const [k, v] of Object.entries(parsed)) {
            if (typeof v === "string" && v.length > 0 && v.length <= 200) {
              specs[k] = v;
            }
          }
        }
      } catch {
        // Malformed specs payload — fall back to the free-text message.
      }
    }

    // Validation
    if (!name || name.length < 2) return NextResponse.json({ error: "Name is required" }, { status: 400 });
    if (name.length > 120) return NextResponse.json({ error: "Name is too long" }, { status: 400 });
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    if (!company) return NextResponse.json({ error: "Company is required" }, { status: 400 });
    if (company.length > 200) return NextResponse.json({ error: "Company is too long" }, { status: 400 });
    if (!message || message.length < 5) return NextResponse.json({ error: "Message must be at least 5 characters" }, { status: 400 });
    if (message.length > 5000) return NextResponse.json({ error: "Message is too long" }, { status: 400 });

    // Read the uploaded drawing into memory. It is stored by saveEnquiry() in
    // Supabase Storage — writing it to public/uploads worked only on a local
    // machine, because Vercel's filesystem is read-only in production.
    let drawingBuffer: Buffer | null = null;
    if (drawing && drawing.size > 0) {
      if (drawing.size > MAX_ATTACHMENT_SIZE) {
        return NextResponse.json({ error: "File too large. Max 10MB." }, { status: 400 });
      }
      const ext = path.extname(drawing.name || "").toLowerCase();
      const mime = (drawing.type || "").toLowerCase();
      if (!ALLOWED_ATTACHMENT_EXTENSIONS.includes(ext) || BLOCKED_ATTACHMENT_TYPES.includes(mime)) {
        return NextResponse.json({ error: `Unsupported file type. Allowed: ${ALLOWED_ATTACHMENT_EXTENSIONS.join(", ")}` }, { status: 400 });
      }
      try {
        drawingBuffer = Buffer.from(await drawing.arrayBuffer());
      } catch (e) { console.error("File read failed:", e); }
    }

    // Resolve browser-direct uploads (up to 10 MB each, bypassing Vercel's
    // 4.5 MB body limit). Legacy multipart `drawing` uploads remain supported.
    const direct = await parseDirectAttachments(formData, message);

    // ── Persist first, then notify ──────────────────────────────────────
    // The enquiry is written to the durable store BEFORE the mail attempt.
    // Mail delivery is unreliable here (the domain has no MX record), so the
    // database copy is what actually guarantees the lead is not lost.
    const enquiry = await saveEnquiry({
      source: "contact",
      name,
      email,
      company,
      phone,
      message: direct.message,
      productInterest,
      productSlug,
      specs,
      drawingPath: direct.drawingPath,
      drawingName: direct.drawingName,
      drawing: drawingBuffer
        ? {
            name: drawing!.name || "drawing",
            type: drawing!.type || "application/octet-stream",
            buffer: drawingBuffer,
          }
        : null,
    });

    // Attempt the notification. A failure here no longer means the enquiry
    // is lost — it is in the admin inbox and the delivery error is recorded
    // on the row.
    const notification = await notifyEnquiry({
      source: "contact",
      name,
      email,
      company,
      phone,
      message: direct.message,
      productInterest,
      productSlug,
      specs,
      drawingName: enquiry.drawingName,
      drawingPath: enquiry.drawingPath,
    });

    await updateEnquiryDelivery(
      enquiry,
      notification.delivered,
      notification.error,
    );

    if (!notification.delivered) {
      console.error("[contact] enquiry stored but notification failed:", notification.error);
    }

    return NextResponse.json(
      {
        message: "Inquiry received successfully",
        stored: true,
        delivered: notification.delivered,
        enquiryId: enquiry.id,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Contact form error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
