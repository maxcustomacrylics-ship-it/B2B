/**
 * Set the site's displayed contact address.
 *
 * Writes through the deployed admin API (PUT /api/admin/settings) rather than
 * straight to Supabase: the local .env.local holds a placeholder
 * service-role key, and RLS was tightened to "Public read FOR SELECT", so the
 * anon key can no longer write. The deployed endpoint uses the real
 * service-role key on the server.
 *
 * The admin password is read from .env.local, used in-process, and never
 * printed or written to disk.
 */
import fs from "fs";

const BASE = "https://www.maxcustomacrylics.com";
const NEW_EMAIL = process.argv[2] || "info@maxcustomacrylics.com";

const env = fs.readFileSync(".env.local", "utf-8");
const password = env.match(/ADMIN_PASSWORD\s*=\s*["']?([^"'\n]+)/)[1].trim();

const login = await fetch(`${BASE}/api/admin/auth`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ password }),
});
if (!login.ok) {
  console.error("login failed:", login.status, await login.text());
  process.exit(1);
}
const cookie = login.headers.get("set-cookie")?.split(";")[0] || "";
if (!cookie) {
  console.error("no session cookie returned");
  process.exit(1);
}

// Read the current settings, change only `email`, write the whole set back.
const current = await fetch(`${BASE}/api/admin/settings`, {
  headers: { Cookie: cookie },
});
if (!current.ok) {
  console.error("read failed:", current.status, await current.text());
  process.exit(1);
}
const settings = await current.json();

const before = settings.email;
settings.email = NEW_EMAIL;
settings.enquiryNotifyEmails = settings.enquiryNotifyEmails || NEW_EMAIL;

const put = await fetch(`${BASE}/api/admin/settings`, {
  method: "PUT",
  headers: { "Content-Type": "application/json", Cookie: cookie },
  body: JSON.stringify(settings),
});
if (!put.ok) {
  console.error("write failed:", put.status, await put.text());
  process.exit(1);
}
console.log("saved:", await put.text());

// Read back through the same endpoint to confirm what is now stored.
const verify = await fetch(`${BASE}/api/admin/settings`, {
  headers: { Cookie: cookie },
});
const after = await verify.json();
console.log("email:", before, "->", after.email);
console.log("enquiryNotifyEmails:", after.enquiryNotifyEmails);
