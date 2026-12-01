import { NextResponse } from "next/server";
import { Resend } from "resend";
import { requireAdmin } from "@/lib/auth";
import { listEnquiries } from "@/lib/enquiry-store";
import { resolveNotifyEmails } from "@/lib/enquiry-notify";

export const dynamic = "force-dynamic";

type DomainRecord = {
  /** Resend's label for the record: "SPF" | "DKIM" | "Receiving" | "Tracking". */
  record?: string;
  /** The DNS host the record is published on, e.g. "send" or "resend._domainkey". */
  name?: string;
  /** The raw DNS type: MX | TXT | CNAME. */
  type: string;
  /** The record's value — for an MX record, the mail exchanger hostname. */
  value?: string;
  status: string;
};
type DomainEntry = {
  id?: string;
  name: string;
  status: string;
  created_at?: string;
  /**
   * The list endpoint does NOT include per-record DNS details — only
   * `domains.get()` returns them. Treat it as optional so the diagnostic
   * does not crash when it is absent.
   */
  records?: DomainRecord[];
};
type DomainDetail = {
  id?: string;
  name: string;
  status: string;
  records?: DomainRecord[];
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
      const list = (Array.isArray(res?.data?.data)
        ? res.data.data
        : []) as unknown as DomainEntry[];
      info.domains = list.map((d) => ({
        id: d.id,
        name: d.name,
        status: d.status,
        createdAt: d.created_at,
        // `records` is only present on domains.get(), not on the list.
        hasSpf: (d.records ?? []).some(
          (r) => r.record === "SPF" && r.status === "verified",
        ),
        hasDkim: (d.records ?? []).some(
          (r) => r.record === "DKIM" && r.status === "verified",
        ),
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
  //
  //    `domains.get()` takes the domain's UUID, not its name — passing the
  //    name returns "The `id` must be a valid UUID". So look the id up in
  //    the list first, then fetch the detail by id.
  try {
    const listRes = await resend.domains.list();
    const list = (Array.isArray(listRes?.data?.data)
      ? listRes.data.data
      : []) as unknown as DomainEntry[];
    const target = list.find((d) => d.name === "maxcustomacrylics.com");

    if (!target) {
      info.fromDomain = {
        name: "maxcustomacrylics.com",
        status: "not found",
        error:
          list.length > 0
            ? `Not in this Resend account. It contains: ${list.map((d) => d.name).join(", ")}`
            : "This Resend account has no sending domains at all.",
        records: [],
      };
    } else if (!target.id) {
      info.fromDomain = {
        name: target.name,
        status: target.status,
        error:
          "The domain list did not include an id, so its DNS records could not be fetched.",
        records: [],
      };
    } else {
      const res = await resend.domains.get(target.id);
      if (res?.error) {
        info.fromDomain = {
          name: target.name,
          status: target.status,
          error: res.error.message ?? JSON.stringify(res.error),
          records: [],
        };
      } else {
        const d = (res?.data ?? null) as unknown as DomainDetail | null;
        const records = (d?.records ?? []).map((r) => ({
          record: r.record,
          type: r.type,
          name: r.name,
          value: r.value,
          status: r.status,
        }));
        // Resend labels each record in `record` ("SPF", "DKIM", "Receiving",
        // "Tracking"); `type` is the raw DNS type (MX/TXT/CNAME). Matching on
        // `type` never matched anything and made both flags read false on a
        // domain that is in fact fully verified.
        const has = (label: string) =>
          records.some((r) => r.record === label && r.status === "verified");
        info.fromDomain = {
          name: d?.name ?? target.name,
          status: d?.status ?? target.status,
          records,
          hasSpf: has("SPF"),
          hasDkim: has("DKIM"),
          recordsVerified: records.every((r) => r.status === "verified"),
          // Resend's "Receiving" record IS the MX value the domain needs if
          // inbound mail is routed through Resend. Surfacing it here saves a
          // round trip through the dashboard.
          receivingMx:
            records.find((r) => r.record === "Receiving")?.value ?? null,
        };
      }
    }
  } catch (e) {
    info.fromDomainError = e instanceof Error ? e.message : String(e);
  }

  // 3. Send a real test to prove the pipeline end to end.
  //
  //    The send only happens when `?send=` is present. A bare GET is a
  //    read-only diagnostic — otherwise every refresh of this page sends
  //    another email, which burns Resend quota and makes it impossible to
  //    poll for a delivery outcome without sending more mail.
  const url = new URL(request.url);
  const shouldSend = url.searchParams.has("send");
  const to = url.searchParams.get("to") || "maxcustomacrylics@gmail.com";
  const from =
    process.env.RESEND_FROM ||
    "Max Custom Acrylics <noreply@maxcustomacrylics.com>";
  const testSend: Record<string, unknown> = { to, from, skipped: !shouldSend };

  if (!shouldSend) {
    info.testSend = testSend;
    info.testSendNote =
      "No email was sent. Add ?send=1 (optionally &to=address) to send a test.";
  }

  if (shouldSend) {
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
  }

  // 4. The delivery outcome of that very email. Resend accepted it (ok:true),
  //    so the question is what the receiving server did with it: delivered,
  //    bounced, or silently dropped.
  //
  //    A just-sent email is not immediately retrievable by id — the send and
  //    the lookup race, and the lookup answers "Email not found" for the
  //    first few seconds. Retry a few times before giving up, then fall back
  //    to the send list, which always contains the new entry.
  const testId = testSend.id as string | null;
  if (testId) {
    let detail: Record<string, unknown> | null = null;
    let detailError = "";

    for (let attempt = 0; attempt < 4 && !detail; attempt++) {
      if (attempt > 0) {
        await new Promise((r) => setTimeout(r, 1500 * attempt));
      }
      try {
        const res = await resend.emails.get(testId);
        if (res?.error) {
          detailError = res.error.message ?? JSON.stringify(res.error);
        } else {
          const e = (res?.data ?? null) as unknown as EmailDetail | null;
          if (e && e.id) {
            detail = {
              id: e.id,
              to: e.to,
              from: e.from,
              subject: e.subject,
              lastEvent: e.last_event,
              createdAt: e.created_at,
              scheduledAt: e.scheduled_at,
            };
          }
        }
      } catch (e) {
        detailError = e instanceof Error ? e.message : String(e);
      }
    }

    if (detail) {
      info.testSendDetail = detail;
    } else {
      // Fall back to the send list, which does contain the new email.
      try {
        const res = await resend.emails.list({ limit: 10 });
        const list = (Array.isArray(res?.data?.data)
          ? res.data.data
          : []) as unknown as SentEmail[];
        const hit = list.find((m) => m.id === testId);
        info.testSendDetail = hit
          ? {
              id: hit.id,
              to: hit.to,
              subject: hit.subject,
              lastEvent: hit.last_event,
              createdAt: hit.created_at,
              note: "Read from the send list — the by-id lookup had not caught up yet.",
            }
          : { error: detailError || "Email not found" };
      } catch (e) {
        info.testSendDetailError = e instanceof Error ? e.message : String(e);
      }
    }
  }

  // 5. Recent send history, now including the test email.
  //    Same Response<T> wrapping as domains.list(): the array is at
  //    res.data.data.
  //
  //    `last_event` is the only trustworthy delivery signal. "sent" means
  //    Resend handed it to its relay; "delivery_delayed" means the receiving
  //    server never confirmed it — which is exactly what happens when the
  //    recipient domain has no MX record; "delivered" means it landed.
  try {
    const res = await resend.emails.list({ limit: 10 });
    if (res?.error) {
      info.recentSendsError = res.error.message ?? JSON.stringify(res.error);
      info.recentSends = [];
    } else {
      const list = (Array.isArray(res?.data?.data)
        ? res.data.data
        : []) as unknown as SentEmail[];
      info.recentSends = list.map((m) => ({
        id: m.id,
        to: Array.isArray(m.to) ? m.to : [m.to],
        subject: m.subject,
        createdAt: m.created_at,
        lastEvent: m.last_event,
        // Flag the states that mean "Resend accepted it but nobody received it".
        undelivered: m.last_event !== "delivered",
      }));
      const delayed = list.filter((m) => m.last_event !== "delivered");
      if (delayed.length > 0) {
        info.undeliveredSends = {
          count: delayed.length,
          of: list.length,
          hint:
            "Resend accepted these sends but the receiving server never confirmed delivery. " +
            "The most common cause is a recipient domain with no MX record.",
          addresses: [
            ...new Set(
              delayed.flatMap((m) => (Array.isArray(m.to) ? m.to : [m.to])),
            ),
          ],
        };
      }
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
