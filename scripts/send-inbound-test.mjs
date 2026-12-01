/**
 * Send a test message to info@maxcustomacrylics.com so the inbound
 * forwarding path can be exercised end to end.
 *
 * Sent with an attachment on purpose — the forward has to pull the
 * attachment down and re-attach it, and a body-only test would not prove
 * that part works.
 *
 * The API key is read from a local file, used in-process, and never printed.
 */
import fs from "fs";
import { Resend } from "resend";

const key = fs.readFileSync(".tmp-mail/.rk", "utf-8").trim();
const resend = new Resend(key);

// A tiny text attachment. Content is a marker string so the forwarded copy
// can be matched against this exact value.
const MARKER = "attachment-check-7f3a9c";
const attachmentBody = Buffer.from(
  `Max Custom Acrylics inbound forwarding test\nmarker: ${MARKER}\n`,
  "utf-8",
);

const subject = `Inbound forwarding test ${new Date().toISOString()}`;

const { data, error } = await resend.emails.send({
  from: "Max Custom Acrylics <noreply@maxcustomacrylics.com>",
  to: ["info@maxcustomacrylics.com"],
  subject,
  html: `<p>Inbound forwarding test.</p><p>marker: ${MARKER}</p>`,
  text: `Inbound forwarding test.\nmarker: ${MARKER}`,
  attachments: [
    {
      filename: "inbound-test.txt",
      content: attachmentBody.toString("base64"),
      contentType: "text/plain",
    },
  ],
});

if (error) {
  console.error("send failed:", error.message, error.name);
  process.exit(1);
}

console.log("sent id:", data.id);
console.log("to: info@maxcustomacrylics.com");
console.log("subject:", subject);
console.log("marker:", MARKER);
fs.writeFileSync(".tmp-mail/test-id.txt", data.id);
fs.writeFileSync(".tmp-mail/test-marker.txt", MARKER);
