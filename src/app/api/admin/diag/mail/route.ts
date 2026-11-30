import { NextResponse } from "next/server";
import { Resend } from "resend";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

type DomainRecord = { type: string; status: string };
type DomainEntry = {
  name: string;
  status: string;
  created_at?: string;
  records: DomainRecord[];
};
type SentEmail = {
  id: string;
  to: string | string[];
  subject: string;
  created_at: string;
  last_event: string;
};

/**
 * Admin-only mail diagnostics.
 *
 * The public contact and quote endpoints used to swallow Resend failures so a
 * visitor never saw a stack trace — which also meant a misconfigured mail
 * setup was invisible: the form reported success and the enquiry was lost.
 * This endpoint makes the failure visible, with the real reason from Resend.
 *
 * It never returns the API key, only Resend's own response.
 */
export async function GET(request: Request) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const info: Record<string, unknown> = {};

  const apiKey = process.env.RESEND_API_KEY;
  info.resendKeySet = Boolean(apiKey);
  if (!apiKey) {
    info.error = "RESEND_API_KEY is not set in this environment.";
    info.hint =
      "Set RESEND_API_KEY in Vercel (Project -> Settings -> Environment Variables, " +
      "Production) and redeploy. Until then every enquiry is accepted and silently dropped.";
    return NextResponse.json(info);
  }

  const resend = new Resend(apiKey);

  // 1. Which sending domains are verified? Resend refuses to send to anyone
  //    but the account owner until the from-domain is verified.
  try {
    const res = await resend.domains.list();
    const list = (Array.isArray(res?.data) ? res.data : []) as unknown as DomainEntry[];
    info.domains = list.map((d) => ({
      name: d.name,
      status: d.status,
      createdAt: d.created_at,
      hasSpf: d.records.some((r) => r.type === "SPF" && r.status === "verified"),
      hasDkim: d.records.some((r) => r.type === "DKIM" && r.status === "verified"),
    }));
    info.verifiedDomains = list
      .filter((d) => d.status === "verified")
      .map((d) => d.name);
  } catch (e) {
    info.domainsError = e instanceof Error ? e.message : String(e);
  }

  // 2. What happened on the most recent sends?
  try {
    const res = await resend.emails.list({ limit: 10 });
    const list = (Array.isArray(res?.data) ? res.data : []) as unknown as SentEmail[];
    info.recentSends = list.map((m) => ({
      id: m.id,
      to: Array.isArray(m.to) ? m.to : [m.to],
      subject: m.subject,
      createdAt: m.created_at,
      lastEvent: m.last_event,
    }));
  } catch (e) {
    info.recentSendsError = e instanceof Error ? e.message : String(e);
  }

  // 3. Send a real test to prove the pipeline end to end.
  const url = new URL(request.url);
  const to = url.searchParams.get("to") || "info@maxcustomacrylics.com";
  const from =
    process.env.RESEND_FROM || "Max Custom Acrylics <noreply@maxcustomacrylics.com>";
  const testSend: Record<string, unknown> = { to, from };

  try {
    const result = await resend.emails.send({
      from,
      to,
      subject: "Max Custom Acrylics - mail pipeline test",
      text:
        "This is a test of the enquiry delivery pipeline for maxcustomacrylics.com.\n" +
        "If you are reading it, the Resend configuration is working.\n" +
        `Sent at ${new Date().toISOString()} from /api/admin/diag/mail.`,
    });
    testSend.id = result.data?.id ?? null;
    testSend.error = result.error ?? null;
    testSend.ok = !result.error;
  } catch (e) {
    testSend.ok = false;
    testSend.error = e instanceof Error ? e.message : String(e);
  }
  info.testSend = testSend;

  return NextResponse.json(info);
}
