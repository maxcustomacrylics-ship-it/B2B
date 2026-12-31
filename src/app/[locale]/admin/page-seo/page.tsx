"use client";

import { useEffect, useMemo, useState } from "react";
import { showToast } from "@/components/admin/Toast";
import { Save, RotateCcw, Search, CheckCircle2, AlertTriangle } from "lucide-react";
import catalog from "@/data/page-seo-catalog.json";

type PageSeoFields = {
  seoTitle: string;
  metaDescription: string;
  h1: string;
  firstParagraph: string;
};
type PageSeoMap = Record<string, Partial<PageSeoFields>>;

type CatalogRow = {
  type: string;
  path: string;
  seoTitle: string;
  metaDescription: string;
  h1: string;
  firstParagraph: string;
};

const PAGES: CatalogRow[] = (catalog as CatalogRow[]).map((p) => ({
  ...p,
  seoTitle: p.seoTitle.replace(/\s*\|\s*Max Custom Acrylics\s*$/i, ""),
}));
const EMPTY: PageSeoFields = { seoTitle: "", metaDescription: "", h1: "", firstParagraph: "" };

const FIELD_META: {
  key: keyof PageSeoFields;
  label: string;
  hint: string;
  multiline: boolean;
}[] = [
  { key: "seoTitle", label: "SEO Title", hint: "Target 50–60 chars (brand suffix is added automatically)", multiline: false },
  { key: "metaDescription", label: "Meta Description", hint: "Target 140–160 chars", multiline: true },
  { key: "h1", label: "H1", hint: "Visible main heading on the page", multiline: false },
  { key: "firstParagraph", label: "First Paragraph", hint: "First visible paragraph after H1", multiline: true },
];

export default function AdminPageSeo() {
  const [overrides, setOverrides] = useState<PageSeoMap>({});
  const [selected, setSelected] = useState<string>(PAGES[0]?.path || "");
  const [form, setForm] = useState<PageSeoFields>(EMPTY);
  const [typeFilter, setTypeFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [onlyOverridden, setOnlyOverridden] = useState(false);
  const [extraPaths, setExtraPaths] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const allPages = useMemo<CatalogRow[]>(
    () => [
      ...PAGES,
      ...extraPaths.map((path) => ({
        type: "Custom", path, seoTitle: "", metaDescription: "", h1: "", firstParagraph: "",
      })),
    ],
    [extraPaths],
  );
  const types = useMemo(() => ["All", ...Array.from(new Set(allPages.map((p) => p.type)))], [allPages]);

  useEffect(() => {
    fetch("/api/admin/page-seo")
      .then((r) => r.json())
      .then((d) => {
        const ov = d.overrides || {};
        setOverrides(ov);
        const known = new Set(PAGES.map((p) => p.path));
        setExtraPaths(Object.keys(ov).filter((p) => !known.has(p)));
      })
      .catch(() => showToast("Failed to load overrides", "error"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const ov = overrides[selected] || {};
    setForm({
      seoTitle: ov.seoTitle || "",
      metaDescription: ov.metaDescription || "",
      h1: ov.h1 || "",
      firstParagraph: ov.firstParagraph || "",
    });
  }, [selected, overrides]);

  const page = allPages.find((p) => p.path === selected) || allPages[0];
  const filtered = useMemo(
    () =>
      allPages.filter((p) => {
        if (typeFilter !== "All" && p.type !== typeFilter) return false;
        if (onlyOverridden && !overrides[p.path]) return false;
        if (query && !`${p.path} ${p.seoTitle} ${p.h1}`.toLowerCase().includes(query.toLowerCase())) return false;
        return true;
      }),
    [typeFilter, query, onlyOverridden, overrides],
  );

  const isOverridden = Boolean(overrides[selected]);
  const touched = FIELD_META.some((f) => form[f.key].trim() !== "");

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/page-seo", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: selected, fields: form }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setOverrides(d.overrides || {});
        showToast("Saved — changes are live on the next page load");
      } else showToast(d.error || "Save failed", "error");
    } catch (e: any) {
      showToast(e.message || "Save failed", "error");
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/page-seo?path=${encodeURIComponent(selected)}`, {
        method: "DELETE",
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setOverrides(d.overrides || {});
        setForm(EMPTY);
        showToast("Restored to template defaults");
      } else showToast(d.error || "Reset failed", "error");
    } catch (e: any) {
      showToast(e.message || "Reset failed", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Page SEO Editor</h1>
          <p className="mt-1 text-sm text-gray-500">
            Override SEO Title, Meta Description, H1 and first paragraph for any of the {allPages.length} pages.
            Leave a field blank to use the current template default.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">
          <CheckCircle2 className="h-4 w-4" />
          {Object.keys(overrides).length} page(s) overridden
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Page picker */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 flex flex-col max-h-[78vh]">
          <div className="space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search URL or title..."
                className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              {types.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <label className="flex items-center gap-2 text-xs text-gray-600">
              <input type="checkbox" checked={onlyOverridden} onChange={(e) => setOnlyOverridden(e.target.checked)} />
              Show overridden only
            </label>
          </div>
          <div className="mt-3 flex-1 overflow-y-auto divide-y divide-gray-100">
            {filtered.map((p) => (
              <button
                key={p.path}
                onClick={() => setSelected(p.path)}
                className={`w-full text-left px-2 py-2.5 rounded-lg transition-colors ${
                  p.path === selected ? "bg-blue-50" : "hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-blue-700 truncate">{p.path}</span>
                  {overrides[p.path] && (
                    <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">Custom</span>
                  )}
                </div>
                <div className="mt-0.5 text-xs text-gray-500 truncate">{p.h1}</div>
              </button>
            ))}
            {filtered.length === 0 && <p className="py-6 text-center text-xs text-gray-400">No matching pages</p>}
          </div>
        </div>

        {/* Editor */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-4">
            <div>
              <div className="text-xs text-gray-400">{page.type}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900">{page.path}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={reset}
                disabled={saving || !isOverridden}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                <RotateCcw className="h-4 w-4" /> Restore default
              </button>
              <button
                onClick={save}
                disabled={saving || !touched}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a3a5c] disabled:opacity-40"
              >
                <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>

          {loading && <p className="text-sm text-gray-400">Loading overrides...</p>}

          {FIELD_META.map((f) => {
            const value = form[f.key];
            const defaultValue = page[f.key];
            const count = value.trim() ? value.trim().length : defaultValue.length;
            const wordCount = (value.trim() ? value.trim() : defaultValue).split(/\s+/).filter(Boolean).length;
            const warning =
              f.key === "seoTitle" && count > 60
                ? "Long — Google may truncate"
                : f.key === "metaDescription" && count > 160
                  ? "Long — Google may truncate"
                  : f.key === "firstParagraph" && wordCount > 45
                    ? "Long first paragraph"
                    : "";
            return (
              <div key={f.key}>
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-gray-800">
                    {f.label}
                    {value.trim() && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">Custom</span>}
                  </label>
                  <span className={`text-xs ${warning ? "text-amber-600" : "text-gray-400"}`}>
                    {f.key === "firstParagraph" ? `${wordCount} words` : `${count} chars`}
                    {warning && ` · ${warning}`}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-gray-400">{f.hint}</p>
                {f.multiline ? (
                  <textarea
                    rows={f.key === "firstParagraph" ? 4 : 3}
                    value={value}
                    onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                    placeholder={defaultValue}
                    className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm leading-relaxed focus:border-blue-500 focus:outline-none"
                  />
                ) : (
                  <input
                    value={value}
                    onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                    placeholder={defaultValue}
                    className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                )}
                <details className="mt-1">
                  <summary className="cursor-pointer text-[11px] text-gray-400 hover:text-gray-600">Current default</summary>
                  <p className="mt-1 rounded bg-gray-50 p-2 text-xs text-gray-600 leading-relaxed">{defaultValue || "(empty)"}</p>
                </details>
              </div>
            );
          })}

          <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Changing SEO Title or H1 affects keyword ownership. Check the keyword map before editing
              to avoid two pages competing for the same primary keyword.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
