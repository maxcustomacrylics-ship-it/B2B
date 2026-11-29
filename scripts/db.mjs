// Minimal Supabase (PostgREST) helper + query runner.
// Usage: node scripts/db.mjs "<table>" "<select>" [filters...]
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);

const URL_BASE = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function query(table, select = "*", extra = "") {
  const url = `${URL_BASE}/rest/v1/${table}?select=${encodeURIComponent(select)}${extra}`;
  const res = await fetch(url, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.json();
}

export async function rpc(fn, body = {}) {
  const res = await fetch(`${URL_BASE}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.json();
}

if (process.argv[1].endsWith("db.mjs")) {
  const [table, select = "*", ...rest] = process.argv.slice(2);
  let extra = "";
  if (rest.length) extra = "&" + rest.join("&");
  const rows = await query(table, select, extra);
  console.log(JSON.stringify(rows, null, 2));
}
