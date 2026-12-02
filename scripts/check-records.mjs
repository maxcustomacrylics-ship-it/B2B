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
// Per-domain DNS records: fetch via the diag's own domain detail (id from list).
const dom = d.fromDomain || {};
console.log("domain:", dom.name, "| status:", dom.status);
console.log("records:", JSON.stringify(dom.records));
console.log("hasSpf:", dom.hasSpf, "| hasDkim:", dom.hasDkim);
