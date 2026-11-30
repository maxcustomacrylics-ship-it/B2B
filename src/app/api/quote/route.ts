import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { checkRateLimit, isHoneypotTripped } from "@/lib/rate-limit";
import { escapeHtml } from "@/lib/sanitize-html";

export const dynamic = "force-dynamic";

const EMAIL_TO = "info@maxcustomacrylics.com";

const ALLOWED_ATTACHMENT_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/dxf",
  "application/x-step",
  "application/acad",
  "application/octet-stream",
  "text/plain",
  "application/postscript",
  "application/iges",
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
  edgeFinish: z.string().min(1).max(100),
  surfaceFinish: z.string().min(1).max(100),
  leadTime: z.string().min(1).max(100),
  message: z.string().max(5000).optional(),
  estimate: z.object({
    area: z.number(),
    total: z.number(),
    pricePerUnit: z.number(),
    materialCost: z.number(),
    cuttingCost: z.number(),
    edgeCost: z.number(),
    surfaceCost: z.number(),
    leadTime: z.string(),
  }).optional(),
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

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();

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

    console.log("=== Quote Request Received ===");
    console.log("Quantity:", validated.quantity);
    console.log("Complexity:", validated.complexity);
    console.log("Lead Time:", validated.leadTime);
    if (validated.estimate) {
      console.log("Estimated Total:", validated.estimate.total);
      console.log("Estimated Unit Price:", validated.estimate.pricePerUnit);
    }
    console.log("=============================");

    // Save an attached drawing the same way the contact form does.
    let drawingUrl: string | null = null;
    if (drawing) {
      if (drawing.size > MAX_ATTACHMENT_SIZE) {
        return NextResponse.json({ error: "File too large. Max 10MB." }, { status: 400 });
      }
      const ext = path.extname(drawing.name || "").toLowerCase();
      if (!ALLOWED_ATTACHMENT_EXTENSIONS.includes(ext) || !ALLOWED_ATTACHMENT_TYPES.includes(drawing.type)) {
        return NextResponse.json(
          { error: `Unsupported file type. Allowed: ${ALLOWED_ATTACHMENT_EXTENSIONS.join(", ")}` },
          { status: 400 }
        );
      }
      try {
        const buffer = Buffer.from(await drawing.arrayBuffer());
        const safeName = drawing.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        const fileName = `${Date.now()}-${safeName}`;
        const uploadsDir = path.join(process.cwd(), "public", "uploads", "drawings");
        await mkdir(uploadsDir, { recursive: true });
        await writeFile(path.join(uploadsDir, fileName), buffer);
        drawingUrl = `/uploads/drawings/${fileName}`;
      } catch (e) { console.error("File save failed:", e); }
    }

    const resendApiKey = process.env.RESEND_API_KEY;
    if (!resendApiKey) {
      // Previously this fell through and answered "Quote request received."
      // without sending anything - the quote was accepted and lost.
      console.error("[quote] RESEND_API_KEY is not set - quote request not delivered");
      return NextResponse.json(
        {
          error:
            "Your quote request could not be sent. Please email us directly at " +
            EMAIL_TO + ".",
          delivered: false,
          reason: "RESEND_API_KEY is not set",
        },
        { status: 502 }
      );
    }

    let deliveryError: string | null = null;
    try {
      const resend = new Resend(resendApiKey);
      const result = await resend.emails.send({
          from: "Max Custom Acrylics <noreply@maxcustomacrylics.com>",
          to: "info@maxcustomacrylics.com",
          replyTo: validated.email,
          subject: `New Quote Request from ${validated.name}`,
          // All user-supplied values are HTML-escaped.
          html: `
            <h2>New Quote Request</h2>
            <p><strong>Name:</strong> ${escapeHtml(validated.name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(validated.email)}</p>
            <p><strong>Company:</strong> ${escapeHtml(validated.company)}</p>
            <p><strong>Phone:</strong> ${escapeHtml(validated.phone || "N/A")}</p>
            <p><strong>Material:</strong> ${escapeHtml(validated.materialType)}</p>
            <p><strong>Dimensions:</strong> ${validated.width} x ${validated.height} x ${validated.thickness} mm</p>
            <p><strong>Quantity:</strong> ${validated.quantity}</p>
            <p><strong>Complexity:</strong> ${escapeHtml(validated.complexity)}</p>
            <p><strong>Edge Finish:</strong> ${escapeHtml(validated.edgeFinish)}</p>
            <p><strong>Surface Finish:</strong> ${escapeHtml(validated.surfaceFinish)}</p>
            <p><strong>Lead Time:</strong> ${escapeHtml(validated.leadTime)}</p>
            <p><strong>Message:</strong><br/>${escapeHtml(validated.message || "N/A").replace(/\n/g, "<br/>")}</p>
            ${validated.estimate ? `<p><strong>Estimated Total:</strong> $${validated.estimate.total}</p>` : ""}
            ${drawingUrl ? `<p><strong>Drawing:</strong> <a href="https://www.maxcustomacrylics.com${drawingUrl}">Download file</a></p>` : ""}
          `,
      });
      // Resend reports failures in the response body rather than by throwing.
      if (result.error) {
        deliveryError = result.error.message || JSON.stringify(result.error);
        console.error("[quote] Resend rejected the quote request:", deliveryError);
      }
    } catch (emailError) {
      deliveryError = emailError instanceof Error ? emailError.message : String(emailError);
      console.error("Resend email failed:", emailError);
    }

    if (deliveryError) {
      return NextResponse.json(
        {
          error:
            "Your quote request could not be sent. Please email us directly at " +
            EMAIL_TO + ".",
          delivered: false,
          reason: deliveryError,
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { message: "Quote request received.", delivered: true },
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
