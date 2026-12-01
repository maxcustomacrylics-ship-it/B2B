/**
 * Send the five outreach emails from `SEO-Management/backlink-outreach-2026-12-01.md`.
 *
 * Why parse the markdown instead of keeping the copy in JSON: the markdown is
 * what gets reviewed and what gets amended, so it has to be the only copy.
 * This script reads it, splits the `Subject:` line off the body, and sends
 * through the Resend HTTP API.
 *
 * Dry run by default. `--apply` sends.
 *
 *   node --env-file=.env.local scripts/send-outreach.mjs            # dry run
 *   node --env-file=.env.local scripts/send-outreach.mjs --apply    # send
 *   node --env-file=.env.local scripts/send-outreach.mjs --apply --only 2.4
 *
 * Requires RESEND_API_KEY in the environment. Do NOT use the leaked key
 * (896578): it is pending deletion and its `last_used_at` would pollute the
 * audit trail for the key that production actually uses.
 */
import fs from "fs";

const DOC = "SEO-Management/backlink-outreach-2026-12-01.md";
const LOG = "SEO-Management/outreach-2026-12-01/send-log.json";
const FROM = process.env.RESEND_FROM || "Max Custom Acrylics <info@maxcustomacrylics.com>";
const REPLY_TO = process.env.RESEND_REPLY_TO || "info@maxcustomacrylics.com";

/**
 * One entry per prospect. `section` is the heading in the markdown that the
 * body is taken from; the heading itself carries the rest of the analysis.
 */
const TARGETS = [
  {
    id: "2.1",
    section: "### 2.1 leadmachinery.net",
    to: ["info@leadmachinery.net"],
    note: "1 封信覆盖 5 个位；不批量、不付费",
  },
  {
    id: "2.3",
    section: "### 2.3 gdmrfoundation.com",
    to: ["info@gdmrfoundation.com"],
    note: "机制验证位",
  },
  {
    id: "2.4",
    section: "### 2.4 creatorsandmakers.com",
    to: ["joe.bloggs@creatorsandmakers.com"],
    note: "本轮最佳位；收件人取自其隐私政策页",
  },
  {
    id: "2.5",
    section: "### 2.5 west-af.net",
    to: ["csm-chongqing@300.cn"],
    note: "排第 5；若对方索要费用则放弃",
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

async function sendOne(target, { from, replyTo }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: target.to,
      reply_to: replyTo,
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
  return { ok: res.ok, status: res.status, id: parsed.id, error: parsed.message || parsed.name, raw: parsed.raw };
}

async function main() {
  const apply = process.argv.includes("--apply");
  const onlyIdx = process.argv.indexOf("--only");
  const only = onlyIdx !== -1 ? process.argv[onlyIdx + 1] : null;

  if (apply && !process.env.RESEND_API_KEY) {
    console.error("RESEND_API_KEY is not set. Nothing sent.");
    process.exit(1);
  }

  const md = fs.readFileSync(DOC, "utf8");
  const prepared = [];

  for (const t of TARGETS) {
    if (only && t.id !== only) continue;
    try {
      const { subject, text } = splitSubject(extractBody(md, t.section));
      prepared.push({ ...t, subject, text });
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
    console.log("Dry run complete. Re-run with --apply to send.");
    return;
  }

  const results = [];
  for (const p of prepared) {
    const r = await sendOne(p, { from: FROM, replyTo: REPLY_TO });
    results.push({ id: p.id, to: p.to, subject: p.subject, ...r, at: new Date().toISOString() });
    console.log(`${r.ok ? "✓" : "✗"} ${p.id} ${p.to.join(",")} — HTTP ${r.status}${r.id ? ` id=${r.id}` : ""}${r.error ? ` ${r.error}` : ""}`);
    // A cold email that bounces immediately or errors is worth stopping on.
    if (!r.ok) {
      console.log(JSON.stringify(r.raw || "", null, 2).slice(0, 500));
    }
  }

  const log = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, "utf8")) : [];
  log.push(...results);
  fs.writeFileSync(LOG, JSON.stringify(log, null, 2));
  console.log(`\n${results.filter((r) => r.ok).length}/${results.length} sent. Log: ${LOG}`);
}

await main();
