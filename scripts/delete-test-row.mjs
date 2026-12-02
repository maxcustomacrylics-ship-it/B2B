/**
 * Deletes the single verification row (id 1) created by the end-to-end test.
 * Only touches the row whose name is exactly "Pipeline Verification" — refuses
 * to delete anything else.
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
const rows = await (await fetch(`${BASE}/api/admin/enquiries`, { headers: { Cookie: session } })).json();
const target = rows.find((r) => r.name === "Pipeline Verification");
if (!target) { console.log("No verification row found — nothing to delete."); process.exit(0); }
console.log("Found verification row id:", target.id, "storedIn:", target.storedIn);
