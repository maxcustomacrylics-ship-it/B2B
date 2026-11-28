/**
 * One-off cleanup for duplicated brand suffixes in page titles.
 *
 * The locale layout applies the template "%s | Max Custom Acrylics". Pages
 * that also spelled the brand out in their own `title` produced
 * "Knowledge Center | Max Custom Acrylics | Max Custom Acrylics".
 *
 * This script strips the trailing brand from `title:` declarations only —
 * openGraph/twitter titles are left alone, because those are not run through
 * the template and need the brand to read properly when shared.
 *
 * Run with:  node scripts/fix-title-duplication.mjs [--check]
 */

import fs from "fs";
import path from "path";
import { globSync } from "fs";

const CHECK = process.argv.includes("--check");
const ROOT = path.join(process.cwd(), "src", "app", "[locale]");

const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith(".tsx")) files.push(full);
  }
}
walk(ROOT);

let changedFiles = 0;
let changedLines = 0;

for (const file of files) {
  const src = fs.readFileSync(file, "utf-8");
  const lines = src.split("\n");
  let touched = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Only touch the metadata `title:` line — never an openGraph/twitter one.
    const isPlainTitle = /^\s*title:/.test(line);
    const isOgOrTwitter = /openGraph|twitter/.test(line);
    if (!isPlainTitle || isOgOrTwitter) continue;

    const before = line;

    // "Foo | Max Custom Acrylics"  ->  "Foo"
    line = line.replace(
      /(\s*title:\s*[`"'])([^`'"]*?)\s*\|\s*Max Custom Acrylics([`'"])/g,
      "$1$2$3"
    );
    // "Foo | AcrylicPro Custom"  ->  "Foo"   (old brand, also duplicated)
    line = line.replace(
      /(\s*title:\s*[`"'])([^`'"]*?)\s*\|\s*AcrylicPro Custom([`'"])/g,
      "$1$2$3"
    );
    // "Foo — Max Custom Acrylics" -> "Foo"
    line = line.replace(
      /(\s*title:\s*[`"'])([^`'"]*?)\s*—\s*Max Custom Acrylics([`'"])/g,
      "$1$2$3"
    );
    // "Foo — AcrylicPro Custom" -> "Foo"
    line = line.replace(
      /(\s*title:\s*[`"'])([^`'"]*?)\s*—\s*AcrylicPro Custom([`'"])/g,
      "$1$2$3"
    );

    if (line !== before) {
      lines[i] = line;
      touched = true;
      changedLines++;
      if (CHECK) {
        console.log(`  ${path.relative(process.cwd(), file)}:${i + 1}`);
        console.log(`    - ${before.trim()}`);
        console.log(`    + ${line.trim()}`);
      }
    }
  }

  if (touched) {
    changedFiles++;
    if (!CHECK) {
      fs.writeFileSync(file, lines.join("\n"), "utf-8");
      console.log(`✓ ${path.relative(process.cwd(), file)}`);
    }
  }
}

console.log(
  `\n${CHECK ? "Would change" : "Changed"} ${changedLines} title(s) in ${changedFiles} file(s).`
);
