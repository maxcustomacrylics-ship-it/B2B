/** Poll Resend's last_event for a specific email id via the deployed diag endpoint. */
import fs from "fs";
const BASE = "https://www.maxcustomacrylics.com";
const env = fs.readFileSync(".env.local", "utf-8");
const password = env.match(/ADMIN_PASSWORD\s*=\s*["']?([^"'\n]+)/)[1].trim();
const login = await fetch(`${BASE}/api/admin/auth`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ password }),
});
const session = login.headers.get("set-cookie").split(";")[0];
const target = process.argv[2];
for (let i = 1; i <= 12; i++) {
  const d = await (await fetch(`${BASE}/api/admin/diag/mail?to=none@none.invalid`, { headers: { Cookie: session } })).json();
  const hit = (d.recentSends || []).find((s) => s.id === target);
  const detail = d.testSendDetail;
  if (hit) { console.log(`poll ${i}: ${hit.to.join(",")} -> ${hit.lastEvent}`); if (hit.lastEvent !== "sent") break; }
  else console.log(`poll ${i}: email id not in list yet`);
  await new Promise((r) => setTimeout(r, 15000));
}
console.log("done");
