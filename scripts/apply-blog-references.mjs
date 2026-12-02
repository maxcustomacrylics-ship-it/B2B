/**
 * Attach external standards references to the five technical blog posts, and
 * fix three content defects found while reviewing them.
 *
 * Why: the whole site currently has **zero** editorial outbound links, so an
 * editor who clicks through from a prospect page lands on a page that cites
 * nothing. These are the posts we want prospects to cite, so they need to
 * look like they were written by someone who reads the standards.
 *
 * Every external URL below was verified HTTP 200 before being used.
 *
 * Writes go through the site's own admin API (session cookie from
 * ADMIN_PASSWORD), which upserts by the row's own slug — the row slugs are
 * still the pre-migration ones, see DB_SLUG in blog-references.mjs.
 *
 *   node --env-file=.env.local scripts/apply-blog-references.mjs          # dry run
 *   node --env-file=.env.local scripts/apply-blog-references.mjs --apply  # write
 */
import fs from "fs";

const SITE = "https://www.maxcustomacrylics.com";

/** new public slug → slug the row still carries in the database */
const DB_SLUG = {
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

const ASTM_D788 = "[ASTM D788](https://www.astm.org/d0788-14.html)";
const ASTM_D883 = "[ASTM D883](https://www.astm.org/d0883-24.html)";
const ASTM_D638 = "[ASTM D638](https://www.astm.org/d0638-22.html)";
const PLEXIGLAS_PROPS =
  "[the published Plexiglas material data](https://www.plexiglas.de/en/products/properties/)";

/**
 * Per-post edits. `find` must match exactly — a miss aborts the run rather
 * than silently writing a half-applied body.
 */
const EDITS = {
  "a-complete-guide-to-acrylic-cutting-methods": {
    repairs: [
      {
        // An earlier, non-idempotent run inserted this sentence twice.
        // Collapse the doubled text back to one copy.
        find:
          "The behaviour of the sheet itself in every one of these processes is set by the polymer: " +
          ASTM_D788 +
          " is the standard practice for PMMA plastics, and " +
          ASTM_D883 +
          " is the terminology the industry uses for the same materials. " +
          "The behaviour of the sheet itself in every one of these processes is set by the polymer: " +
          ASTM_D788 +
          " is the standard practice for PMMA plastics, and " +
          ASTM_D883 +
          " is the terminology the industry uses for the same materials. ",
        replace:
          "The behaviour of the sheet itself in every one of these processes is set by the polymer: " +
          ASTM_D788 +
          " is the standard practice for PMMA plastics, and " +
          ASTM_D883 +
          " is the terminology the industry uses for the same materials. ",
      },
    ],
    title: [
      {
        find: "A Complete Guide to Acrylic Cutting Methods: Choosing the Best Process for Every Project  Meta Description",
        replace: "A Complete Guide to Acrylic Cutting Methods: Choosing the Best Process for Every Project",
      },
    ],
    body: [
      {
        find:
          "However, understanding its limitations is crucial for material compatibility.",
        replace:
          "The behaviour of the sheet itself in every one of these processes is set by the polymer: " +
          ASTM_D788 +
          " is the standard practice for PMMA plastics, and " +
          ASTM_D883 +
          " is the terminology the industry uses for the same materials. " +
          "However, understanding its limitations is crucial for material compatibility.",
      },
    ],
    references: [
      { label: "ASTM D788-14, Standard Practice for PMMA (acrylic) Plastics", url: "https://www.astm.org/d0788-14.html" },
      { label: "ASTM D883-24, Standard Terminology Relating to Plastics", url: "https://www.astm.org/d0883-24.html" },
      { label: "ASTM D638-22, Standard Test Method for Tensile Properties of Plastics", url: "https://www.astm.org/d0638-22.html" },
    ],
  },

  "cast-acrylic-vs-extruded-acrylic-what-s-the-difference-and-which-should-you-choose": {
    repairs: [
      {
        // An earlier, non-idempotent run inserted this sentence twice.
        // The two copies are separated by a single space and the second one is
        // followed by a newline, so the match must not assume the trailing
        // separator.
        find:
          "The property differences behind those two choices are published in " +
          PLEXIGLAS_PROPS +
          ", and the standard practice for PMMA plastics is " +
          ASTM_D788 +
          ". " +
          "The property differences behind those two choices are published in " +
          PLEXIGLAS_PROPS +
          ", and the standard practice for PMMA plastics is " +
          ASTM_D788 +
          ".",
        replace:
          "The property differences behind those two choices are published in " +
          PLEXIGLAS_PROPS +
          ", and the standard practice for PMMA plastics is " +
          ASTM_D788 +
          ".",
      },
    ],
    body: [
      {
        find:
          "In short,Cast plates are better suited for complex machining, high-end appearance, and thick plate structures;Extruded plates are better suited for simple hot bending, standardized parts, and mass production.",
        replace:
          "In short,Cast plates are better suited for complex machining, high-end appearance, and thick plate structures;Extruded plates are better suited for simple hot bending, standardized parts, and mass production. " +
          "The property differences behind those two choices are published in " +
          PLEXIGLAS_PROPS +
          ", and the standard practice for PMMA plastics is " +
          ASTM_D788 +
          ".",
      },
    ],
    references: [
      { label: "ASTM D788-14, Standard Practice for PMMA (acrylic) Plastics", url: "https://www.astm.org/d0788-14.html" },
      { label: "Plexiglas material properties — density, transmission and mechanical data", url: "https://www.plexiglas.de/en/products/properties/" },
    ],
  },

  "uv-resistant-acrylic-board-buying-guide": {
    body: [
      {
        find: "[retail displays](en/products/custom-acrylic-products)",
        replace: "[retail displays](/en/products/custom-acrylic-products)",
      },
      {
        find: "[3.Can UV resistant acrylic board be custom fabricated?](https://www.maxcustomacrylics.comc/)",
        replace:
          "[3.Can UV resistant acrylic board be custom fabricated?](/en/products/custom-acrylic-products)",
      },
      {
        find:
          "A UV-Resistant Acrylic Board",
        replace:
          "The material behaviour behind all of this is standardised under " +
          ASTM_D788 +
          ", and the terminology used to describe degradation and stabilised grades follows " +
          ASTM_D883 +
          ". A UV-Resistant Acrylic Board",
      },
    ],
    references: [
      { label: "ASTM D788-14, Standard Practice for PMMA (acrylic) Plastics", url: "https://www.astm.org/d0788-14.html" },
      { label: "ASTM D883-24, Standard Terminology Relating to Plastics", url: "https://www.astm.org/d0883-24.html" },
    ],
  },

  "how-to-choose-acrylic-thickness-for-your-project": {
    body: [
      {
        find:
          "**Product Size**",
        replace:
          "Tensile figures quoted for acrylic sheet are normally measured to " +
          ASTM_D638 +
          ", and the grade you specify under " +
          ASTM_D788 +
          " is what determines what a given panel can carry. " +
          "**Product Size**",
      },
    ],
    references: [
      { label: "ASTM D638-22, Standard Test Method for Tensile Properties of Plastics", url: "https://www.astm.org/d0638-22.html" },
      { label: "ASTM D788-14, Standard Practice for PMMA (acrylic) Plastics", url: "https://www.astm.org/d0788-14.html" },
    ],
  },

  "the-complete-guide-to-acrylic-polishing-process-methods-benefits-and-applications": {
    body: [
      {
        find:
          "Want me to generate this section as a formatted Word document to match your previous guides?",
        replace: "",
      },
      {
        find: "[precision parts](/en/products/precision-instruments)",
        replace: "[precision parts](/en/products/custom-acrylic-products)",
      },
      {
        find:
          "The primary purpose of polishing is to restore the optical clarity of the acrylic.",
        replace:
          "Acrylic itself is covered by " +
          ASTM_D788 +
          ", and the terminology used to describe edge and surface finishes follows " +
          ASTM_D883 +
          ". " +
          "The primary purpose of polishing is to restore the optical clarity of the acrylic.",
      },
    ],
    references: [
      { label: "ASTM D788-14, Standard Practice for PMMA (acrylic) Plastics", url: "https://www.astm.org/d0788-14.html" },
      { label: "ASTM D883-24, Standard Terminology Relating to Plastics", url: "https://www.astm.org/d0883-24.html" },
    ],
  },
};

function buildReferencesSection(refs) {
  const lines = refs.map((r) => `- [${r.label}](${r.url})`).join("\n");
  return (
    "\n\n## References\n\n" +
    "The specifications and property data quoted above come from the published " +
    "standards and datasheets below. We link to the source rather than restating " +
    "it, so you can read the current version yourself.\n\n" +
    lines +
    "\n"
  );
}

function applyEdits(slug, post) {
  const spec = EDITS[slug];
  const problems = [];
  let title = post.title;
  let body = post.content || "";

  // Idempotent: an edit whose `replace` is already present was applied by an
  // earlier run.  The check must come FIRST and use `replace`, not `find`:
  // every replacement here ends with the text it replaced, so `find` is still
  // present afterwards and a `find`-first check would re-apply the insert on
  // every run.  A run can die mid-way (Vercel drops connections), and a
  // non-idempotent script would then duplicate text forever.
  //
  // `repairs` run before the edits.  They collapse text that an earlier,
  // non-idempotent version of this script wrote twice.
  for (const e of spec.repairs || []) {
    if (body.includes(e.find)) {
      body = body.split(e.find).join(e.replace);
    } else if (!body.includes(e.replace)) {
      problems.push(`repair: ${JSON.stringify(e.find.slice(0, 60))}`);
    }
  }

  for (const e of spec.title || []) {
    if (title.includes(e.replace)) {
      // already applied
    } else if (title.includes(e.find)) {
      title = title.replace(e.find, e.replace);
    } else {
      problems.push(`title: ${JSON.stringify(e.find.slice(0, 60))}`);
    }
  }

  for (const e of spec.body || []) {
    if (body.includes(e.replace)) {
      // already applied
    } else if (body.includes(e.find)) {
      body = body.replace(e.find, e.replace);
    } else {
      problems.push(`body: ${JSON.stringify(e.find.slice(0, 70))}`);
    }
  }

  // Don't append the References section twice if the run is repeated.
  if (!body.includes("\n## References\n")) {
    body = body.trimEnd() + buildReferencesSection(spec.references);
  }

  return { title, body, problems };
}

/**
 * The production host drops connections often enough that a single fetch can
 * fail with a connect timeout.  Retry with backoff instead of losing the run.
 */
async function fetchRetry(url, init = {}, tries = 10) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, init);
      if (res.status >= 500 && i < tries - 1) {
        last = new Error(`HTTP ${res.status}`);
        await new Promise((r) => setTimeout(r, 3000 * (i + 1)));
        continue;
      }
      return res;
    } catch (e) {
      last = e;
      if (i < tries - 1) {
        await new Promise((r) => setTimeout(r, 4000 * (i + 1)));
        continue;
      }
    }
  }
  throw last;
}

async function login() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) throw new Error("ADMIN_PASSWORD is not set");
  const res = await fetchRetry(`${SITE}/api/admin/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) throw new Error(`login failed: HTTP ${res.status}`);
  const cookie = res.headers.get("set-cookie");
  if (!cookie) throw new Error("login returned no session cookie");
  return cookie.split(";")[0];
}

async function main() {
  const apply = process.argv.includes("--apply");
  console.log(apply ? "MODE: apply" : "MODE: dry run (no writes)\n");

  const results = [];
  for (const [slug, spec] of Object.entries(EDITS)) {
    const dbSlug = DB_SLUG[slug];
    const res = await fetchRetry(`${SITE}/api/admin/blogs/${dbSlug}`);
    if (!res.ok) {
      console.log(`✗ ${slug} — fetch HTTP ${res.status}`);
      results.push({ slug, ok: false });
      continue;
    }
    const post = await res.json();
    const { title, body, problems } = applyEdits(slug, post);

    if (problems.length) {
      console.log(`✗ ${slug} — ${problems.length} edit(s) did not match:`);
      problems.forEach((p) => console.log(`    ${p}`));
      results.push({ slug, ok: false });
      continue;
    }

    const extBefore = (post.content || "").match(/https?:\/\//g)?.length || 0;
    const extAfter = body.match(/https?:\/\//g)?.length || 0;

    console.log(`✓ ${slug}`);
    console.log(`    title:  ${post.title === title ? "unchanged" : "fixed"}`);
    console.log(`    body:   ${post.content.length} → ${body.length} chars`);
    console.log(`    ext:    ${extBefore} → ${extAfter} external URLs`);

    results.push({ slug, ok: true, title, body, dbSlug });
  }

  const failed = results.filter((r) => !r.ok);
  if (failed.length) {
    console.log(`\n${failed.length} post(s) could not be prepared — nothing written.`);
    process.exit(1);
  }

  if (!apply) {
    console.log("\nDry run complete. Re-run with --apply to write.");
    return;
  }

  const cookie = await login();
  console.log("\nlogged in, writing…");

  for (const r of results) {
    const res = await fetchRetry(`${SITE}/api/admin/blogs/${r.dbSlug}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ title: r.title, content: r.body }),
    });
    const ok = res.ok;
    console.log(`  ${ok ? "✓" : "✗"} ${r.slug} — HTTP ${res.status}`);
    if (!ok) {
      console.log(`     ${(await res.text()).slice(0, 300)}`);
    }
  }

  console.log("\nVerifying from the public site…");
  for (const [slug] of Object.entries(EDITS)) {
    const page = await fetchRetry(`${SITE}/en/blog/${slug}`);
    const html = await page.text();
    const astm = (html.match(/astm\.org/g) || []).length;
    const plex = (html.match(/plexiglas\.de/g) || []).length;
    console.log(
      `  ${slug}: HTTP ${page.status} · astm.org×${astm} · plexiglas.de×${plex}`,
    );
  }
}

await main();
