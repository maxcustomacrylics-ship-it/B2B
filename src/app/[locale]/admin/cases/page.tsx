"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/admin/Toast";
import { Briefcase, Plus, Pencil, ExternalLink } from "lucide-react";
import type { CaseStudy } from "@/lib/types";

export default function AdminCasesPage() {
  const router = useRouter();
  const [cases, setCases] = useState<CaseStudy[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCases();
  }, []);

  async function fetchCases() {
    try {
      const res = await fetch("/api/admin/cases");
      const data = await res.json();
      setCases(Array.isArray(data) ? data : []);
    } catch {
      showToast("Failed to load case studies", "error");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Case Studies</h1>
          <p className="mt-1 text-sm text-gray-500">
            Each project page is edited on its own page: the body sections, the
            show/hide switch of every section, and the internal links.
          </p>
        </div>
        <button
          onClick={() => router.push("/admin/cases/new")}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <Plus className="h-4 w-4" /> New Case
        </button>
      </div>

      {cases.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <Briefcase className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-3 text-sm font-semibold text-gray-900">No case studies</h3>
          <p className="mt-1 text-sm text-gray-500">No case studies have been added yet.</p>
          <button
            onClick={() => router.push("/admin/cases/new")}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
          >
            <Plus className="h-4 w-4" /> Add the first one
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-3">
          {cases.map((caseItem) => (
            <div
              key={caseItem.slug}
              className="flex flex-wrap items-center gap-4 rounded-xl bg-white p-4 shadow-sm border border-gray-200"
            >
              <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                {caseItem.image ? (
                  // A plain <img>: the URL can point at the repository copy or
                  // at the storage bucket, and the optimizer is not configured
                  // for either.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={caseItem.image}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-gray-900">
                  {caseItem.title}
                </h3>
                <p className="mt-0.5 truncate text-xs text-gray-500">
                  {caseItem.client} · {caseItem.industry} ·{" "}
                  <span className="font-mono">{caseItem.slug}</span>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`/en/projects/${caseItem.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> View
                </a>
                <button
                  onClick={() => router.push(`/admin/cases/${caseItem.slug}`)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-primary-700 transition-colors"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
