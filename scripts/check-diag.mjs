/**
 * Read-only diagnostic check — no ?send=1, so this sends no email.
 * Prints only configuration state and aggregate counts; no enquiry content,
 * no customer names, no addresses.
 */
import fs from "fs";
const BASE = "https://www.maxcustomacrylics.com";
const env = fs.readFileSync(".env.local", "utf-8");
const password = env.match(/ADMIN_PASSWORD\s*=\s*["']?([^"'\n]+)/)[1].trim();
const login = await fetch(`${BASE}/api/admin/auth`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ password }),
});
const session = login.headers.get("set-cookie").split(";")[0];
const d = await (await fetch(`${BASE}/api/admin/diag/mail`, { headers: { Cookie: session } })).json();
console.log("testSend:", JSON.stringify(d.testSend));
console.log("testSendNote:", d.testSendNote || "(none)");
console.log("fromDomain:", JSON.stringify(d.fromDomain));
console.log("domainsError:", d.domainsError || "(none)");
console.log("domains (name+status only):", JSON.stringify((d.domains || []).map((x) => ({ name: x.name, status: x.status }))));
console.log("undeliveredSends:", JSON.stringify(d.undeliveredSends));
console.log("notifyEmails:", JSON.stringify(d.notifyEmails));
console.log("enquiryStore counts:", JSON.stringify({ total: d.enquiryStore?.total, notEmailed: d.enquiryStore?.notEmailed }));
