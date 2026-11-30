/**
 * Local verification of the admin enquiries API.
 *
 * The admin password is read from .env.local, used in-process, and never
 * printed or written to disk. Only the resulting HTTP status and the
 * enquiry rows (which contain the synthetic test data we created) are
 * printed.
 */
import fs from "fs";

const BASE = process.env.BASE_URL || "http://localhost:3101";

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

const cookie = login.headers.get("set-cookie");
if (!cookie) {
  console.error("no session cookie returned");
  process.exit(1);
}
const session = cookie.split(";")[0];

const list = await fetch(`${BASE}/api/admin/enquiries`, {
  headers: { Cookie: session },
});
console.log("list status:", list.status);

const rows = await list.json();
console.log("enquiry count:", Array.isArray(rows) ? rows.length : "not-an-array");

for (const r of Array.isArray(rows) ? rows : []) {
  console.log(
    " -",
    [
      `source=${r.source}`,
      `name=${r.name}`,
      `email=${r.email}`,
      `delivered=${r.emailDelivered}`,
      `storedIn=${r.storedIn}`,
      `status=${r.status}`,
      `err=${r.emailError || "-"}`,
    ].join(" | ")
  );
}

// Exercise the status update path on the first row that has a database id.
const withId = (Array.isArray(rows) ? rows : []).find((r) => r.id !== null);
if (withId) {
  const upd = await fetch(`${BASE}/api/admin/enquiries`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: session },
    body: JSON.stringify({ id: withId.id, status: "read" }),
  });
  console.log("status update:", upd.status, await upd.text());
} else {
  console.log("status update: skipped (no row with a database id)");
}
