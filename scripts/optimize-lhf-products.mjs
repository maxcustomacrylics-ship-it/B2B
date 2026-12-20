#!/usr/bin/env node
/**
 * Optimize 3 product pages for low-hanging-fruit GSC queries.
 * The goal is to write the exact target phrase into:
 *   - seo_title          -> the <title> tag (strongest on-page ranking signal)
 *   - secondary_keywords -> rendered into visible body copy via buildFieldIntro()
 *
 * Queries targeted (GSC, past 3 months):
 *   acrylic light panels custom     (14 impr, pos 16.1) -> acrylic-light-box
 *   custom die cut acrylic signs    (10 impr, pos 12.7) -> custom-acrylic-sign
 *   custom shaped acrylic awards    (14 impr, pos 13.6) -> custom-shaped-acrylic-trophy
 *
 * Modes: check (dry run) | apply (PATCH)
 */
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    }),
);
const BASE = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!BASE || !KEY) throw new Error("Missing SUPABASE_URL or API key");
const HEADERS = {
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
  "Content-Type": "application/json",
  Prefer: "return=minimal",
};

// Only the fields we change. Target phrase is placed in the first 3 secondary
// keywords because buildFieldIntro() renders secs.slice(0,3) as visible prose.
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

const slugs = Object.keys(OPT);
const mode = process.argv[2] || "check";

async function main() {
  console.log(`mode=${mode} | products=${slugs.length}`);
  if (mode === "check") {
    for (const slug of slugs) {
      console.log(`\n${slug}`);
      for (const [k, v] of Object.entries(OPT[slug])) {
        console.log(`  ${k}: ${JSON.stringify(v)}`);
      }
    }
    return;
  }
  if (mode === "apply") {
    let ok = 0, fail = 0;
    for (const slug of slugs) {
      const url = `${BASE}/rest/v1/products?slug=eq.${encodeURIComponent(slug)}`;
      const res = await fetch(url, { method: "PATCH", headers: HEADERS, body: JSON.stringify(OPT[slug]) });
      if (res.ok) { ok++; console.log(`  OK ${slug}`); }
      else { fail++; console.log(`  FAIL ${slug} ${res.status} ${(await res.text()).slice(0, 160)}`); }
    }
    console.log(`\napplied: ${ok} ok, ${fail} failed`);
    return;
  }
  console.error("unknown mode; use check|apply");
  process.exit(1);
}

main().catch((e) => { console.error("FATAL", e.message); process.exit(1); });
