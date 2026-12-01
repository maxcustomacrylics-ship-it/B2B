/**
 * Fetch the five technical blog posts from the live site and save their bodies
 * locally so we can review where the standards references should go.
 *
 * Read-only.  node scripts/blog-references.mjs fetch
 */
import fs from "fs";
import path from "path";

const SITE = "https://www.maxcustomacrylics.com";
const OUT_DIR = ".work/blog-content";

export const TARGETS = [
  "a-complete-guide-to-acrylic-cutting-methods",
  "cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose",
  "uv-resistant-acrylic-board-buying-guide",
  "how-to-choose-acrylic-thickness-for-your-project",
  "the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications",
];

/**
 * The public URL slug → the slug the record still carries in the database.
 * `BLOG_SLUG_RENAMES` in src/lib/slug-renames.ts maps old → new; until the
 * Batch 2 migration is run in the Supabase SQL editor the rows keep the old
 * slug and the new URL resolves to them at render time. Writes must use the
 * row's own slug, or the upsert would insert a duplicate under the new slug.
 */
export const DB_SLUG = {
  "a-complete-guide-to-acrylic-cutting-methods":
    "a-complete-guide-to-acrylic-cutting-methods-choosing-the-best-process-for-every-project-meta-description",
  "cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose":
    "cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose",
  "uv-resistant-acrylic-board-buying-guide": "acrylic-sustainability-recycling",
  "how-to-choose-acrylic-thickness-for-your-project":
    "how-to-choose-acrylic-thickness-for-your-project",
  "the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications":
    "the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications",
};

/**
 * The external references each post should carry. Every URL was verified
 * HTTP 200 before being added here.
 */
export const REFERENCES = {
  "a-complete-guide-to-acrylic-cutting-methods": [
    {
      label: "ASTM D788-14, Standard Practice for PMMA (acrylic) Plastics",
      url: "https://www.astm.org/d0788-14.html",
    },
    {
      label: "ASTM D883-24, Standard Terminology Relating to Plastics",
      url: "https://www.astm.org/d0883-24.html",
    },
    {
      label: "ASTM D638-22, Standard Test Method for Tensile Properties of Plastics",
      url: "https://www.astm.org/d0638-22.html",
    },
  ],
  "cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose": [
    {
      label: "ASTM D788-14, Standard Practice for PMMA (acrylic) Plastics",
      url: "https://www.astm.org/d0788-14.html",
    },
    {
      label: "Plexiglas material properties — density, transmission and mechanical data",
      url: "https://www.plexiglas.de/en/products/properties/",
    },
  ],
  "uv-resistant-acrylic-board-buying-guide": [
    {
      label: "ASTM D788-14, Standard Practice for PMMA (acrylic) Plastics",
      url: "https://www.astm.org/d0788-14.html",
    },
    {
      label: "ASTM D883-24, Standard Terminology Relating to Plastics",
      url: "https://www.astm.org/d0883-24.html",
    },
  ],
  "how-to-choose-acrylic-thickness-for-your-project": [
    {
      label: "ASTM D638-22, Standard Test Method for Tensile Properties of Plastics",
      url: "https://www.astm.org/d0638-22.html",
    },
    {
      label: "ASTM D788-14, Standard Practice for PMMA (acrylic) Plastics",
      url: "https://www.astm.org/d0788-14.html",
    },
  ],
  "the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications": [
    {
      label: "ASTM D788-14, Standard Practice for PMMA (acrylic) Plastics",
      url: "https://www.astm.org/d0788-14.html",
    },
    {
      label: "ASTM D883-24, Standard Terminology Relating to Plastics",
      url: "https://www.astm.org/d0883-24.html",
    },
  ],
};

export function referencesSection(slug) {
  const refs = REFERENCES[slug] || [];
  if (!refs.length) return "";
  const lines = refs.map((r) => `- [${r.label}](${r.url})`).join("\n");
  return `\n\n## References\n\nThe specifications above are the published standards we measure against. We link to the standard rather than restating it, so you can read the current version yourself:\n\n${lines}\n`;
}

async function fetchPosts() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const saved = [];
  for (const slug of TARGETS) {
    const dbSlug = DB_SLUG[slug];
    const res = await fetch(`${SITE}/api/admin/blogs/${dbSlug}`);
    if (!res.ok) {
      console.log(`[${res.status}] ${slug} — skipped`);
      continue;
    }
    const post = await res.json();
    const file = path.join(OUT_DIR, `${slug}.md`);
    fs.writeFileSync(file, post.content || "");
    console.log(
      `${slug}\n   dbSlug: ${dbSlug}\n   title: ${post.title}\n   len: ${(post.content || "").length} → ${file}`,
    );
    saved.push({ slug, post, file });
  }
  return saved;
}

if (process.argv[2] === "fetch") {
  await fetchPosts();
}
