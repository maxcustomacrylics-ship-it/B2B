"use client";

import { useState, useEffect } from "react";
import { showToast } from "@/components/admin/Toast";
import {
  Inbox,
  Mail,
  MailWarning,
  Phone,
  Building2,
  Download,
  Check,
  CircleDot,
  Trash2,
} from "lucide-react";

type Enquiry = {
  id: number | null;
  localKey: string | null;
  source: "contact" | "quote";
  name: string;
  email: string;
  company: string;
  phone: string;
  message: string;
  productInterest: string;
  productSlug: string;
  specs: Record<string, string>;
  quote: Record<string, unknown>;
  drawingName: string;
  drawingUrl: string | null;
  emailDelivered: boolean;
  emailError: string;
  status: "new" | "read" | "handled";
  createdAt: string;
  storedIn: "supabase" | "file";
};

const STATUS_LABEL: Record<string, string> = {
  new: "New",
  read: "Read",
  handled: "Handled",
};

export default function AdminEnquiriesPage() {
  const [rows, setRows] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "new" | "unnotified">("all");

  useEffect(() => {
    fetchEnquiries();
  }, []);

  async function fetchEnquiries() {
    try {
      const res = await fetch("/api/admin/enquiries");
      const data = await res.json();
      setRows(Array.isArray(data) ? data : []);
    } catch {
      showToast("Failed to load enquiries", "error");
    } finally {
      setLoading(false);
    }
  }

  async function setStatus(row: Enquiry, status: Enquiry["status"]) {
    try {
      const res = await fetch("/api/admin/enquiries", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, localKey: row.localKey, status }),
      });
      if (res.ok) {
        setRows((prev) =>
          prev.map((r) =>
            r.id === row.id && r.localKey === row.localKey
              ? { ...r, status }
              : r,
          ),
        );
        showToast("Status updated");
      } else {
        showToast("Failed to update status", "error");
      }
    } catch {
      showToast("Failed to update status", "error");
    }
  }

  async function remove(row: Enquiry) {
    const label = row.name || "this enquiry";
    if (
      !window.confirm(
        `Delete the enquiry from ${label}? This cannot be undone.`,
      )
    ) {
      return;
    }
    try {
      const res = await fetch("/api/admin/enquiries", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, localKey: row.localKey }),
      });
      if (res.ok) {
        setRows((prev) =>
          prev.filter((r) => !(r.id === row.id && r.localKey === row.localKey)),
        );
        showToast("Enquiry deleted");
      } else {
        showToast("Failed to delete the enquiry", "error");
      }
    } catch {
      showToast("Failed to delete the enquiry", "error");
    }
  }

  const visible = rows.filter((r) => {
    if (filter === "new") return r.status === "new";
    if (filter === "unnotified") return !r.emailDelivered;
    return true;
  });

  const unnotifiedCount = rows.filter((r) => !r.emailDelivered).length;
  const newCount = rows.filter((r) => r.status === "new").length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  const card = "rounded-xl bg-white shadow-sm border border-gray-200 p-5";
  const label = "text-xs text-gray-500";

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Enquiries</h1>
          <p className="mt-1 text-sm text-gray-500">
            Every enquiry is stored here as soon as it is submitted — the email
            notification is a copy, not the record.
          </p>
        </div>
        <div className="flex gap-2 text-sm">
          <button
            onClick={() => setFilter("all")}
            className={`rounded-lg px-3 py-1.5 ${filter === "all" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700"}`}
          >
            All ({rows.length})
          </button>
          <button
            onClick={() => setFilter("new")}
            className={`rounded-lg px-3 py-1.5 ${filter === "new" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700"}`}
          >
            New ({newCount})
          </button>
          <button
            onClick={() => setFilter("unnotified")}
            className={`rounded-lg px-3 py-1.5 ${filter === "unnotified" ? "bg-amber-600 text-white" : "bg-gray-100 text-gray-700"}`}
          >
            Not emailed ({unnotifiedCount})
          </button>
        </div>
      </div>

      {unnotifiedCount > 0 && (
        <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>{unnotifiedCount} enquiries could not be emailed.</strong>{" "}
          They are saved and visible here — open each one and reply to the
          customer directly. This usually means the notification address has no
          MX record yet.
        </div>
      )}

      {visible.length === 0 ? (
        <div className="mt-10 text-center text-sm text-gray-500">
          No enquiries yet.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {visible.map((row, i) => (
            <div key={row.id ?? row.localKey ?? `local-${i}`} className={card}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-gray-900">
                      {row.name}
                    </h2>
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                      {row.source === "quote" ? "Quote" : "Contact"}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-medium ${
                        row.status === "handled"
                          ? "bg-green-100 text-green-700"
                          : row.status === "read"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {STATUS_LABEL[row.status] || row.status}
                    </span>
                    {row.emailDelivered ? (
                      <span className="inline-flex items-center gap-1 rounded bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                        <Mail className="h-3 w-3" /> Emailed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                        <MailWarning className="h-3 w-3" /> Not emailed
                      </span>
                    )}
                  </div>
                  <p className={`mt-1 ${label}`}>
                    {new Date(row.createdAt).toLocaleString("en-US", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                    {row.storedIn === "file" && (
                      <span className="ml-2 text-amber-600">
                        (stored locally — database table not created yet)
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex gap-2">
                  {row.status !== "handled" && (
                    <button
                      onClick={() => setStatus(row, "handled")}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Check className="h-3 w-3" /> Mark handled
                    </button>
                  )}
                  {row.status === "new" && (
                    <button
                      onClick={() => setStatus(row, "read")}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <CircleDot className="h-3 w-3" /> Mark read
                    </button>
                  )}
                  <button
                    onClick={() => remove(row)}
                    title="Delete this enquiry"
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-500 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                <a
                  href={`mailto:${row.email}`}
                  className="inline-flex items-center gap-2 text-blue-700 hover:underline"
                >
                  <Inbox className="h-3.5 w-3.5" /> {row.email}
                </a>
                {row.company && (
                  <span className="inline-flex items-center gap-2 text-gray-700">
                    <Building2 className="h-3.5 w-3.5" /> {row.company}
                  </span>
                )}
                {row.phone && (
                  <span className="inline-flex items-center gap-2 text-gray-700">
                    <Phone className="h-3.5 w-3.5" /> {row.phone}
                  </span>
                )}
                {row.productInterest && (
                  <span className="inline-flex items-center gap-2 text-gray-700">
                    Interest: {row.productInterest}
                  </span>
                )}
              </div>

              {Object.keys(row.specs || {}).length > 0 && (
                <table className="mt-4 w-full text-sm">
                  <tbody>
                    {Object.entries(row.specs).map(([k, v]) => (
                      <tr key={k}>
                        <td className="w-40 py-1 pr-3 align-top text-gray-500">
                          {k}
                        </td>
                        <td className="py-1 font-medium text-gray-900">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {row.quote && Object.keys(row.quote).length > 0 && (
                <table className="mt-4 w-full text-sm">
                  <tbody>
                    {Object.entries(row.quote)
                      .filter(
                        ([, v]) => v !== null && v !== undefined && v !== "",
                      )
                      .map(([k, v]) => (
                        <tr key={k}>
                          <td className="w-40 py-1 pr-3 align-top text-gray-500">
                            {k}
                          </td>
                          <td className="py-1 font-medium text-gray-900">
                            {typeof v === "object"
                              ? JSON.stringify(v)
                              : String(v)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}

              {row.message && (
                <p className="mt-4 whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-sm leading-relaxed text-gray-800">
                  {row.message}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                {row.drawingUrl ? (
                  <a
                    href={row.drawingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
                  >
                    <Download className="h-3.5 w-3.5" /> Download{" "}
                    {row.drawingName || "drawing"}
                  </a>
                ) : row.drawingName ? (
                  <span className="text-gray-500">
                    Drawing: {row.drawingName} (file not retrievable)
                  </span>
                ) : null}
                {row.emailError && (
                  <span className="text-amber-700">{row.emailError}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
