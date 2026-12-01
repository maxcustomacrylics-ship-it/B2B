/**
 * Round-trip check for the project editor.
 *
 * Reads the repository copy of every case (src/data/case-details.json) and
 * pushes it through exactly the path the admin editor takes:
 *
 *   repo copy → merged view → editor payload → buildCaseDocument() → content
 *
 * The result must equal the input for every field the editor touches, so
 * that opening a case in the admin area and saving it without changing
 * anything cannot alter the live page.
 *
 * Read-only: it never writes to the database.
 *
 * Run:  node scripts/check-case-roundtrip.mjs
 */
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "..");
const SRC = path.join(ROOT, "src");

// ── the harness ───────────────────────────────────────────────────────────
// The editor's document builder is TypeScript with the "@/…" import alias.
// It is copied into a temporary directory with the alias rewritten, so the
// real module can be executed directly by Node's type stripping.
const HARNESS = fs.mkdtempSync(path.join(os.tmpdir(), "case-roundtrip-"));

function copyModule(from, to, rewrites) {
  let src = fs.readFileSync(path.join(SRC, from), "utf-8");
  for (const [from_, to_] of rewrites) {
    src = src.split(from_).join(to_);
  }
  fs.writeFileSync(path.join(HARNESS, to), src);
}

copyModule("lib/case-sections.ts", "case-sections.ts", []);
copyModule("lib/types.ts", "types.ts", []);
copyModule("lib/case-document.ts", "case-document.ts", [
  ["@/lib/case-sections", "./case-sections.ts"],
  ["@/lib/types", "./types.ts"],
]);
copyModule("data/cases.ts", "cases-seed.ts", [["@/lib/types", "./types.ts"]]);

const { buildCaseDocument } = await import(
  pathToFileURL(path.join(HARNESS, "case-document.ts")).href
);
const { CASE_SECTIONS, LINKABLE_SERVICES } = await import(
  pathToFileURL(path.join(HARNESS, "case-sections.ts")).href
);
const { caseStudies: cases } = await import(
  pathToFileURL(path.join(HARNESS, "cases-seed.ts")).href
);

const details = JSON.parse(
  fs.readFileSync(path.join(SRC, "data", "case-details.json"), "utf-8"),
);

const DOC_SECTIONS = CASE_SECTIONS.filter((s) => s.source === "doc");
const LINKABLE = new Set(LINKABLE_SERVICES.map((s) => s.slug));

let failures = 0;
function check(label, ok, detail) {
  if (!ok) {
    failures++;
    console.log(`  FAIL  ${label}${detail ? " — " + detail : ""}`);
  }
}

for (const [slug, repo] of Object.entries(details)) {
  console.log(`\n${slug}`);
  const row = cases.find((c) => c.slug === slug);
  check("row exists in the seed data", Boolean(row));
  if (!row) continue;

  // ── the merged view the editor receives ────────────────────────────────
  const merged = {
    ...row,
    ...repo,
    image: repo.image ?? row.image,
  };

  // ── what the editor builds as its payload ──────────────────────────────
  const bodies = {};
  for (const s of DOC_SECTIONS) {
    bodies[s.id] =
      (merged.sections || []).find((x) => x.heading.trim() === s.label)?.body ??
      "";
  }
  const knownHeadings = new Set(DOC_SECTIONS.map((s) => s.label));
  const extraSections = (merged.sections || []).filter(
    (x) => !knownHeadings.has(x.heading.trim()),
  );

  const payload = {
    title: merged.title,
    client: merged.client,
    client_type: merged.client_type ?? "",
    industry: merged.industry,
    featured: merged.featured,
    challenge: merged.challenge,
    solution: merged.solution,
    results: merged.results,
    image: merged.image ?? "",
    meta_description: merged.meta_description ?? "",
    word_count: merged.word_count ?? undefined,
    image_width: merged.image_width ?? undefined,
    image_height: merged.image_height ?? undefined,
    sections: [
      ...DOC_SECTIONS.map((s) => ({ heading: s.label, body: bodies[s.id] })),
      ...extraSections,
    ],
    spec_table: merged.spec_table ?? [],
    related_products: merged.related_products ?? [],
    related_services: merged.related_services ?? [],
    related_cases: merged.related_cases ?? [],
    process_steps: merged.process_steps ?? [],
    gallery: merged.gallery ?? [],
    hidden_sections: [],
  };

  const { content, warnings } = buildCaseDocument(payload, slug);

  // ── the content must match the repository copy ─────────────────────────
  const expectedWarnings = (repo.related_cases ?? []).includes(slug)
    ? ["The project was removed from its own Related Projects list."]
    : [];
  check(
    "warnings are only about the self-link",
    JSON.stringify(warnings) === JSON.stringify(expectedWarnings),
    warnings.join(" | "),
  );
  check("client_type unchanged", content.client_type === (repo.client_type ?? ""));
  check(
    "meta_description unchanged",
    content.meta_description === (repo.meta_description ?? ""),
  );
  check(
    "word_count unchanged",
    content.word_count === repo.word_count,
    `${content.word_count} vs ${repo.word_count}`,
  );
  check(
    "image_width unchanged",
    content.image_width === repo.image_width,
    `${content.image_width} vs ${repo.image_width}`,
  );
  check(
    "image_height unchanged",
    content.image_height === repo.image_height,
    `${content.image_height} vs ${repo.image_height}`,
  );
  check(
    "section count unchanged",
    content.sections.length === (repo.sections || []).length,
    `${content.sections.length} vs ${(repo.sections || []).length}`,
  );
  for (let i = 0; i < content.sections.length; i++) {
    check(
      `section ${i} heading + body unchanged`,
      content.sections[i].heading === repo.sections[i].heading &&
        content.sections[i].body === repo.sections[i].body,
    );
  }
  check(
    "spec_table unchanged",
    JSON.stringify(content.spec_table) === JSON.stringify(repo.spec_table ?? []),
  );
  check(
    "related_products unchanged",
    JSON.stringify(content.related_products) ===
      JSON.stringify(repo.related_products ?? []),
  );
  check(
    "related_services unchanged",
    JSON.stringify(content.related_services) ===
      JSON.stringify(repo.related_services ?? []),
  );

  // A project may not link to itself. One case in the repository copy does
  // (corporate-office-acrylic-partitions) — the editor drops the self-link,
  // so that one case is expected to differ, and only by that link.
  const repoCases = repo.related_cases ?? [];
  const selfLinked = repoCases.includes(slug);
  const expectedCases = repoCases.filter((c) => c !== slug);
  check(
    selfLinked
      ? "related_cases unchanged apart from the self-link"
      : "related_cases unchanged",
    JSON.stringify(content.related_cases) === JSON.stringify(expectedCases),
    `${JSON.stringify(content.related_cases)} vs ${JSON.stringify(expectedCases)}`,
  );
  if (selfLinked) {
    console.log(
      "  NOTE  the repository copy links this project to itself — the editor drops that one link",
    );
  }

  check(
    "process_steps unchanged",
    JSON.stringify(content.process_steps) ===
      JSON.stringify(repo.process_steps ?? []),
  );
  check(
    "gallery unchanged",
    JSON.stringify(content.gallery) === JSON.stringify(repo.gallery ?? []),
  );
  check(
    "no section hidden by default",
    content.hidden_sections.length === 0,
    content.hidden_sections.join(","),
  );

  // Every service that is linked must have a routable page.
  for (const s of content.related_services) {
    check(`service "${s}" is routable`, LINKABLE.has(s));
  }
  // A project may not link to itself.
  check(
    "no self-reference",
    !content.related_cases.includes(slug),
    content.related_cases.join(","),
  );

  console.log(
    `  sections ${content.sections.length}/14 · products ${content.related_products.length} · services ${content.related_services.length} · cases ${content.related_cases.length}`,
  );
}

// ── a brand new project, built from an empty form ────────────────────────
console.log("\n[new project from an empty form]");
{
  const payload = {
    title: "Test Project",
    client: "",
    client_type: "",
    industry: "",
    featured: false,
    challenge: "",
    solution: "",
    results: "",
    image: "",
    meta_description: "",
    word_count: undefined,
    image_width: undefined,
    image_height: undefined,
    sections: DOC_SECTIONS.map((s) => ({ heading: s.label, body: "" })),
    spec_table: [],
    related_products: [],
    related_services: [],
    related_cases: [],
    process_steps: [],
    gallery: [],
    hidden_sections: [],
  };
  const { content, warnings } = buildCaseDocument(payload, "test-project");
  check("no warnings", warnings.length === 0, warnings.join(" | "));
  check("seven narrative sections", content.sections.length === 7);
  check(
    "headings in canonical order",
    content.sections.every((s, i) => s.heading === DOC_SECTIONS[i].label),
  );
  check("word_count undefined", content.word_count === undefined);
  check("no hidden sections", content.hidden_sections.length === 0);
}

fs.rmSync(HARNESS, { recursive: true, force: true });

console.log(
  failures === 0
    ? "\n✅ all checks passed"
    : `\n❌ ${failures} check(s) failed`,
);
process.exit(failures === 0 ? 0 : 1);
