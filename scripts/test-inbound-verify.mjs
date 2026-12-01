/**
 * Local check of the inbound route's signature verification path.
 *
 * Uses a throwaway secret — the real signing secret is never read, printed or
 * written. What this proves: a webhook delivered with Svix-style headers
 * (`svix-id`, `svix-timestamp`, `svix-signature`) survives the exact header
 * mapping and SDK call the route performs, and a tampered body is rejected.
 *
 * This is the one part of the route that cannot be verified by reading the
 * code — the header names and the SDK's own `{id,timestamp,signature}` shape
 * have to line up with what Resend actually sends.
 */
import { Webhook } from "standardwebhooks";
import { Resend } from "resend";

// A throwaway secret in the same shape Resend uses (whsec_ + base64).
const throwaway = "whsec_" + Buffer.from("local-test-secret-32-bytes!!")
  .toString("base64");

const resend = new Resend("re_local_test_key_not_used_for_network_calls");

const payload = JSON.stringify({
  type: "email.received",
  created_at: new Date().toISOString(),
  data: {
    email_id: "local-test-email-id",
    from: "buyer@example.com",
    to: ["info@maxcustomacrylics.com"],
    cc: [],
    bcc: [],
    subject: "Local signature check",
    message_id: "<local-test@example.com>",
    attachments: [],
  },
});

// Sign exactly the way the delivery service signs.
const id = "msg_local_test";
const timestamp = Math.floor(Date.now() / 1000).toString();
const signature = new Webhook(throwaway).sign(
  id,
  new Date(Number(timestamp) * 1000),
  payload,
);

// The mapping the route performs: read Svix-style request headers, hand the
// SDK its own {id, timestamp, signature} shape.
const requestHeaders = {
  "svix-id": id,
  "svix-timestamp": timestamp,
  "svix-signature": signature,
};

const header = (names) => {
  for (const n of names) if (requestHeaders[n]) return requestHeaders[n];
  return "";
};

const event = resend.webhooks.verify({
  payload,
  headers: {
    id: header(["svix-id", "webhook-id"]),
    timestamp: header(["svix-timestamp", "webhook-timestamp"]),
    signature: header(["svix-signature", "webhook-signature"]),
  },
  webhookSecret: throwaway,
});

console.log("valid signature  → type =", event.type);
console.log("                  email_id =", event.data.email_id);
console.log("                  subject =", event.data.subject);
console.log("                  to =", JSON.stringify(event.data.to));

// A body that was altered after signing must be rejected.
let rejected = false;
try {
  resend.webhooks.verify({
    payload: payload.replace("Local signature check", "Tampered subject"),
    headers: {
      id: header(["svix-id", "webhook-id"]),
      timestamp: header(["svix-timestamp", "webhook-timestamp"]),
      signature: header(["svix-signature", "webhook-signature"]),
    },
    webhookSecret: throwaway,
  });
} catch (e) {
  rejected = true;
  console.log("tampered body    → rejected:", e.message);
}

if (event.type !== "email.received" || !rejected) {
  console.error("FAILED");
  process.exit(1);
}
console.log("PASS — Svix header mapping and signature verification both work");
