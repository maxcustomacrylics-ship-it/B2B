import { NextResponse } from "next/server";
import { z } from "zod";
import path from "path";
import { checkRateLimit, isHoneypotTripped } from "@/lib/rate-limit";
import { saveEnquiry, updateEnquiryDelivery } from "@/lib/enquiry-store";
import { notifyEnquiry } from "@/lib/enquiry-notify";
import { parseDirectAttachments, type DirectAttachments } from "@/lib/direct-attachments";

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

const quoteSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  email: z.string().email("Invalid email address").max(200),
  company: z.string().min(1, "Company is required").max(200),
  phone: z.string().max(60).optional(),
  materialType: z.string().min(1).max(100),
  width: z.number().min(1).max(100000),
  height: z.number().min(1).max(100000),
  thickness: z.number().min(1).max(1000),
  quantity: z.number().min(1).max(10000000),
  complexity: z.string().min(1).max(100),
  processes: z.array(z.string()).max(20).optional().default([]),
  leadTime: z.string().min(1).max(100),
  message: z.string().max(5000).optional(),
  estimate: z.object({
    area: z.number().optional(),
    total: z.number().optional(),
    totalCNY: z.number().optional(),
    pricePerUnit: z.number().optional(),
    pricePerUnitCNY: z.number().optional(),
    materialCost: z.number().optional(),
    cuttingCost: z.number().optional(),
    edgeCost: z.number().optional(),
    surfaceCost: z.number().optional(),
    assemblyCost: z.number().optional(),
    setupCost: z.number().optional(),
    usdRate: z.number().optional(),
    requiresReview: z.boolean().optional(),
    leadTime: z.string().optional(),
  }).passthrough().optional(),
});

export async function POST(request: Request) {
  try {
    // Rate limit per client IP — each accepted request sends an email.
    const limit = checkRateLimit(request, "quote", 5, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
      );
    }

    // The form posts multipart so it can carry a drawing alongside the
    // specification fields.
    const contentType = request.headers.get("content-type") || "";
    let raw: Record<string, unknown> = {};
    let drawing: File | null = null;
    let formData: FormData | null = null;

    if (contentType.includes("multipart/form-data")) {
      formData = await request.formData();

      // Honeypot — a hidden field real users never fill.
      if (isHoneypotTripped(formData)) {
        return NextResponse.json({ message: "Quote request received." }, { status: 200 });
      }

      const paramsRaw = formData.get("params")?.toString() || "{}";
      try {
        raw = JSON.parse(paramsRaw);
      } catch {
        raw = {};
      }
      const file = formData.get("drawing");
      if (file && typeof file !== "string" && file.size > 0) {
        drawing = file as File;
      }
    } else {
      raw = await request.json();
    }

    const validated = quoteSchema.parse(raw);
    const direct: DirectAttachments = formData
      ? await parseDirectAttachments(formData, validated.message || "")
      : { drawingPath: "", drawingName: "", message: validated.message || "" };

    console.log("=== Quote Request Received ===");
    console.log("Quantity:", validated.quantity);
    console.log("Complexity:", validated.complexity);
    console.log("Lead Time:", validated.leadTime);
    if (validated.estimate) {
      console.log("Estimated Total:", validated.estimate.total);
      console.log("Estimated Unit Price:", validated.estimate.pricePerUnit);
    }
    console.log("=============================");

    // Read an attached drawing into memory. It is stored by saveEnquiry() in
    // Supabase Storage — writing it to public/uploads worked only locally,
    // because Vercel's filesystem is read-only in production.
    let drawingBuffer: Buffer | null = null;
    if (drawing) {
      if (drawing.size > MAX_ATTACHMENT_SIZE) {
        return NextResponse.json({ error: "File too large. Max 10MB." }, { status: 400 });
      }
      const ext = path.extname(drawing.name || "").toLowerCase();
      const mime = (drawing.type || "").toLowerCase();
      if (!ALLOWED_ATTACHMENT_EXTENSIONS.includes(ext) || BLOCKED_ATTACHMENT_TYPES.includes(mime)) {
        return NextResponse.json(
          { error: `Unsupported file type. Allowed: ${ALLOWED_ATTACHMENT_EXTENSIONS.join(", ")}` },
          { status: 400 }
        );
      }
      try {
        drawingBuffer = Buffer.from(await drawing.arrayBuffer());
      } catch (e) { console.error("File read failed:", e); }
    }

    // ── Persist first, then notify ──────────────────────────────────────
    // The quote is written to the durable store BEFORE the mail attempt, so
    // it survives a failed notification.
    const enquiry = await saveEnquiry({
      source: "quote",
      name: validated.name,
      email: validated.email,
      company: validated.company,
      phone: validated.phone || "",
      message: direct.message,
      quote: {
        materialType: validated.materialType,
        width: validated.width,
        height: validated.height,
        thickness: validated.thickness,
        quantity: validated.quantity,
        complexity: validated.complexity,
        processes: validated.processes,
        leadTime: validated.leadTime,
        estimate: validated.estimate ?? null,
      },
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

    const notification = await notifyEnquiry({
      source: "quote",
      name: validated.name,
      email: validated.email,
      company: validated.company,
      phone: validated.phone || "",
      message: direct.message,
      quote: {
        materialType: validated.materialType,
        width: validated.width,
        height: validated.height,
        thickness: validated.thickness,
        quantity: validated.quantity,
        complexity: validated.complexity,
        processes: validated.processes,
        leadTime: validated.leadTime,
        estimate: validated.estimate ?? null,
      },
      drawingName: enquiry.drawingName,
      drawingPath: enquiry.drawingPath,
    });

    await updateEnquiryDelivery(
      enquiry,
      notification.delivered,
      notification.error,
    );

    if (!notification.delivered) {
      console.error("[quote] quote stored but notification failed:", notification.error);
    }

    return NextResponse.json(
      {
        message: "Quote request received.",
        stored: true,
        delivered: notification.delivered,
        enquiryId: enquiry.id,
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.issues },
        { status: 400 }
      );
    }
    console.error("Quote API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
