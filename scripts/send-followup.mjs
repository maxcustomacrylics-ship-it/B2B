/**
 * Send the eight follow-up emails from `SEO-Management/backlink-followup-2026-12-08.md`.
 *
 * Same shape as `scripts/send-outreach.mjs` — the markdown is the single copy
 * that gets reviewed, this script only parses and delivers it — but it targets
 * the follow-up round: sites that already got a first touch (by form or by
 * email) and are being written to a second time.
 *
 * Dry run by default. `--apply` sends.
 *
 *   node --env-file=.env.local scripts/send-followup.mjs            # dry run
 *   node --env-file=.env.local scripts/send-followup.mjs --apply    # send
 *   node --env-file=.env.local scripts/send-followup.mjs --apply --only 1.3
 *
 * Do NOT use the leaked Resend key (896578): it is pending deletion and its
 * `last_used_at` would pollute the audit trail for the key production uses.
 * The default path is the site's own relay, which holds the production key
 * on Vercel.
 */
import fs from "fs";

const DOC = "SEO-Management/backlink-followup-2026-12-08.md";
const LOG_DIR = "SEO-Management/outreach-2026-12-08";
const LOG = `${LOG_DIR}/send-log.json`;
const SITE = process.env.SITE_URL || "https://www.maxcustomacrylics.com";
const FROM = process.env.RESEND_FROM || "Max Custom Acrylics <info@maxcustomacrylics.com>";
const REPLY_TO = process.env.RESEND_REPLY_TO || "info@maxcustomacrylics.com";

/**
 * One entry per prospect. `section` is the heading in the markdown that the
 * body is taken from; the heading itself carries the rest of the analysis.
 *
 * `skip` is for a site we deliberately do not write to this round — the reason
 * is printed, so the log records why a site that could have been written to
 * was left alone.
 */
const TARGETS = [
  {
    id: "1.1",
    section: "## 1.1 leadmachinery.net — 跟进",
    to: ["info@leadmachinery.net"],
    note: "12-02 轮邮件跟进（6 天）；1 封信覆盖 S1/S2/S5/S6/S7/S8",
  },
  {
    id: "1.2",
    section: "## 1.2 gdmrfoundation.com — 跟进",
    to: ["info@gdmrfoundation.com"],
    note: "12-02 轮邮件跟进（6 天）；S3 机制验证位",
  },
  {
    id: "1.3",
    section: "## 1.3 west-af.net — 跟进",
    to: ["csm-chongqing@300.cn"],
    note: "12-02 轮邮件跟进（6 天）；S4；若对方索要费用则放弃",
  },
  {
    id: "1.4",
    section: "## 1.4 kingscope.com — 跟进（改走邮件）",
    to: ["info@kingscope.com"],
    note: "11-30 轮表单跟进（8 天）→ 首次改走邮件；/en/materials 已重写",
  },
  {
    id: "1.5",
    section: "## 1.5 acrylicfabworks.com — 跟进（改走邮件）",
    to: ["sales@sinoplastix.com"],
    note: "11-30 轮表单跟进（8 天）→ 首次改走邮件；该站公开邮箱指向运营主体 SinoPlastix",
  },
  {
    id: "1.6",
    section: "## 1.6 toplinktec.com — 跟进（改走邮件）",
    to: ["peter@toplinktec.com"],
    note: "11-30 轮表单跟进（8 天）→ 首次改走邮件；其指南目前 0 条出站引用",
  },
  {
    id: "1.7",
    section: "## 1.7 clearmaxpro.com — 跟进（改走邮件）",
    to: ["info@clearmaxpro.com"],
    note: "11-30 轮表单跟进（8 天）→ 首次改走邮件；同域 sales@ 不重复发",
  },
  {
    id: "1.8",
    section: "## 1.8 customacrylicproduct.com — 跟进（改走邮件，本轮最匹配）",
    to: ["info@customacrylicproduct.com"],
    note: "11-30 轮表单跟进（8 天）→ 首次改走邮件；其原文痛点（材料孤立描述）= 我们横向对照表",
  },
];

/** Pull the first ```text fenced block that follows a heading. */
const FENCE = "`".repeat(3);

function extractBody(md, heading) {
  const start = md.indexOf(heading);
  if (start === -1) throw new Error(`heading not found: ${heading}`);
  const rest = md.slice(start + heading.length);
  const fence = rest.indexOf(FENCE + "text");
  if (fence === -1) throw new Error(`no fenced text block after ${heading}`);
  const bodyStart = rest.indexOf("\n", fence) + 1;
  const end = rest.indexOf(FENCE, bodyStart);
  if (end === -1) throw new Error(`unterminated code block after ${heading}`);
  return rest.slice(bodyStart, end).trim();
}

/** The first line of each draft is "Subject: ...". */
function splitSubject(body) {
  const m = body.match(/^Subject:\s*(.+)\n/);
  if (!m) throw new Error("draft does not start with a Subject: line");
  return { subject: m[1].trim(), text: body.slice(m[0].length) };
}

/** Log into the site's admin API and get the session cookie. */
async function adminLogin() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) throw new Error("ADMIN_PASSWORD is not set");
  const res = await fetch(`${SITE}/api/admin/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) throw new Error(`admin login failed: HTTP ${res.status}`);
  const cookie = res.headers.get("set-cookie");
  if (!cookie) throw new Error("admin login returned no session cookie");
  return cookie.split(";")[0];
}

/** Send through the site's own endpoint, which holds the production key. */
async function sendViaSite(target, cookie) {
  const res = await fetch(`${SITE}/api/admin/outreach/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({
      to: target.to,
      subject: target.subject,
      text: target.text,
    }),
  });
  const body = await res.text();
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    parsed = { raw: body.slice(0, 300) };
  }
  return {
    ok: res.ok && parsed.ok !== false,
    status: res.status,
    id: parsed.id ?? null,
    error: parsed.error ?? null,
    raw: parsed.raw,
  };
}

/** Guard against sending to ourselves, and against a malformed address. */
function validate(target) {
  for (const addr of target.to) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)) {
      throw new Error(`invalid address: ${addr}`);
    }
    if (/@maxcustomacrylics\.com$/i.test(addr)) {
      throw new Error(`refusing to mail our own domain: ${addr}`);
    }
  }
  if (!target.subject.trim()) throw new Error("empty subject");
  if (target.text.trim().length < 200) throw new Error("body looks too short to be a draft");
}

async function main() {
  const apply = process.argv.includes("--apply");
  const onlyIdx = process.argv.indexOf("--only");
  const only = onlyIdx !== -1 ? process.argv[onlyIdx + 1] : null;

  const canRelay = Boolean(process.env.ADMIN_PASSWORD);
  if (apply && !canRelay) {
    console.error("ADMIN_PASSWORD is not set. Nothing sent.");
    process.exit(1);
  }

  const md = fs.readFileSync(DOC, "utf8");
  const prepared = [];

  for (const t of TARGETS) {
    if (only && t.id !== only) continue;
    if (t.skip) {
      console.log(`⊘ ${t.id} ${t.section.replace(/^### /, "")} — 已跳过：${t.skip}\n`);
      continue;
    }
    try {
      const { subject, text } = splitSubject(extractBody(md, t.section));
      const target = { ...t, subject, text };
      validate(target);
      prepared.push(target);
    } catch (e) {
      console.error(`✗ ${t.id} ${t.section} — ${e.message}`);
      process.exit(1);
    }
  }

  console.log(apply ? "MODE: apply\n" : "MODE: dry run (no sends)\n");
  for (const p of prepared) {
    console.log(`── ${p.id} ${p.section.replace(/^### /, "")}`);
    console.log(`   to      : ${p.to.join(", ")}`);
    console.log(`   from    : ${FROM}`);
    console.log(`   subject : ${p.subject}`);
    console.log(`   body    : ${p.text.length} chars, ${p.text.split("\n").length} lines`);
    console.log(`   note    : ${p.note}`);
    console.log("");
  }

  if (!apply) {
    console.log(`Dry run complete — ${prepared.length} drafts parsed, 0 sent. Re-run with --apply to send.`);
    return;
  }

  console.log("sending via site relay (production key on Vercel)\n");
  const cookie = await adminLogin();

  const results = [];
  for (const p of prepared) {
    const r = await sendViaSite(p, cookie);
    results.push({ id: p.id, to: p.to, subject: p.subject, ...r, at: new Date().toISOString() });
    console.log(`${r.ok ? "✓" : "✗"} ${p.id} ${p.to.join(",")} — HTTP ${r.status}${r.id ? ` id=${r.id}` : ""}${r.error ? ` ${r.error}` : ""}`);
    if (!r.ok) {
      console.log(JSON.stringify(r.raw || "", null, 2).slice(0, 500));
    }
    // Space the sends out: eight cold emails to eight different domains
    // inside one second looks like a script, not a person.
    await new Promise((r2) => setTimeout(r2, 4000));
  }

  fs.mkdirSync(LOG_DIR, { recursive: true });
  const log = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, "utf8")) : [];
  log.push(...results);
  fs.writeFileSync(LOG, JSON.stringify(log, null, 2));
  console.log(`\n${results.filter((r) => r.ok).length}/${results.length} sent. Log: ${LOG}`);
}

await main();
