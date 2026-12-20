#!/usr/bin/env node
/**
 * Write the 3 low-hanging-fruit product SEO changes through the live admin API.
 * The API on Vercel holds the real SUPABASE_SERVICE_ROLE_KEY, so this is the
 * reliable write path (local .env.local only has a placeholder).
 *
 * Usage: node scripts/optimize-lhf-via-api.mjs
 */
import fs from "fs";
import path from "path";

const envPath = path.join(process.cwd(), ".env.local");
const env = {};
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}
const BASE = process.env.BASE_URL || "https://www.maxcustomacrylics.com";
const PASSWORD = env.ADMIN_PASSWORD;
if (!PASSWORD) throw new Error("ADMIN_PASSWORD missing");

const OPT = {
  "acrylic-light-box": {
    seo_title: "Custom Acrylic Light Box & Light Panels",
    secondary_keywords: [
      "acrylic light panel",
      "custom acrylic light panels",
      "clear acrylic LED light box",
      "acrylic backlit display box",
    ],
  },
  "custom-acrylic-sign": {
    secondary_keywords: [
      "die cut acrylic sign",
      "custom die-cut acrylic signs",
      "bespoke acrylic signage",
      "personalized acrylic name sign",
    ],
  },
  "custom-shaped-acrylic-trophy": {
    secondary_keywords: [
      "custom shaped acrylic awards",
      "bespoke shaped acrylic award",
      "die cut acrylic trophy",
      "personalized acrylic recognition award",
    ],
  },
};

// 1. login -> cookie
const login = await fetch(`${BASE}/api/admin/auth`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ password: PASSWORD }),
});
if (!login.ok) throw new Error(`login failed: ${login.status} ${(await login.text()).slice(0,200)}`);
const cookie = login.headers.get("set-cookie")?.split(";")[0] || "";
console.log("login ok, cookie:", cookie ? cookie.split("=")[0] : "(none)");

// 2. PUT each product
for (const [slug, patch] of Object.entries(OPT)) {
  const res = await fetch(`${BASE}/api/admin/products/${slug}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(patch),
  });
  const text = (await res.text()).slice(0, 200);
  console.log(res.ok ? `OK   ${slug}` : `FAIL ${slug} ${res.status} ${text}`);
}

// 3. verify via public GET
for (const slug of Object.keys(OPT)) {
  const v = await fetch(`${BASE}/api/admin/products/${slug}`, { headers: { Cookie: cookie } });
  if (v.ok) {
    const p = await v.json();
    console.log(`verify ${slug}: title=${p.seo_title} | sec[0]=${p.secondary_keywords?.[0]}`);
  }
}
