import { NextResponse } from "next/server";
import { Resend } from "resend";

export const dynamic = "force-dynamic";

/**
 * Inbound mail forwarder for info@maxcustomacrylics.com.
 *
 * The domain publishes an MX record pointing at Resend's inbound (Forge)
 * servers, so mail to info@ is accepted and stored by Resend. Resend has no
 * dashboard switch for "forward every incoming message to another mailbox" —
 * per-message forwarding and the agent's `forward_thread` action both require
 * a human in the loop. This route is that switch.
 *
 * Flow: Resend webhook (email.received) → verify the signature → fetch the
 * stored message and its attachments → send a readable copy to the mailbox
 * that actually gets read, with the original sender as reply-to.
 *
 * The destination is the constant below and can never be influenced by the
 * request, so this endpoint is not an open relay. Unauthenticated callers are
 * rejected by the signature check.
 */

/** Where forwarded enquiries are delivered. */
const FORWARD_TO = "maxcustomacrylics@gmail.com";

/**
 * Resend's per-send attachment cap is 25MB. The payload is base64-encoded
 * (a 4/3 inflation) on the way out, so the raw budget has to be lower than
 * the wire limit.
 */
const MAX_ATTACHMENT_BYTES = 15 * 1024 * 1024;

/**
 * Email ids already forwarded in this process, so a webhook retry cannot
 * deliver the same enquiry twice. Kept in memory on purpose: the store is
 * per-instance and is therefore a best-effort guard, not a guarantee. The
 * durable dedupe key would be a unique index on the enquiry row.
 */
const forwardedIds = new Set<string>();
const FORWARDED_ID_MEMORY = 500;

function rememberForwarded(id: string): boolean {
  if (forwardedIds.has(id)) return false;
  forwardedIds.add(id);
  if (forwardedIds.size > FORWARDED_ID_MEMORY) {
    const oldest = forwardedIds.values().next().value;
    if (oldest) forwardedIds.delete(oldest);
  }
  return true;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function GET() {
  // Names only — never values. This answers "is the variable set, and under
  // what name?" without leaking a secret into a public response.
  const resendVars = Object.keys(process.env)
    .filter((k) => k.startsWith("RESEND"))
    .sort();

  const missing: string[] = [];
  if (!process.env.RESEND_API_KEY) missing.push("RESEND_API_KEY");
  if (!process.env.RESEND_WEBHOOK_SECRET) missing.push("RESEND_WEBHOOK_SECRET");

  return NextResponse.json({
    ok: true,
    configured: missing.length === 0,
    missing,
    resendVars,
  });
}

export async function POST(request: Request) {
  const apiKey = process.env.RESEND_API_KEY;
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
  if (!apiKey) {
    return NextResponse.json({ error: "RESEND_API_KEY is not set" }, { status: 500 });
  }
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "RESEND_WEBHOOK_SECRET is not set" },
      { status: 500 },
    );
  }

  const resend = new Resend(apiKey);
  const payload = await request.text();

  // Verify the signature. Without this the endpoint would accept forged
  // events and let anyone make the site send mail.
  //
  // Resend signs with Svix-style headers (`svix-id`, `svix-timestamp`,
  // `svix-signature`) but the SDK maps its own `{id, timestamp, signature}`
  // shape onto the Standard Webhooks names internally, so the values are
  // read from both spellings here and handed over as the SDK expects them.
  const header = (...names: string[]) => {
    for (const name of names) {
      const value = request.headers.get(name);
      if (value) return value;
    }
    return "";
  };

  let event;
  try {
    event = resend.webhooks.verify({
      payload,
      headers: {
        id: header("svix-id", "webhook-id"),
        timestamp: header("svix-timestamp", "webhook-timestamp"),
        signature: header("svix-signature", "webhook-signature"),
      },
      webhookSecret,
    });
  } catch {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  if (event.type !== "email.received") {
    return NextResponse.json({ ok: true, skipped: event.type });
  }

  const { email_id: emailId } = event.data;
  if (!emailId) {
    return NextResponse.json({ error: "missing email_id" }, { status: 400 });
  }

  if (!rememberForwarded(emailId)) {
    return NextResponse.json({ ok: true, skipped: "already forwarded" });
  }

  const { data: email, error: getError } =
    await resend.emails.receiving.get(emailId);
  if (getError || !email) {
    // Let the id go again: nothing was delivered, so a retry should be able
    // to pick it up.
    forwardedIds.delete(emailId);
    return NextResponse.json(
      { error: `could not read the received message: ${getError?.message ?? "unknown"}` },
      { status: 502 },
    );
  }

  // Pull the attachments down and re-attach them, so a customer sending a
  // drawing or a spec sheet does not lose it in transit.
  const attachments: {
    filename: string;
    content: string;
    contentType?: string;
  }[] = [];
  let bytes = 0;
  for (const meta of email.attachments ?? []) {
    if (bytes >= MAX_ATTACHMENT_BYTES) break;
    const { data: detail } = await resend.emails.receiving.attachments.get({
      emailId,
      id: meta.id,
    });
    if (!detail?.download_url) continue;
    try {
      const res = await fetch(detail.download_url);
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (bytes + buf.length > MAX_ATTACHMENT_BYTES) continue;
      bytes += buf.length;
      attachments.push({
        filename: meta.filename || `attachment-${meta.id}`,
        content: buf.toString("base64"),
        contentType: meta.content_type,
      });
    } catch {
      // A single unreadable attachment must not lose the whole message.
    }
  }

  const originalFrom = email.from || "";
  const originalSubject = email.subject || "(no subject)";
  const banner = [
    '<div style="font-family:system-ui,sans-serif;font-size:13px;color:#555;background:#f6f6f4;padding:12px 14px;border-left:3px solid #0F2744;margin-bottom:16px">',
    "<strong>Forwarded message</strong><br>",
    `From: ${escapeHtml(originalFrom)}<br>`,
    `Date: ${escapeHtml(email.created_at ?? "")}<br>`,
    `To: ${escapeHtml((email.to ?? []).join(", "))}<br>`,
    `Subject: ${escapeHtml(originalSubject)}`,
    "</div>",
  ].join("");

  const html = email.html
    ? banner + email.html
    : banner +
      `<pre style="white-space:pre-wrap;font-family:inherit">${escapeHtml(email.text ?? "")}</pre>`;
  const text = email.text ?? stripHtml(email.html ?? "");

  const from =
    process.env.RESEND_FROM ||
    "Max Custom Acrylics <noreply@maxcustomacrylics.com>";

  const { data: sent, error: sendError } = await resend.emails.send({
    from,
    to: [FORWARD_TO],
    // Replying to the forwarded message goes back to the customer, not to us.
    replyTo: originalFrom || undefined,
    subject: originalSubject.startsWith("Fwd:")
      ? originalSubject
      : `Fwd: ${originalSubject}`,
    html,
    text,
    attachments: attachments.length ? attachments : undefined,
  });

  if (sendError) {
    // Nothing was delivered — allow a retry.
    forwardedIds.delete(emailId);
    return NextResponse.json(
      { error: `forward failed: ${sendError.message}` },
      { status: 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    forwarded: sent?.id ?? null,
    attachments: attachments.length,
  });
}
