/**
 * One-off transform: give the six fabrication-process pages their structured
 * data.
 *
 * The FAQ list lives in the JSX as an inline array literal. It is lifted into a
 * component-local `faqs` constant so the visible <details> list and the
 * FAQPage schema read the same array - a schema that says something the page
 * does not show is a structured-data violation, and two copies of the same
 * list drift apart the first time somebody edits the copy they remember.
 *
 * Run with:  node scripts/add-service-schema.mjs [--check]
 */

import fs from "fs";
import path from "path";

const CHECK = process.argv.includes("--check");
const ROOT = path.join(process.cwd(), "src", "app", "[locale]", "services");

const PAGES = [
  { slug: "laser-cutting", name: "Custom Acrylic Laser Cutting Services", label: "Custom Acrylic Laser" },
  { slug: "cnc-machining", name: "Precision CNC Acrylic Machining Services", label: "Precision CNC Acrylic" },
  { slug: "diamond-polishing", name: "Premium Diamond Edge Polishing for Acrylic", label: "Premium Diamond Edge" },
  { slug: "uv-printing", name: "UV Digital Printing on Acrylic", label: "UV Digital Printing" },
  { slug: "bonding-assembly", name: "Professional Acrylic Assembly & Packaging", label: "Professional Acrylic Assembly" },
  { slug: "oem-project-support", name: "Acrylic Quality Control & Project Support", label: "Acrylic Quality Control" },
];

function indent(text, spaces) {
  const pad = " ".repeat(spaces);
  return text
    .split("\n")
    .map((l) => (l.trim() ? pad + l : l))
    .join("\n");
}

function transform(lines, page) {
  // Normalise line endings so the exact-match comparisons below work whether
  // the working copy is LF or CRLF.
  const out = lines.map((l) => l.trimEnd());

  // ── 1. Locate the FAQ array ────────────────────────────────────────────
  const mapIdx = out.findIndex((l) => l.trim() === "].map((faq, i) => (");
  if (mapIdx < 0) throw new Error("FAQ .map() not found");

  // The array is written as a bare "[{" opener line followed by one entry per
  // line and closed by "].map((faq, i) => (". Walk back to the opener so the
  // captured block is exactly the FAQ entries — matching on "{ q: " alone
  // would stop at the last entry instead of the first.
  let startIdx = -1;
  for (let i = mapIdx - 1; i >= 0; i--) {
    if (out[i].trim() === "{[") {
      startIdx = i; // the opener line is replaced together with the entries
      break;
    }
    if (!out[i].includes("{ q: ")) {
      throw new Error("array before .map() is not the FAQ list");
    }
  }
  if (startIdx < 0) throw new Error("FAQ array start not found");
  if (!out[startIdx + 1] || !out[startIdx + 1].includes("{ q: ")) {
    throw new Error("FAQ array does not start with a question entry");
  }

  const items = out.slice(startIdx + 1, mapIdx);
  const faqCount = items.filter((l) => l.includes("{ q: ")).length;
  if (faqCount !== 8) throw new Error(`expected 8 FAQ entries, found ${faqCount}`);

  // ── 2. Replace the array literal with a reference to the constant ──────
  out.splice(startIdx, mapIdx - startIdx + 1, "            {faqs.map((faq, i) => (");

  // ── 3. Hoist the array into a component-local constant ─────────────────
  // Anchor on the component's own "return (" — the file may contain earlier
  // "return (" statements in helper functions.
  const fnIdx = out.findIndex((l) => l.startsWith("export default async function"));
  if (fnIdx < 0) throw new Error("default export not found");
  const retIdx = out.findIndex((l, i) => i > fnIdx && l.trim() === "return (");
  if (retIdx < 0) throw new Error("component return not found");
  const constLines = [
    "  // Single source of truth: the visible FAQ list and the FAQPage schema",
    "  // must never drift apart, so both read this array.",
    "  const faqs = [",
    ...items.map((l) => "    " + l.trimStart()),
    "  ];",
    "",
  ];
  out.splice(retIdx, 0, ...constLines);

  return { lines: out, items };
}

function addMetadata(lines, page) {
  const out = lines.map((l) => l.trimEnd());
  const mdIdx = out.findIndex((l) => l.startsWith("export const metadata: Metadata = {"));
  if (mdIdx < 0) throw new Error("metadata export not found");

  const titleLine = out[mdIdx + 1];
  const descLabel = out[mdIdx + 2];
  const descValue = out[mdIdx + 3];
  const close = out[mdIdx + 4];
  const title = titleLine.match(/title: "([^"]+)"/);
  const desc = descValue.match(/"([^"]+)"/);
  if (!title || !desc || !descLabel.includes("description:") || close !== "};") {
    throw new Error("metadata shape changed — review by hand");
  }

  const info = [
    "",
    "const SERVICE_INFO = {",
    `  slug: "${page.slug}",`,
    `  name: "${page.name}",`,
    "  description:",
    `    "${desc[1]}",`,
    `  breadcrumbLabel: "${page.label}",`,
    "};",
    "",
  ];
  out.splice(mdIdx, 5, ...info, "export const metadata: Metadata = {", "  title: SERVICE_INFO.name,", "  description: SERVICE_INFO.description,", "};");
  return out;
}

function addImports(lines) {
  const out = lines.map((l) => l.trimEnd());
  const anchor = out.findIndex((l) => l === '} from "lucide-react";');
  if (anchor < 0) throw new Error("lucide import end not found");
  out.splice(
    anchor + 1,
    0,
    "",
    'import SchemaOrg from "@/components/shared/SchemaOrg";',
    "import {",
    "  generateBreadcrumbSchema,",
    "  generateFAQSchema,",
    "  generateServiceSchema,",
    '} from "@/lib/schema";',
    'import { SITE_URL } from "@/lib/utils";',
  );
  return out;
}

function addSchema(lines) {
  const out = lines.map((l) => l.trimEnd());
  const idx = out.findIndex((l) => l === "    <>");
  if (idx < 0) throw new Error("fragment opening not found");
  const schema = [
    "      <SchemaOrg",
    "        data={[",
    "          generateBreadcrumbSchema([",
    '            { name: "Home", url: SITE_URL },',
    '            { name: "Services", url: `${SITE_URL}/services` },',
    "            {",
    "              name: SERVICE_INFO.breadcrumbLabel,",
    "              url: `${SITE_URL}/services/${SERVICE_INFO.slug}`,",
    "            },",
    "          ]),",
    "          generateServiceSchema({",
    "            name: SERVICE_INFO.name,",
    "            description: SERVICE_INFO.description,",
    "            path: `/en/services/${SERVICE_INFO.slug}`,",
    "          }),",
    "          generateFAQSchema(faqs.map((f) => ({ question: f.q, answer: f.a }))),",
    "        ]}",
    "      />",
  ];
  out.splice(idx + 1, 0, ...schema);
  return out;
}

function fixBreadcrumb(lines) {
  const out = lines.map((l) => l.trimEnd());
  const idx = out.findIndex((l) => l.includes("<Breadcrumb items={["));
  if (idx < 0) throw new Error("Breadcrumb not found");
  const last = out[idx].match(/\{ label: "([^"]+)" \}\]\} \/>/);
  if (!last) throw new Error("Breadcrumb shape changed — review by hand");
  const indent = out[idx].slice(0, out[idx].length - out[idx].trimStart().length);
  out[idx] =
    indent +
    '<Breadcrumb items={[{ label: "Home", href: "/en" }, ' +
    '{ label: "Services", href: "/en/services" }, ' +
    `{ label: "${last[1]}" }]} />`;
  return out;
}

let changed = 0;
for (const page of PAGES) {
  const file = path.join(ROOT, page.slug, "page.tsx");
  const original = fs.readFileSync(file, "utf-8");
  let lines = original.split("\n");

  lines = transform(lines, page).lines;
  lines = addMetadata(lines, page);
  lines = addImports(lines);
  lines = addSchema(lines);
  lines = fixBreadcrumb(lines);

  const next = lines.join("\n");
  if (next === original) {
    console.log(`= ${page.slug}: unchanged`);
    continue;
  }
  if (CHECK) {
    console.log(`~ ${page.slug}: would change (${original.split("\n").length} -> ${lines.length} lines)`);
  } else {
    fs.writeFileSync(file, next, "utf-8");
    console.log(`✓ ${page.slug}`);
    changed++;
  }
}

if (!CHECK) console.log(`\n${changed} file(s) updated.`);
