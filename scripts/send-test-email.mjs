/**
 * Send a test email through the deployed /api/admin/diag/mail endpoint and
 * report Resend's own delivery outcome (last_event).
 *
 * The admin password is read from .env.local, used in-process, and never
 * printed or written to disk. Only the diagnostic response is printed.
 */
import fs from "fs";

const BASE = process.env.BASE_URL || "https://www.maxcustomacrylics.com";
const TO = process.env.TO_EMAIL || "info@maxcustomacrylics.com";

const env = fs.readFileSync(".env.local", "utf-8");
const m = env.match(/ADMIN_PASSWORD\s*=\s*["']?([^"'\n]+)/);
if (!m) {
  console.error("ADMIN_PASSWORD not found in .env.local");
  process.exit(1);
}
const password = m[1].trim();

const login = await fetch(`${BASE}/api/admin/auth`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ password }),
});
console.log("login status:", login.status);
if (!login.ok) {
  console.error("login failed");
  process.exit(1);
}
const cookie = login.headers.get("set-cookie");
if (!cookie) {
  console.error("no session cookie returned");
  process.exit(1);
}
const session = cookie.split(";")[0];

const diag = await fetch(
  `${BASE}/api/admin/diag/mail?to=${encodeURIComponent(TO)}`,
  { headers: { Cookie: session } }
);
console.log("diag status:", diag.status);
const d = await diag.json().catch(() => ({}));

console.log("\n--- Resend key ---");
console.log("resendKeySet:", d.resendKeySet, d.error || "");

console.log("\n--- Sending domain ---");
console.log(JSON.stringify(d.fromDomain, null, 2));
console.log("verifiedDomains:", JSON.stringify(d.verifiedDomains));
console.log("domainsError:", d.domainsError || "(none)");

console.log("\n--- Test send ---");
console.log(JSON.stringify(d.testSend, null, 2));

console.log("\n--- Delivery outcome of that exact email ---");
console.log(JSON.stringify(d.testSendDetail, null, 2));

console.log("\n--- Recent sends (last_event) ---");
for (const s of d.recentSends || []) {
  console.log(` ${s.lastEvent} | ${s.createdAt} | ${s.to.join(",")} | ${s.subject}`);
}
if (d.recentSendsError) console.log("recentSendsError:", d.recentSendsError);

console.log("\n--- Enquiry store ---");
console.log(JSON.stringify(d.enquiryStore, null, 2));
console.log("notifyEmails:", JSON.stringify(d.notifyEmails));
