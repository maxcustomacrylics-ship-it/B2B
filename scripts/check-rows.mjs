/** Prints only non-identifying fields of stored enquiries (no name/email/message). */
import fs from "fs";
const BASE = "https://www.maxcustomacrylics.com";
const env = fs.readFileSync(".env.local", "utf-8");
const password = env.match(/ADMIN_PASSWORD\s*=\s*["']?([^"'\n]+)/)[1].trim();
const login = await fetch(`${BASE}/api/admin/auth`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ password }),
});
const session = login.headers.get("set-cookie").split(";")[0];
const rows = await (await fetch(`${BASE}/api/admin/enquiries`, { headers: { Cookie: session } })).json();
console.log("total rows:", rows.length);
for (const r of rows) {
  console.log({
    id: r.id, source: r.source, status: r.status,
    storedIn: r.storedIn, emailDelivered: r.emailDelivered,
    emailError: r.emailError, createdAt: r.createdAt,
    hasDrawing: !!r.drawingName,
  });
}
