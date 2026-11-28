/**
 * Add the mandatory locale prefix to internal links.
 *
 * The site is served under localePrefix: "always", so a link to "/products"
 * costs a 307 redirect from the middleware, and it disagrees with the
 * canonical URL the page publishes. Every internal href needs "/en".
 *
 * Only touches href="/..." literals — external URLs, mailto:, tel:, "#" and
 * already-prefixed links are left alone.
 *
 * Run with:  node scripts/add-locale-prefix.mjs [--check]
 */

import fs from "fs";
import path from "path";

const CHECK = process.argv.includes("--check");
const ROOT = path.join(process.cwd(), "src");
const LOCALE = "/en";

// Paths that must not be prefixed.
const SKIP_PREFIXES = [
  "/_next",
  "/_vercel",
  "/api",
  "/images",
  "/uploads",
  "/favicon",
];

const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules") continue;
      walk(full);
    } else if (/\.(tsx|ts)$/.test(entry.name)) {
      files.push(full);
    }
  }
}
walk(ROOT);

let changedFiles = 0;
let changedLinks = 0;

for (const file of files) {
  const src = fs.readFileSync(file, "utf-8");
  let out = src;
  let count = 0;

  // href="/path"  and  href={'/path'}  and  href={"/path"}
  out = out.replace(
    /href=(["'])\/([^"'`]*)\1/g,
    (match, quote, rest) => {
      if (!rest) return match; // "/" alone
      if (rest.startsWith(LOCALE + "/") || rest === LOCALE) return match;
      if (SKIP_PREFIXES.some((p) => rest.startsWith(p))) return match;
      // Skip template-literal hrefs handled elsewhere and anything with
      // interpolation in the middle.
      if (rest.includes("${")) return match;
      count++;
      return `href=${quote}${LOCALE}/${rest}${quote}`;
    }
  );

  // Template literals: href={`/path`}
  out = out.replace(/href=\{`\/([^`${}]*)`\}/g, (match, rest) => {
    if (!rest) return match;
    if (rest.startsWith(LOCALE + "/") || rest === LOCALE) return match;
    if (SKIP_PREFIXES.some((p) => rest.startsWith(p))) return match;
    count++;
    return "href={`" + LOCALE + "/" + rest + "`}";
  });

  if (count > 0) {
    changedFiles++;
    changedLinks += count;
    const rel = path.relative(process.cwd(), file);
    if (CHECK) {
      console.log(`  ${rel}: ${count}`);
    } else {
      fs.writeFileSync(file, out, "utf-8");
      console.log(`✓ ${rel} (${count})`);
    }
  }
}

console.log(
  `\n${CHECK ? "Would change" : "Changed"} ${changedLinks} link(s) in ${changedFiles} file(s).`
);
