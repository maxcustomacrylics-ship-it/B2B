import "server-only";
import { Resend } from "resend";
import { getSettings } from "@/lib/data-store";
import { escapeHtml } from "@/lib/sanitize-html";
import { SPEC_FIELD_LABELS } from "@/lib/spec-options";
import { createSignedUrl, ENQUIRY_BUCKET } from "@/lib/storage";
import { SITE_URL } from "@/lib/utils";
import { productPath } from "@/lib/urls";

/**
 * Enquiry notification.
 *
 * The address the mail goes to is configurable, and deliberately NOT the same
 * as the address the site displays.
 *
 * Display address  — `info@maxcustomacrylics.com`, shown in the footer, on
 *   /en/contact and in the Organization schema. It only starts accepting mail
 *   once the domain publishes an MX record (Resend inbound routing).
 * Delivery address — `maxcustomacrylics@gmail.com`, a real mailbox that
 *   receives mail today. Notification delivery must never depend on DNS
 *   being fixed, so the default points here and the displayed address is
 *   free to change independently.
 *
 * `enquiryNotifyEmails` — comma-separated list of notification recipients.
 * Falls back to `notifyEmail`, then to DEFAULT_NOTIFY_EMAIL (a real mailbox).
 */

export const DEFAULT_NOTIFY_EMAIL = "maxcustomacrylics@gmail.com";

/** Resolve the list of addresses an enquiry notification should go to. */
export async function resolveNotifyEmails(): Promise<string[]> {
  let settings: Record<string, string> = {};
  try {
    settings = await getSettings();
  } catch {
    /* fall back to the default */
  }

  const raw =
    settings.enquiryNotifyEmails ||
    settings.notifyEmail ||
    DEFAULT_NOTIFY_EMAIL;

  const list = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));

  return list.length > 0 ? [...new Set(list)] : [DEFAULT_NOTIFY_EMAIL];
}

type NotifyInput = {
  source: "contact" | "quote";
  name: string;
  email: string;
  company?: string;
  phone?: string;
  message?: string;
  productInterest?: string;
  productSlug?: string;
  specs?: Record<string, string>;
  quote?: Record<string, unknown>;
  drawingName?: string;
  drawingPath?: string;
};

type NotifyResult = {
  delivered: boolean;
  error: string;
  recipients: string[];
};

/** Build the HTML body for an enquiry notification. */
function buildHtml(input: NotifyInput, drawingUrl: string | null): string {
  const specs = input.specs || {};
  const specEntries = Object.entries(specs);

  const specSection =
    specEntries.length > 0
      ? `<h3 style="color:#0F2744;margin-top:20px">Requested Specifications</h3>
         <table style="width:100%;border-collapse:collapse;background:#f8fafc;border-radius:8px">
           ${specEntries
             .map(
               ([key, value]) =>
                 `<tr><td style="padding:8px;border-bottom:1px solid #eee;color:#666;width:150px">${escapeHtml(
                   SPEC_FIELD_LABELS[key] ?? key
                 )}</td><td style="padding:8px;border-bottom:1px solid #eee;font-weight:bold">${escapeHtml(value)}</td></tr>`
             )
             .join("")}
         </table>`
      : "";

  const quote = (input.quote || {}) as Record<string, any>;
  const quoteSection =
    input.source === "quote" && Object.keys(quote).length > 0
      ? `<h3 style="color:#0F2744;margin-top:20px">Requested Configuration</h3>
         <table style="width:100%;border-collapse:collapse;background:#f8fafc;border-radius:8px">
           ${Object.entries(quote)
             .filter(([, v]) => v !== undefined && v !== null && v !== "")
             .map(
               ([k, v]) =>
                 `<tr><td style="padding:8px;border-bottom:1px solid #eee;color:#666;width:150px">${escapeHtml(
                   k
                 )}</td><td style="padding:8px;border-bottom:1px solid #eee;font-weight:bold">${escapeHtml(
                   typeof v === "object" ? JSON.stringify(v) : String(v)
                 )}</td></tr>`
             )
             .join("")}
         </table>`
      : "";

  const drawingSection = input.drawingPath
    ? drawingUrl
      ? `<p><b>Drawing:</b> <a href="${escapeHtml(drawingUrl)}">Download ${escapeHtml(
          input.drawingName || "file"
        )}</a> <span style="color:#999">(link valid for 7 days)</span></p>`
      : `<p><b>Drawing:</b> ${escapeHtml(input.drawingName || "file")} (stored in the enquiry inbox)</p>`
    : input.drawingName
      ? `<p><b>Drawing:</b> ${escapeHtml(input.drawingName)} (stored in the enquiry inbox)</p>`
      : "";

  const productLine = input.productSlug
    ? `<tr><td style="padding:8px;border-bottom:1px solid #eee;color:#666">Product Page</td><td style="padding:8px;border-bottom:1px solid #eee"><a href="${SITE_URL}${productPath(input.productSlug)}">${escapeHtml(input.productSlug)}</a></td></tr>`
    : "";

  return `
    <div style="font-family:Arial,sans-serif;max-width:600px;padding:20px">
      <h2 style="color:#0F2744">New ${input.source === "quote" ? "Quote Request" : "Project Inquiry"}</h2>
      <table style="width:100%;border-collapse:collapse">
        <tr><td style="padding:8px;border-bottom:1px solid #eee;color:#666;width:120px">Name</td><td style="padding:8px;border-bottom:1px solid #eee;font-weight:bold">${escapeHtml(input.name)}</td></tr>
        <tr><td style="padding:8px;border-bottom:1px solid #eee;color:#666">Email</td><td style="padding:8px;border-bottom:1px solid #eee"><a href="mailto:${escapeHtml(input.email)}">${escapeHtml(input.email)}</a></td></tr>
        <tr><td style="padding:8px;border-bottom:1px solid #eee;color:#666">Company</td><td style="padding:8px;border-bottom:1px solid #eee">${escapeHtml(input.company || "N/A")}</td></tr>
        <tr><td style="padding:8px;border-bottom:1px solid #eee;color:#666">Phone</td><td style="padding:8px;border-bottom:1px solid #eee">${escapeHtml(input.phone || "N/A")}</td></tr>
        <tr><td style="padding:8px;border-bottom:1px solid #eee;color:#666">Interest</td><td style="padding:8px;border-bottom:1px solid #eee">${escapeHtml(input.productInterest || "N/A")}</td></tr>
        ${drawingSection}
        ${productLine}
      </table>
      ${specSection}
      ${quoteSection}
      <h3 style="color:#0F2744;margin-top:20px">Project Description</h3>
      <p style="background:#f8fafc;padding:12px;border-radius:8px;line-height:1.6">${escapeHtml(
        input.message || "N/A"
      ).replace(/\n/g, "<br>")}</p>
      <p style="color:#999;font-size:12px;margin-top:20px">Sent from maxcustomacrylics.com ${
        input.source === "quote" ? "quote form" : "contact form"
      }. A copy is stored in the site's enquiry inbox.</p>
    </div>
  `;
}

/**
 * Send the enquiry notification. Every configured recipient gets their own
 * message so that one undeliverable address does not suppress the others.
 */
export async function notifyEnquiry(input: NotifyInput): Promise<NotifyResult> {
  const recipients = await resolveNotifyEmails();

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      delivered: false,
      error: "RESEND_API_KEY is not set",
      recipients,
    };
  }

  const from =
    process.env.RESEND_FROM || "Max Custom Acrylics <noreply@maxcustomacrylics.com>";

  const drawingUrl = input.drawingPath
    ? await createSignedUrl(ENQUIRY_BUCKET, input.drawingPath)
    : null;

  const html = buildHtml(input, drawingUrl);
  const subject =
    input.source === "quote"
      ? `New Quote Request from ${input.name}`
      : `${input.drawingName ? "📐 " : ""}New Inquiry from ${input.name} — ${input.company || "no company"}`;

  const resend = new Resend(apiKey);
  const errors: string[] = [];
  let delivered = false;

  for (const to of recipients) {
    try {
      const result = await resend.emails.send({
        from,
        to,
        replyTo: input.email,
        subject,
        html,
      });
      if (result.error) {
        errors.push(`${to}: ${result.error.message || JSON.stringify(result.error)}`);
      } else {
        delivered = true;
      }
    } catch (e) {
      errors.push(`${to}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  return {
    delivered,
    error: errors.join(" | "),
    recipients,
  };
}
