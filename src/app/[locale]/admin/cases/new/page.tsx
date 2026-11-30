"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/admin/Toast";
import FormField from "@/components/admin/FormField";
import SettingsImageField from "@/components/admin/SettingsImageField";
import { adminErrorMessage, adminPost } from "@/lib/admin-client";
import { Save, X } from "lucide-react";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function AdminNewCasePage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const [form, setForm] = useState({
    title: "",
    slug: "",
    client: "",
    client_type: "",
    industry: "",
    challenge: "",
    solution: "",
    results: "",
    image: "",
    featured: false,
  });

  function updateField(field: string, value: string | boolean) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      // Keep the slug in sync with the title until the admin edits it by hand.
      if (field === "title" && !slugTouched) {
        next.slug = slugify(String(value));
      }
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast("Title is required", "error");
      return;
    }

    setSaving(true);
    try {
      await adminPost("/api/admin/cases", form);
      showToast("Case study created");
      router.push("/admin/cases");
    } catch (err) {
      showToast(adminErrorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">New Case Study</h1>
          <p className="mt-1 text-sm text-gray-500">
            The public page will be published at /en/projects/{form.slug || "{slug}"}
          </p>
        </div>
        <button
          onClick={() => router.push("/admin/cases")}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <X className="h-4 w-4" /> Cancel
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        <div className="rounded-xl bg-white shadow-sm border border-gray-200 p-6 space-y-6">
          <h2 className="text-lg font-semibold text-gray-900">Project Info</h2>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <FormField label="Project Title *">
              <input
                type="text"
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder="e.g. Museum-Grade Exhibition Vitrines for National Museum"
                required
              />
            </FormField>

            <FormField label="URL Slug">
              <input
                type="text"
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  updateField("slug", slugify(e.target.value));
                }}
                className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder="auto-generated from the title"
              />
            </FormField>

            <FormField label="Client">
              <input
                type="text"
                value={form.client}
                onChange={(e) => updateField("client", e.target.value)}
                className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder="e.g. National Heritage Museum"
              />
            </FormField>

            <FormField label="Client Type (anonymised)">
              <input
                type="text"
                value={form.client_type}
                onChange={(e) => updateField("client_type", e.target.value)}
                className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder="e.g. National museum"
              />
            </FormField>

            <FormField label="Industry">
              <input
                type="text"
                value={form.industry}
                onChange={(e) => updateField("industry", e.target.value)}
                className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder="e.g. Museum & Culture"
              />
            </FormField>

            <FormField label="Featured">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => updateField("featured", e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-gray-700">Show this case on the projects page</span>
              </label>
            </FormField>
          </div>

          <FormField label="Challenge">
            <textarea
              value={form.challenge}
              onChange={(e) => updateField("challenge", e.target.value)}
              rows={3}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder="What the client needed, and the constraints they had."
            />
          </FormField>

          <FormField label="Solution">
            <textarea
              value={form.solution}
              onChange={(e) => updateField("solution", e.target.value)}
              rows={4}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder="What we fabricated and how."
            />
          </FormField>

          <FormField label="Results">
            <textarea
              value={form.results}
              onChange={(e) => updateField("results", e.target.value)}
              rows={3}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder="The measurable outcome for the client."
            />
          </FormField>
        </div>

        <div className="rounded-xl bg-white shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900">Image</h2>
          <div className="mt-4">
            <SettingsImageField
              label="Project Image URL"
              value={form.image}
              onChange={(url) => updateField("image", url)}
            />
          </div>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-medium">Long-form content is not part of this form.</p>
          <p className="mt-1">
            The detailed body (project sections, spec table, gallery, related
            links) lives in <code className="font-mono">src/data/case-details.json</code>
            and is overlaid on the database row at render time. Until an entry is
            added there for this slug, the page renders with only the fields
            above.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="h-4 w-4" /> {saving ? "Saving..." : "Create Case Study"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/admin/cases")}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
