/**
 * Validate the per-product content files.
 *
 * Runs against the JSON in src/data/product-content/ and checks the things
 * that silently go wrong when 105 pages are written by hand:
 *
 *   · coverage — every product in the database has an entry
 *   · shape    — intro / customization / limits / applications / faqs present,
 *                in range, and no stray fields
 *   · overlap  — no two products reuse the same opening, the same FAQ
 *                question, or a near-identical intro
 *
 * The overlap checks are the point. A file that passes "shape" but writes the
 * same paragraph for twenty products is exactly the problem this work exists
 * to fix, and it passes every other check.
 *
 * Usage:
 *   node scripts/check-product-content.mjs            # validate
 *   node scripts/check-product-content.mjs --stats    # add per-category counts
 */
import fs from "fs";
import path from "path";

const DIR = path.join(process.cwd(), "src", "data", "product-content");
const ALL_FILES = [
  "custom-acrylic", "acrylic-boxes", "acrylic-boxes-b", "acrylic-displays",
  "acrylic-displays-b", "acrylic-home-office", "acrylic-awards-gifts",
  "acrylic-signage", "acrylic-furniture", "acrylic-trophies", "acrylic-accessories",
];
// `node scripts/check-product-content.mjs acrylic-boxes acrylic-signage`
// checks only the named files — how the per-category writers self-check.
const named = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const FILES = named.length ? named : ALL_FILES;

const LIMITS = {
  intro: { min: 480, max: 1600, paragraphs: [2, 4] },
  customization: { min: 4, max: 6 },
  limits: { min: 2, max: 4 },
  applications: { min: 3, max: 5 },
  faqs: { exact: 5 },
};

const errors = [];
const warnings = [];

function shingles(text, n = 6) {
  const words = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const out = new Set();
  for (let i = 0; i + n <= words.length; i++) out.add(words.slice(i, i + n).join(" "));
  return out;
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  const [s, l] = a.size < b.size ? [a, b] : [b, a];
  for (const x of s) if (l.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

// ── load ────────────────────────────────────────────────────────────────────
const all = {};
const perFile = {};
for (const f of FILES) {
  const fp = path.join(DIR, `${f}.json`);
  if (!fs.existsSync(fp)) { errors.push(`缺少文件 src/data/product-content/${f}.json`); continue; }
  let data;
  try { data = JSON.parse(fs.readFileSync(fp, "utf-8")); }
  catch (e) { errors.push(`${f}.json 不是合法 JSON：${e.message}`); continue; }
  perFile[f] = Object.keys(data).length;
  for (const [slug, entry] of Object.entries(data)) {
    if (all[slug]) errors.push(`slug 重复：${slug}（出现在 ${f}.json 和其他文件）`);
    all[slug] = { ...entry, __file: f };
  }
}

// ── coverage ────────────────────────────────────────────────────────────────
let dbProducts = [];
try {
  const res = await fetch("https://www.maxcustomacrylics.com/api/admin/products");
  const json = await res.json();
  dbProducts = Array.isArray(json) ? json : (json.products || json.data || []);
} catch (e) {
  warnings.push(`无法读取线上产品列表（${e.message}），跳过覆盖率检查`);
}
if (dbProducts.length) {
  const missing = dbProducts.filter((p) => !all[p.slug]);
  console.log(`覆盖率：${dbProducts.length - missing.length}/${dbProducts.length} 个产品有手写内容`);
  if (missing.length) {
    console.log(`\n缺失 ${missing.length} 个：`);
    for (const p of missing) console.log(`  ${p.category.padEnd(22)} ${p.slug}`);
  }
}

// ── shape ───────────────────────────────────────────────────────────────────
console.log(`\n条目总数：${Object.keys(all).length}`);
for (const [slug, e] of Object.entries(all)) {
  const where = `${e.__file}.json → ${slug}`;

  if (!e.intro || typeof e.intro !== "string") { errors.push(`${where}：缺 intro`); }
  else {
    if (e.intro.length < LIMITS.intro.min || e.intro.length > LIMITS.intro.max)
      errors.push(`${where}：intro 长度 ${e.intro.length}，应在 ${LIMITS.intro.min}–${LIMITS.intro.max}`);
    const paras = e.intro.split(/\n\s*\n/).filter((p) => p.trim());
    if (paras.length < LIMITS.intro.paragraphs[0] || paras.length > LIMITS.intro.paragraphs[1])
      errors.push(`${where}：intro 有 ${paras.length} 段，应为 ${LIMITS.intro.paragraphs[0]}–${LIMITS.intro.paragraphs[1]} 段`);
  }

  for (const key of ["customization", "limits", "applications", "faqs"]) {
    if (!Array.isArray(e[key])) { errors.push(`${where}：缺 ${key}`); continue; }
    const n = e[key].length;
    const lim = LIMITS[key];
    if (lim.exact && n !== lim.exact) errors.push(`${where}：${key} 有 ${n} 条，应为 ${lim.exact} 条`);
    if (lim.min && (n < lim.min || n > lim.max)) errors.push(`${where}：${key} 有 ${n} 条，应为 ${lim.min}–${lim.max} 条`);
  }

  for (const o of e.customization ?? []) {
    if (!o.title || !o.desc) errors.push(`${where}：customization 项缺 title/desc`);
    if (o.desc && o.desc.length > 140) errors.push(`${where}：customization "${o.title}" 的 desc ${o.desc.length} 字符，过长`);
  }
  for (const l of e.limits ?? []) {
    if (!l.title || !l.detail) errors.push(`${where}：limits 项缺 title/detail`);
  }
  for (const [i, f] of (e.faqs ?? []).entries()) {
    if (!f.q || !f.a) errors.push(`${where}：faq[${i}] 缺 q/a`);
    if (f.a && f.a.length < 90) warnings.push(`${where}：faq[${i}] 答案只有 ${f.a.length} 字符，可能太单薄`);
    if (f.a && f.a.length > 700) warnings.push(`${where}：faq[${i}] 答案 ${f.a.length} 字符，过长`);
  }
  for (const [i, a] of (e.applications ?? []).entries()) {
    if (!a || a.length < 12) errors.push(`${where}：applications[${i}] 过短`);
  }
}

// ── overlap ─────────────────────────────────────────────────────────────────
const slugs = Object.keys(all);
const openings = new Map();
const questions = new Map();
const introShingles = new Map();

for (const slug of slugs) {
  const e = all[slug];
  const open = (e.intro ?? "").slice(0, 60).trim().toLowerCase();
  if (openings.has(open)) errors.push(`intro 开头重复：「${open}」 — ${openings.get(open)} 与 ${slug}`);
  else openings.set(open, slug);

  introShingles.set(slug, shingles(e.intro ?? ""));

  for (const f of e.faqs ?? []) {
    const key = f.q.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40);
    if (questions.has(key)) errors.push(`FAQ 问题重复：「${f.q}」 — ${questions.get(key)} 与 ${slug}`);
    else questions.set(key, slug);
  }
}

let near = [];
for (let i = 0; i < slugs.length; i++) {
  for (let j = i + 1; j < slugs.length; j++) {
    const s = jaccard(introShingles.get(slugs[i]), introShingles.get(slugs[j]));
    if (s > 0.25) near.push([s, slugs[i], slugs[j]]);
  }
}
near.sort((a, b) => b[0] - a[0]);
if (near.length) {
  console.log(`\n⚠ ${near.length} 对产品的 intro 相似度 > 0.25：`);
  for (const [s, a, b] of near.slice(0, 20)) console.log(`  ${s.toFixed(2)}  ${a}\n        ${b}`);
}

// ── report ──────────────────────────────────────────────────────────────────
if (process.argv.includes("--stats")) {
  console.log("\n每个分类的条目数：");
  for (const [f, n] of Object.entries(perFile)) console.log(`  ${f.padEnd(22)} ${n}`);
}

console.log(`\n${"─".repeat(60)}`);
if (warnings.length) {
  console.log(`警告 ${warnings.length} 条：`);
  for (const w of warnings.slice(0, 30)) console.log(`  ⚠ ${w}`);
}
if (errors.length) {
  console.log(`错误 ${errors.length} 条：`);
  for (const e of errors.slice(0, 60)) console.log(`  ✗ ${e}`);
  if (errors.length > 60) console.log(`  … 还有 ${errors.length - 60} 条`);
  process.exit(1);
}
console.log("✅ 全部通过");
