"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/admin/Toast";
import SettingsImageField from "@/components/admin/SettingsImageField";
import { adminErrorMessage, adminPut } from "@/lib/admin-client";
import { Briefcase, Plus, Save } from "lucide-react";
import type { CaseStudy } from "@/lib/types";

export default function AdminCasesPage() {
  const router = useRouter();
  const [cases, setCases] = useState<CaseStudy[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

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

  function updateCase(index: number, field: keyof CaseStudy, value: string) {
    setCases((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
    setDirty(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await adminPut("/api/admin/cases", cases);
      showToast("Case studies saved");
      setDirty(false);
    } catch (err) {
      // The API now returns why the write failed (e.g. the service-role key
      // is not configured) — show that instead of a generic message.
      showToast(adminErrorMessage(err), "error");
    } finally {
      setSaving(false);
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
            Edit case study details inline. Long-form body content lives in
            src/data/case-details.json and is overlaid on save.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/admin/cases/new")}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Plus className="h-4 w-4" /> New Case
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !dirty}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save All"}
          </button>
        </div>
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
        <div className="mt-8 space-y-4">
          {cases.map((caseItem, index) => (
            <div key={caseItem.slug} className="rounded-xl bg-white shadow-sm border border-gray-200 p-6">
              <div className="mb-4">
                <SettingsImageField
                  label="Project Image"
                  value={caseItem.image || ""}
                  onChange={(url) => updateCase(index, "image", url)}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Title</label>
                  <input type="text" value={caseItem.title} onChange={(e) => updateCase(index, "title", e.target.value)} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Client</label>
                  <input type="text" value={caseItem.client} onChange={(e) => updateCase(index, "client", e.target.value)} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Industry</label>
                  <input type="text" value={caseItem.industry} onChange={(e) => updateCase(index, "industry", e.target.value)} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
