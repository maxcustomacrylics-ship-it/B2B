/**
 * Inspect the production `blogs` table so we can attach external standards
 * references to the five technical posts that are the target of our outreach.
 *
 * Read-only. Run with:  node --env-file=.env.local scripts/inspect-blog-references.mjs
 */
import { createClient } from "@supabase/supabase-js";

const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);

const TARGETS = [
  "a-complete-guide-to-acrylic-cutting-methods",
  "cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose",
  "uv-resistant-acrylic-board-buying-guide",
  "how-to-choose-acrylic-thickness-for-your-project",
  "the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications",
];

const { data, error } = await sb
  .from("blogs")
  .select("slug, title, content")
  .limit(200);

if (error) {
  console.log("ERROR:", error.message);
  process.exit(1);
}

console.log(`blogs in table: ${data.length}\n`);
for (const b of data) {
  const hit = TARGETS.includes(b.slug);
  const c = b.content || "";
  const hasExt = /https?:\/\//.test(c);
  console.log(
    `${hit ? "TARGET " : "       "}${b.slug}\n         len=${c.length} extLinks=${hasExt ? "yes" : "NO"}`,
  );
}

for (const slug of TARGETS) {
  const row = data.find((b) => b.slug === slug);
  if (!row) {
    console.log(`\n### ${slug} — NOT IN TABLE`);
    continue;
  }
  const c = row.content || "";
  console.log(`\n${"=".repeat(70)}\n### ${slug}  (len ${c.length})`);
  console.log("--- head ---");
  console.log(c.slice(0, 500));
  console.log("--- tail ---");
  console.log(c.slice(-500));
}
