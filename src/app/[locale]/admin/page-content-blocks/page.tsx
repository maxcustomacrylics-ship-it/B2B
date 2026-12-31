"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { showToast } from "@/components/admin/Toast";
import {
  Save,
  RotateCcw,
  Search,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Lock,
  Download,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import catalog from "@/data/page-seo-catalog.json";

type Block = { level: "h2" | "h3"; heading: string; body: string };
type CatalogRow = { type: string; path: string; seoTitle: string; h1: string };

const PAGES: CatalogRow[] = catalog as CatalogRow[];

export default function AdminContentBlocks() {
  const [overrides, setOverrides] = useState<Record<string, Block[]>>({});
  const [selected, setSelected] = useState<string>(PAGES[0]?.path || "");
  const [defaultBlocks, setDefaultBlocks] = useState<Block[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [typeFilter, setTypeFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [onlyOverridden, setOnlyOverridden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const types = useMemo(() => ["All", ...Array.from(new Set(PAGES.map((p) => p.type)))], []);
  const filtered = useMemo(
    () =>
      PAGES.filter((p) => {
        if (typeFilter !== "All" && p.type !== typeFilter) return false;
        if (onlyOverridden && !overrides[p.path]) return false;
        if (query && !`${p.path} ${p.h1} ${p.seoTitle}`.toLowerCase().includes(query.toLowerCase())) return false;
        return true;
      }),
    [typeFilter, query, onlyOverridden, overrides],
  );

  const page = PAGES.find((p) => p.path === selected) || PAGES[0];
  const hasOverride = Boolean(overrides[selected]);
  const hasH2 = blocks.some((b) => b.level === "h2");

  useEffect(() => {
    fetch("/api/admin/page-content-blocks")
      .then((r) => r.json())
      .then((d) => setOverrides(d.overrides || {}))
      .catch(() => showToast("Failed to load content blocks", "error"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/admin/page-content-blocks?path=${encodeURIComponent(selected)}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        setDefaultBlocks(d.defaultBlocks || []);
        setBlocks(d.override || []);
        setDirty(false);
      })
      .catch(() => showToast("Failed to load page blocks", "error"))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  function update(index: number, patch: Partial<Block>) {
    setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, ...patch } : b)));
    setDirty(true);
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    // Hierarchy lock: an H3 cannot be first, and an H2 after an H3 is allowed
    if (next[0].level === "h3") return;
    setBlocks(next);
    setDirty(true);
  }

  function addBlock(level: "h2" | "h3") {
    if (level === "h3" && !hasH2) {
      showToast("Add an H2 section first — heading levels are locked", "error");
      return;
    }
    setBlocks((prev) => [...prev, { level, heading: "", body: "" }]);
    setDirty(true);
  }

  async function save() {
    if (blocks.some((b) => !b.heading.trim())) {
      showToast("Every block needs a heading", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/page-content-blocks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: selected, blocks }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setOverrides(d.overrides || {});
        setDirty(false);
        showToast("Saved — H2/H3 blocks are live on the next page load");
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
      const res = await fetch(`/api/admin/page-content-blocks?path=${encodeURIComponent(selected)}`, {
        method: "DELETE",
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setOverrides(d.overrides || {});
        setBlocks([]);
        setDirty(false);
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
          <h1 className="text-2xl font-bold text-gray-900">Content Blocks Editor</h1>
          <p className="mt-1 text-sm text-gray-500">
            Edit H2/H3 headings and the copy beneath them. Heading levels are locked by the template
            (H1 and H4+ are not allowed). Leave a page empty to keep its template default.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/en/admin/page-seo"
            className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            Page SEO Editor
          </Link>
          <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">
            <CheckCircle2 className="h-4 w-4" />
            {Object.keys(overrides).length} page(s) overridden
          </div>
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
              <div className="text-xs text-gray-400">{page?.type}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-gray-900">{selected}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={reset}
                disabled={saving || !hasOverride}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                <RotateCcw className="h-4 w-4" /> Restore default
              </button>
              <button
                onClick={save}
                disabled={saving || (!dirty && blocks.length === 0)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2744] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a3a5c] disabled:opacity-40"
              >
                <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => addBlock("h2")}
              className="inline-flex items-center gap-1 rounded-lg border border-[#0F2744] px-3 py-1.5 text-xs font-semibold text-[#0F2744] hover:bg-blue-50"
            >
              <Plus className="h-3.5 w-3.5" /> Add H2 section
            </button>
            <button
              onClick={() => addBlock("h3")}
              disabled={!hasH2}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" /> Add H3 subsection
            </button>
            <button
              onClick={() => {
                setBlocks(defaultBlocks.map((b) => ({ ...b })));
                setDirty(true);
                showToast(`Loaded ${defaultBlocks.length} default sections into the editor`);
              }}
              disabled={defaultBlocks.length === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> Load default outline ({defaultBlocks.length})
            </button>
            <span className="inline-flex items-center gap-1 text-[11px] text-gray-400">
              <Lock className="h-3 w-3" /> H2 / H3 locked by template
            </span>
          </div>

          {loading ? (
            <p className="text-sm text-gray-400">Loading blocks...</p>
          ) : blocks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
              <p className="text-sm font-medium text-gray-700">Using template default</p>
              <p className="mt-1 text-xs text-gray-500">
                Add H2/H3 sections above, or click &ldquo;Load default outline&rdquo; to start from the current page copy.
              </p>
              {defaultBlocks.length > 0 && (
                <details className="mt-4 text-left">
                  <summary className="cursor-pointer text-xs font-medium text-blue-700">
                    Preview current default sections ({defaultBlocks.length})
                  </summary>
                  <div className="mt-2 space-y-2 max-h-72 overflow-y-auto rounded bg-white p-3 border border-gray-200">
                    {defaultBlocks.map((b, i) => (
                      <div key={i} className="text-xs border-b border-gray-100 pb-2 last:border-0">
                        <span className="mr-2 rounded bg-gray-100 px-1.5 py-0.5 font-mono font-semibold text-gray-600">
                          {b.level.toUpperCase()}
                        </span>
                        <span className="font-semibold text-gray-800">{b.heading}</span>
                        {b.body && <p className="mt-1 text-gray-500 line-clamp-2">{b.body}</p>}
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {blocks.map((block, index) => (
                <div key={index} className="rounded-lg border border-gray-200 bg-gray-50/60 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold ${
                          block.level === "h2"
                            ? "bg-[#0F2744] text-white"
                            : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {block.level.toUpperCase()}
                      </span>
                      <span className="text-[11px] text-gray-400">Level locked</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => move(index, -1)} disabled={index === 0} title="Move up" className="rounded p-1 text-gray-500 hover:bg-gray-200 disabled:opacity-30">
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => move(index, 1)} disabled={index === blocks.length - 1} title="Move down" className="rounded p-1 text-gray-500 hover:bg-gray-200 disabled:opacity-30">
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => { setBlocks((prev) => prev.filter((_, i) => i !== index)); setDirty(true); }} title="Delete block" className="rounded p-1 text-red-600 hover:bg-red-50">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    value={block.heading}
                    onChange={(e) => update(index, { heading: e.target.value })}
                    placeholder={`${block.level.toUpperCase()} heading`}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold focus:border-blue-500 focus:outline-none"
                  />
                  <textarea
                    rows={5}
                    value={block.body}
                    onChange={(e) => update(index, { body: e.target.value })}
                    placeholder="Body copy. Supports [anchor](/en/...) links, **bold** and - bullet lines. Blank lines separate paragraphs."
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm leading-relaxed focus:border-blue-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Overriding the body region replaces the template&apos;s H2/H3 sections on this page
              (product grids, specs tables, enquiry forms and the quote CTA stay untouched).
              Keep each page&apos;s primary keyword unique to avoid competing with other pages.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
