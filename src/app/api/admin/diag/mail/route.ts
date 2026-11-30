import { NextResponse } from "next/server";
import { Resend } from "resend";
import { requireAdmin } from "@/lib/auth";
import { listEnquiries } from "@/lib/enquiry-store";
import { resolveNotifyEmails } from "@/lib/enquiry-notify";

export const dynamic = "force-dynamic";

type DomainRecord = { type: string; status: string };
type DomainEntry = {
  name: string;
  status: string;
  created_at?: string;
  records: DomainRecord[];
};
type DomainDetail = {
  name: string;
  status: string;
  records: DomainRecord[];
};
type EmailDetail = {
  id: string;
  to: string | string[];
  from: string;
  subject: string;
  created_at: string;
  last_event: string;
  scheduled_at?: string;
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
  //
  //    The SDK wraps every response in Response<T>, so a list endpoint's
  //    payload lives at res.data.data — not res.data. Reading res.data here
  //    silently produced an empty array and made it look as though no domain
  //    existed.
  try {
    const res = await resend.domains.list();
    if (res?.error) {
      info.domainsError = res.error.message ?? JSON.stringify(res.error);
      info.domains = [];
    } else {
      const list = (Array.isArray(res?.data?.data) ? res.data.data : []) as unknown as DomainEntry[];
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
    }
  } catch (e) {
    info.domainsError = e instanceof Error ? e.message : String(e);
  }

  // 2. Is the from-domain registered at all? A missing domain is the reason
  //    Resend would refuse to deliver to anyone but the account owner.
  try {
    const res = await resend.domains.get("maxcustomacrylics.com");
    if (res?.error) {
      info.fromDomain = {
        name: "maxcustomacrylics.com",
        status: "not found",
        error: res.error.message ?? JSON.stringify(res.error),
        records: [],
      };
    } else {
      const d = (res?.data ?? null) as unknown as DomainDetail | null;
      info.fromDomain = {
        name: d?.name ?? "maxcustomacrylics.com",
        status: d?.status ?? "not found",
        records: (d?.records ?? []).map((r) => ({ type: r.type, status: r.status })),
      };
    }
  } catch (e) {
    info.fromDomainError = e instanceof Error ? e.message : String(e);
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

  // 4. The delivery outcome of that very email. Resend accepted it (ok:true),
  //    so the question is what the receiving server did with it: delivered,
  //    bounced, or silently dropped.
  const testId = testSend.id as string | null;
  if (testId) {
    try {
      const res = await resend.emails.get(testId);
      if (res?.error) {
        info.testSendDetail = { error: res.error.message ?? JSON.stringify(res.error) };
      } else {
        const e = (res?.data ?? null) as unknown as EmailDetail | null;
        info.testSendDetail = {
          id: e?.id,
          to: e?.to,
          from: e?.from,
          subject: e?.subject,
          lastEvent: e?.last_event,
          createdAt: e?.created_at,
          scheduledAt: e?.scheduled_at,
        };
      }
    } catch (e) {
      info.testSendDetailError = e instanceof Error ? e.message : String(e);
    }
  }

  // 5. Recent send history, now including the test email.
  //    Same Response<T> wrapping as domains.list(): the array is at
  //    res.data.data.
  try {
    const res = await resend.emails.list({ limit: 10 });
    if (res?.error) {
      info.recentSendsError = res.error.message ?? JSON.stringify(res.error);
      info.recentSends = [];
    } else {
      const list = (Array.isArray(res?.data?.data) ? res.data.data : []) as unknown as SentEmail[];
      info.recentSends = list.map((m) => ({
        id: m.id,
        to: Array.isArray(m.to) ? m.to : [m.to],
        subject: m.subject,
        createdAt: m.created_at,
        lastEvent: m.last_event,
      }));
    }
  } catch (e) {
    info.recentSendsError = e instanceof Error ? e.message : String(e);
  }

  // 6. The enquiry store. Even with mail completely broken, submissions are
  //    recorded here — this is what stops an enquiry from being lost.
  try {
    const enquiries = await listEnquiries();
    info.enquiryStore = {
      total: enquiries.length,
      notEmailed: enquiries.filter((e) => !e.emailDelivered).length,
      newest: enquiries[0]
        ? {
            id: enquiries[0].id,
            source: enquiries[0].source,
            name: enquiries[0].name,
            createdAt: enquiries[0].createdAt,
            emailDelivered: enquiries[0].emailDelivered,
            storedIn: enquiries[0].storedIn,
          }
        : null,
    };
  } catch (e) {
    info.enquiryStoreError = e instanceof Error ? e.message : String(e);
  }

  // 7. Where the notifications actually go.
  try {
    info.notifyEmails = await resolveNotifyEmails();
  } catch (e) {
    info.notifyEmailsError = e instanceof Error ? e.message : String(e);
  }

  return NextResponse.json(info);
}
