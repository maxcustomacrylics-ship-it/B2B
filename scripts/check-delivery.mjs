/**
 * Read-only delivery check. Prints ONLY aggregate counts per (recipient
 * address, last_event) pair — no names, no subjects, no enquiry content.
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
const tally = {};
for (const s of d.recentSends || []) {
  for (const to of s.to || []) {
    const k = `${to} -> ${s.lastEvent}`;
    tally[k] = (tally[k] || 0) + 1;
  }
}
for (const [k, n] of Object.entries(tally).sort()) console.log(`${k}  x${n}`);
console.log("total sends listed:", (d.recentSends || []).length);
