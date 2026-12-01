"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, Save, X, Plus, Search } from "lucide-react";
import FormField from "@/components/admin/FormField";
import SettingsImageField from "@/components/admin/SettingsImageField";
import { showToast } from "@/components/admin/Toast";
import { adminErrorMessage, adminPost, adminPut } from "@/lib/admin-client";
import { CASE_SECTIONS, LINKABLE_SERVICES } from "@/lib/case-sections";

type CaseRow = {
  slug: string;
  title: string;
  client: string;
  client_type?: string;
  industry: string;
  challenge: string;
  solution: string;
  results: string;
  image: string;
  featured: boolean;
  sections?: { heading: string; body: string }[];
  spec_table?: { label: string; value: string }[];
  related_products?: string[];
  related_services?: string[];
  related_cases?: string[];
  process_steps?: string[];
  gallery?: string[];
  word_count?: number;
  meta_description?: string;
  image_width?: number;
  image_height?: number;
  hidden_sections?: string[];
};

export type EditorState = {
  title: string;
  slug: string;
  client: string;
  clientType: string;
  industry: string;
  featured: boolean;
  challenge: string;
  solution: string;
  results: string;
  image: string;
  metaDescription: string;
  wordCount: string;
  imageWidth: string;
  imageHeight: string;
  /** Body per document-backed section, keyed by heading. */
  bodies: Record<string, string>;
  /**
   * Sections whose heading is not one of the seven known ones. They are not
   * editable here, but they are kept so that saving does not drop them.
   */
  extraSections: { heading: string; body: string }[];
  specTable: { label: string; value: string }[];
  relatedProducts: string[];
  relatedServices: string[];
  relatedCases: string[];
  processSteps: string;
  gallery: string;
  /** section id → shown on the page */
  shown: Record<string, boolean>;
};

/** The seven narrative sections, in the order they appear on the page. */
const DOC_SECTIONS = CASE_SECTIONS.filter((s) => s.source === "doc");

const inputClass =
  "block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function countWords(...chunks: string[]): number {
  return chunks
    .join(" ")
    .split(/\s+/)
    .filter((w) => w.trim().length > 0).length;
}

function emptyState(): EditorState {
  const shown: Record<string, boolean> = {};
  for (const s of CASE_SECTIONS) shown[s.id] = true;
  const bodies: Record<string, string> = {};
  for (const s of DOC_SECTIONS) bodies[s.id] = "";
  return {
    title: "",
    slug: "",
    client: "",
    clientType: "",
    industry: "",
    featured: false,
    challenge: "",
    solution: "",
    results: "",
    image: "",
    metaDescription: "",
    wordCount: "",
    imageWidth: "",
    imageHeight: "",
    bodies,
    extraSections: [],
    specTable: [],
    relatedProducts: [],
    relatedServices: [],
    relatedCases: [],
    processSteps: "",
    gallery: "",
    shown,
  };
}

type Props = {
  /** "create" builds a new project, "edit" loads an existing one. */
  mode: "create" | "edit";
  /** The project to edit. Required in edit mode. */
  slug?: string;
  /** Called with the slug once the project exists and has been saved. */
  onSaved?: (slug: string) => void;
  onCancel: () => void;
};

export default function CaseEditor({ mode, slug, onSaved, onCancel }: Props) {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [state, setState] = useState<EditorState | null>(null);
  const [products, setProducts] = useState<{ slug: string; name: string }[]>([]);
  const [cases, setCases] = useState<{ slug: string; title: string }[]>([]);
  const [productQuery, setProductQuery] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        // The link pickers need the product list and the other projects.
        const [productRes, casesRes] = await Promise.all([
          fetch("/api/admin/products"),
          fetch("/api/admin/cases"),
        ]);

        if (productRes.ok) {
          const list = await productRes.json();
          if (!cancelled && Array.isArray(list)) {
            setProducts(
              list
                .map((p: { slug: string; name: string }) => ({
                  slug: p.slug,
                  name: p.name,
                }))
                .filter((p: { slug: string }) => Boolean(p.slug)),
            );
          }
        }

        if (casesRes.ok) {
          const list = await casesRes.json();
          if (!cancelled && Array.isArray(list)) {
            setCases(
              list
                .map((c: { slug: string; title: string }) => ({
                  slug: c.slug,
                  title: c.title,
                }))
                .filter((c: { slug: string }) => Boolean(c.slug)),
            );
          }
        }

        if (mode === "create") {
          if (!cancelled) {
            setState(emptyState());
            setLoading(false);
          }
          return;
        }

        const caseRes = await fetch(`/api/admin/cases/${encodeURIComponent(slug ?? "")}`);
        if (!caseRes.ok) {
          if (!cancelled) {
            setNotFound(true);
            setLoading(false);
          }
          return;
        }

        const data = await caseRes.json();
        const row = data.case as CaseRow;
        const doc = (data.doc?.content ?? {}) as Partial<CaseRow>;

        // The merged view already carries the repository copy of the body, so
        // a case that has never been edited opens with everything filled in.
        const sections = row.sections ?? [];
        const bodies: Record<string, string> = {};
        for (const s of DOC_SECTIONS) {
          const hit = sections.find((x) => x.heading.trim() === s.label);
          bodies[s.id] = hit?.body ?? "";
        }
        const knownHeadings = new Set(DOC_SECTIONS.map((s) => s.label));
        const extraSections = sections.filter(
          (x) => !knownHeadings.has(x.heading.trim()),
        );

        const hidden = new Set(doc.hidden_sections ?? row.hidden_sections ?? []);
        const shown: Record<string, boolean> = {};
        for (const s of CASE_SECTIONS) shown[s.id] = !hidden.has(s.id);

        if (!cancelled) {
          setState({
            title: row.title ?? "",
            slug: row.slug ?? "",
            client: row.client ?? "",
            clientType: row.client_type ?? "",
            industry: row.industry ?? "",
            featured: Boolean(row.featured),
            challenge: row.challenge ?? "",
            solution: row.solution ?? "",
            results: row.results ?? "",
            image: row.image ?? "",
            metaDescription: row.meta_description ?? "",
            wordCount: String(row.word_count ?? ""),
            imageWidth: String(row.image_width ?? ""),
            imageHeight: String(row.image_height ?? ""),
            bodies,
            extraSections,
            specTable: row.spec_table ?? [],
            relatedProducts: row.related_products ?? [],
            relatedServices: row.related_services ?? [],
            relatedCases: row.related_cases ?? [],
            processSteps: (row.process_steps ?? []).join("\n"),
            gallery: (row.gallery ?? []).join("\n"),
            shown,
          });
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          showToast("Failed to load the project", "error");
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [slug, mode]);

  const update = useCallback((patch: Partial<EditorState>) => {
    setState((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const toggle = useCallback((id: string, on: boolean) => {
    setState((prev) =>
      prev ? { ...prev, shown: { ...prev.shown, [id]: on } } : prev,
    );
  }, []);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q),
    );
  }, [products, productQuery]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  if (notFound || !state) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
        <p className="text-sm text-gray-600">
          No project with the slug “{slug}”.
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="mt-4 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Back to projects
        </button>
      </div>
    );
  }

  /** The row fields and the document fields, as the API expects them. */
  function buildPayload(s: EditorState) {
    // Rebuild the sections array in the canonical order. Sections whose
    // heading is not one of the seven known ones are kept as they were.
    const sections = [
      ...DOC_SECTIONS.map((d) => ({
        heading: d.label,
        body: s.bodies[d.id] ?? "",
      })),
      ...s.extraSections,
    ];

    return {
      title: s.title,
      client: s.client,
      client_type: s.clientType,
      industry: s.industry,
      featured: s.featured,
      challenge: s.challenge,
      solution: s.solution,
      results: s.results,
      image: s.image,
      meta_description: s.metaDescription,
      word_count: s.wordCount === "" ? undefined : Number(s.wordCount),
      image_width: s.imageWidth === "" ? undefined : Number(s.imageWidth),
      image_height: s.imageHeight === "" ? undefined : Number(s.imageHeight),
      sections,
      spec_table: s.specTable,
      related_products: s.relatedProducts,
      related_services: s.relatedServices,
      related_cases: s.relatedCases,
      process_steps: s.processSteps
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean),
      gallery: s.gallery
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean),
      hidden_sections: Object.entries(s.shown)
        .filter(([, on]) => !on)
        .map(([id]) => id),
    };
  }

  async function handleSave() {
    if (!state) return;
    if (!state.title.trim()) {
      showToast("Title is required", "error");
      return;
    }

    setSaving(true);
    try {
      const payload = buildPayload(state);

      if (mode === "create") {
        // One request: the row and the whole body are written together, so a
        // new project can never end up with a row but no content.
        const created = await adminPost<{ slug: string; warnings?: string[] }>(
          "/api/admin/cases",
          { ...payload, slug: state.slug },
        );
        if (created?.warnings?.length) {
          for (const w of created.warnings) showToast(w, "error");
        }
        showToast("Project created");
        const targetSlug = created?.slug || state.slug;
        if (onSaved) {
          onSaved(targetSlug);
        } else {
          router.push(`/admin/cases/${targetSlug}`);
        }
      } else {
        const res = await adminPut<{ warnings?: string[] }>(
          `/api/admin/cases/${encodeURIComponent(slug ?? "")}`,
          payload,
        );

        if (res?.warnings?.length) {
          for (const w of res.warnings) showToast(w, "error");
          showToast("Saved, with warnings", "error");
        } else {
          showToast("Project saved");
        }
      }
    } catch (e) {
      showToast(adminErrorMessage(e), "error");
    } finally {
      setSaving(false);
    }
  }

  function recalcWordCount() {
    if (!state) return;
    const total = countWords(
      state.challenge,
      state.solution,
      state.results,
      ...DOC_SECTIONS.map((s) => state.bodies[s.id] ?? ""),
      ...state.specTable.map((r) => `${r.label} ${r.value}`),
      state.processSteps,
    );
    update({ wordCount: String(total) });
  }

  function toggleInList(list: string[], value: string): string[] {
    return list.includes(value)
      ? list.filter((x) => x !== value)
      : [...list, value];
  }

  const sectionCard = "rounded-xl bg-white shadow-sm border border-gray-200 p-6";
  const isCreate = mode === "create";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        handleSave();
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to projects
          </button>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">
            {isCreate ? "New project" : state.title || "Untitled project"}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {isCreate
              ? "The page will be published at /en/projects/"
              : "Every section can be switched on or off. The link sections write real internal links into the page."}
            {isCreate && (
              <span className="ml-1 font-mono text-gray-600">
                {state.slug || "{slug}"}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!isCreate && (
            <a
              href={`/en/projects/${slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <ExternalLink className="h-4 w-4" /> View page
            </a>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="h-4 w-4" />
            {saving
              ? "Saving..."
              : isCreate
                ? "Create project"
                : "Save"}
          </button>
        </div>
      </div>

      {/* ── project info ─────────────────────────────────────────────── */}
      <div className={`${sectionCard} mt-8 space-y-6`}>
        <h2 className="text-lg font-semibold text-gray-900">Project info</h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <FormField label="Title">
            <input
              type="text"
              value={state.title}
              onChange={(e) => {
                const title = e.target.value;
                // Keep the slug in sync with the title until the admin edits
                // it by hand.
                const patch: Partial<EditorState> = { title };
                if (isCreate && !slugTouched) patch.slug = slugify(title);
                update(patch);
              }}
              className={inputClass}
              placeholder="Museum-Grade Exhibition Vitrines for a National Museum"
            />
          </FormField>
          <FormField label="Slug (the URL of the page)">
            <input
              type="text"
              value={isCreate ? state.slug : (slug ?? "")}
              onChange={(e) => {
                setSlugTouched(true);
                update({ slug: slugify(e.target.value) });
              }}
              readOnly={!isCreate}
              className={`${inputClass}${isCreate ? "" : " bg-gray-50 text-gray-500"}`}
              placeholder="auto-generated from the title"
            />
          </FormField>
          <FormField label="Client">
            <input
              type="text"
              value={state.client}
              onChange={(e) => update({ client: e.target.value })}
              className={inputClass}
              placeholder="National Heritage Museum"
            />
          </FormField>
          <FormField label="Industry">
            <input
              type="text"
              value={state.industry}
              onChange={(e) => update({ industry: e.target.value })}
              className={inputClass}
              placeholder="Museum & Culture"
            />
          </FormField>
          <FormField label="Meta description (110–160 characters)">
            <textarea
              rows={3}
              value={state.metaDescription}
              onChange={(e) => update({ metaDescription: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <div className="space-y-6">
            <SettingsImageField
              label="Hero image"
              value={state.image}
              onChange={(url) => update({ image: url })}
            />
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={state.featured}
                onChange={(e) => update({ featured: e.target.checked })}
                className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700">
                Show on the projects overview
              </span>
            </label>
          </div>
        </div>
        <p className="text-xs text-gray-400">
          The hero image is stored separately from the body. Clearing it falls
          back to the image shipped with the repository.
        </p>
      </div>

      {/* ── the fourteen sections ────────────────────────────────────── */}
      <h2 className="mt-10 text-lg font-semibold text-gray-900">
        Page sections
      </h2>
      <p className="mt-1 text-sm text-gray-500">
        A section that is switched off is not rendered on the public page.
      </p>

      <div className="mt-4 space-y-4">
        {CASE_SECTIONS.map((section) => {
          const on = state.shown[section.id] ?? true;
          return (
            <section key={section.id} className={sectionCard}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                <div>
                  <h3 className="text-base font-semibold text-gray-900">
                    {section.label}
                  </h3>
                  <p className="mt-0.5 text-xs text-gray-500">{section.hint}</p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={(e) => toggle(section.id, e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-700">
                    {on ? "Included" : "Excluded"}
                  </span>
                </label>
              </div>

              <div
                className={
                  on ? "mt-5 space-y-5" : "mt-5 space-y-5 opacity-50"
                }
              >
                {section.id === "project-overview" && (
                  <>
                    <FormField label="Client type (anonymised)">
                      <input
                        type="text"
                        value={state.clientType}
                        onChange={(e) => update({ clientType: e.target.value })}
                        placeholder="National museum"
                        className={inputClass}
                      />
                    </FormField>
                    <FormField label="Challenge">
                      <textarea
                        rows={6}
                        value={state.challenge}
                        onChange={(e) => update({ challenge: e.target.value })}
                        className={inputClass}
                      />
                    </FormField>
                  </>
                )}

                {section.id === "solution" && (
                  <FormField label="Solution">
                    <textarea
                      rows={6}
                      value={state.solution}
                      onChange={(e) => update({ solution: e.target.value })}
                      className={inputClass}
                    />
                  </FormField>
                )}

                {section.id === "results" && (
                  <FormField label="Results">
                    <textarea
                      rows={6}
                      value={state.results}
                      onChange={(e) => update({ results: e.target.value })}
                      className={inputClass}
                    />
                  </FormField>
                )}

                {section.source === "doc" && (
                  <FormField label={`${section.label} — body`}>
                    <textarea
                      rows={8}
                      value={state.bodies[section.id] ?? ""}
                      onChange={(e) =>
                        update({
                          bodies: {
                            ...state.bodies,
                            [section.id]: e.target.value,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </FormField>
                )}

                {section.id === "manufacturing-parameters" && (
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">
                        Parameter table
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          update({
                            specTable: [
                              ...state.specTable,
                              { label: "", value: "" },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                      >
                        <Plus className="h-3 w-3" /> Add row
                      </button>
                    </div>
                    <div className="space-y-2">
                      {state.specTable.map((row, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) => {
                              const next = [...state.specTable];
                              next[i] = { ...next[i], label: e.target.value };
                              update({ specTable: next });
                            }}
                            placeholder="Material"
                            className="block w-1/3 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                          />
                          <input
                            type="text"
                            value={row.value}
                            onChange={(e) => {
                              const next = [...state.specTable];
                              next[i] = { ...next[i], value: e.target.value };
                              update({ specTable: next });
                            }}
                            placeholder="Optically-clear cast acrylic (PMMA)"
                            className="block w-2/3 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              update({
                                specTable: state.specTable.filter(
                                  (_, j) => j !== i,
                                ),
                              })
                            }
                            className="shrink-0 text-xs text-red-500 hover:underline"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                      {state.specTable.length === 0 && (
                        <p className="text-xs text-gray-400">
                          No parameters. The section is hidden when the table is
                          empty.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {section.id === "products-used" && (
                  <div>
                    <p className="mb-2 text-xs text-gray-500">
                      Each selected product becomes a link to
                      <code className="mx-1 rounded bg-gray-100 px-1 py-0.5">
                        /en/products/{"{slug}"}
                      </code>
                      on the page.
                    </p>
                    <div className="relative mb-3">
                      <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                      <input
                        type="text"
                        value={productQuery}
                        onChange={(e) => setProductQuery(e.target.value)}
                        placeholder="Search products by name or slug"
                        className={`${inputClass} pl-9`}
                      />
                    </div>
                    <div className="max-h-72 overflow-y-auto rounded-lg border border-gray-200">
                      {filteredProducts.map((p) => {
                        const checked = state.relatedProducts.includes(p.slug);
                        return (
                          <label
                            key={p.slug}
                            className="flex cursor-pointer items-start gap-3 border-b border-gray-100 px-3 py-2 last:border-b-0 hover:bg-gray-50"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                update({
                                  relatedProducts: toggleInList(
                                    state.relatedProducts,
                                    p.slug,
                                  ),
                                })
                              }
                              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm text-gray-800">
                                {p.name}
                              </span>
                              <span className="block truncate font-mono text-xs text-gray-400">
                                /en/products/{p.slug}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                      {filteredProducts.length === 0 && (
                        <p className="px-3 py-4 text-xs text-gray-400">
                          No product matches “{productQuery}”.
                        </p>
                      )}
                    </div>
                    {state.relatedProducts.length > 0 && (
                      <p className="mt-2 text-xs text-gray-500">
                        {state.relatedProducts.length} link
                        {state.relatedProducts.length === 1 ? "" : "s"} selected.
                      </p>
                    )}
                  </div>
                )}

                {section.id === "processes-applied" && (
                  <div>
                    <p className="mb-2 text-xs text-gray-500">
                      Only services that have a page of their own can be
                      linked. Each selection becomes a link to
                      <code className="mx-1 rounded bg-gray-100 px-1 py-0.5">
                        /en/services/{"{slug}"}
                      </code>
                      .
                    </p>
                    <div className="rounded-lg border border-gray-200">
                      {LINKABLE_SERVICES.map((s) => {
                        const checked = state.relatedServices.includes(s.slug);
                        return (
                          <label
                            key={s.slug}
                            className="flex cursor-pointer items-start gap-3 border-b border-gray-100 px-3 py-2 last:border-b-0 hover:bg-gray-50"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                update({
                                  relatedServices: toggleInList(
                                    state.relatedServices,
                                    s.slug,
                                  ),
                                })
                              }
                              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm text-gray-800">
                                {s.label}
                              </span>
                              <span className="block font-mono text-xs text-gray-400">
                                /en/services/{s.slug}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {section.id === "related-projects" && (
                  <div>
                    <p className="mb-2 text-xs text-gray-500">
                      Each selection becomes a link to
                      <code className="mx-1 rounded bg-gray-100 px-1 py-0.5">
                        /en/projects/{"{slug}"}
                      </code>
                      . A project cannot link to itself.
                    </p>
                    <div className="max-h-72 overflow-y-auto rounded-lg border border-gray-200">
                      {cases
                        .filter((c) => c.slug !== slug)
                        .map((c) => {
                          const checked = state.relatedCases.includes(c.slug);
                          return (
                            <label
                              key={c.slug}
                              className="flex cursor-pointer items-start gap-3 border-b border-gray-100 px-3 py-2 last:border-b-0 hover:bg-gray-50"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  update({
                                    relatedCases: toggleInList(
                                      state.relatedCases,
                                      c.slug,
                                    ),
                                  })
                                }
                                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm text-gray-800">
                                  {c.title}
                                </span>
                                <span className="block truncate font-mono text-xs text-gray-400">
                                  /en/projects/{c.slug}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* ── extras ───────────────────────────────────────────────────── */}
      <div className={`${sectionCard} mt-6 space-y-6`}>
        <h2 className="text-lg font-semibold text-gray-900">
          Sidebar and metadata
        </h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <FormField label="Manufacturing process (one step per line)">
            <textarea
              rows={8}
              value={state.processSteps}
              onChange={(e) => update({ processSteps: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <FormField label="Gallery images (one URL per line)">
            <textarea
              rows={8}
              value={state.gallery}
              onChange={(e) => update({ gallery: e.target.value })}
              className={inputClass}
            />
          </FormField>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <FormField label="Word count">
            <div className="flex gap-2">
              <input
                type="number"
                value={state.wordCount}
                onChange={(e) => update({ wordCount: e.target.value })}
                className={inputClass}
              />
              <button
                type="button"
                onClick={recalcWordCount}
                className="shrink-0 rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Recalculate
              </button>
            </div>
          </FormField>
          <FormField label="Image width (px)">
            <input
              type="number"
              value={state.imageWidth}
              onChange={(e) => update({ imageWidth: e.target.value })}
              className={inputClass}
            />
          </FormField>
          <FormField label="Image height (px)">
            <input
              type="number"
              value={state.imageHeight}
              onChange={(e) => update({ imageHeight: e.target.value })}
              className={inputClass}
            />
          </FormField>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : isCreate ? "Create project" : "Save"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
