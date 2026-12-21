"use client";

/**
 * Unified blog editor used by both /admin/blogs/new and /admin/blogs/[slug].
 *
 * One form, one set of behaviours — the two pages are thin wrappers so edits
 * only ever land in one place. Features:
 *   - Live preview rendered by the SAME BlogContentRenderer as the public page
 *   - SEO panel: word count, title/description length, editable slug,
 *     target keyword + internal link count
 *   - One-click image marker insertion at the caret
 *   - FAQ editor with reorder/remove
 */

import { useEffect, useRef, useState } from "react";
import FormField from "@/components/admin/FormField";
import ImageUploader from "@/components/admin/ImageUploader";
import BlogContentRenderer from "@/components/blog/BlogContentRenderer";
import type { BlogPost } from "@/lib/types";
import { useLocalDraft, readDraft, clearDraft, type SavedDraft } from "@/lib/use-local-draft";
import { Save, X, Eye, EyeOff, Link2, ImagePlus, Check, AlertTriangle, RotateCcw, Trash2, Clock } from "lucide-react";

export type BlogFormState = {
  title: string;
  slug: string;
  category: string;
  author: string;
  excerpt: string;
  content: string;
  images: string[];
  faq: { question: string; answer: string }[];
  date?: string;
};

type Props = {
  mode: "new" | "edit";
  initial?: BlogPost;
  saving: boolean;
  /** Unique key for this editor's local draft ("new" or the post's slug). */
  draftKey: string;
  onSubmit: (form: BlogFormState) => void;
  onCancel: () => void;
};

const CATEGORIES = ["Material Hub", "Manufacturing Hub", "Application Hub", "Buying Guide", "Design Hub", "Case Studies", "FAQs"];

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function countWords(text: string): number {
  const cleaned = text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // link → anchor text
    .replace(/[#*|`>\[\](){}]/g, " ") // markdown punctuation
    .replace(/\{\{image:?\d+\}\}/g, " "); // image markers
  const matches = cleaned.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
  return matches ? matches.length : 0;
}

function Metric({ label, value, ok, hint }: { label: string; value: string; ok: boolean; hint?: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className={`mt-0.5 ${ok ? "text-green-600" : "text-amber-600"}`}>
        {ok ? <Check className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
      </span>
      <div>
        <div className="text-xs text-gray-600">
          <span className="font-medium text-gray-800">{label}:</span> {value}
        </div>
        {hint && <div className="text-[11px] text-gray-400">{hint}</div>}
      </div>
    </div>
  );
}

export default function BlogEditor({ mode, initial, saving, draftKey, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<BlogFormState>({
    title: initial?.title || "",
    slug: initial?.slug || "",
    category: initial?.category || "",
    author: initial?.author || "",
    excerpt: initial?.excerpt || "",
    content: initial?.content || "",
    images: initial?.images || [],
    faq: initial?.faq || [],
    date: initial?.date,
  });
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [showPreview, setShowPreview] = useState(true);
  const [previewTab, setPreviewTab] = useState<"article" | "meta">("article");
  const contentRef = useRef<HTMLTextAreaElement>(null);

  // ── Local draft auto-save ──
  // A pending draft is one found on mount that differs from what we just
  // loaded from the server. Offer to restore it; never apply silently.
  const [pendingDraft, setPendingDraft] = useState<SavedDraft<BlogFormState> | null>(null);
  const [draftChecked, setDraftChecked] = useState(false);

  useEffect(() => {
    const saved = readDraft<BlogFormState>(draftKey);
    if (saved) {
      const cur = {
        title: initial?.title || "",
        content: initial?.content || "",
      };
      // Only prompt when the draft carries writing the current form lacks.
      if (saved.form?.title !== cur.title || saved.form?.content !== cur.content) {
        setPendingDraft(saved);
      }
    }
    setDraftChecked(true);
  }, [draftKey, initial]);

  const { savedAt, status } = useLocalDraft<BlogFormState>(draftKey, form, draftChecked && !pendingDraft);

  function restoreDraft() {
    if (!pendingDraft) return;
    setForm(pendingDraft.form);
    setPendingDraft(null);
  }

  function discardDraft() {
    clearDraft(draftKey);
    setPendingDraft(null);
  }

  function updateField<K extends keyof BlogFormState>(field: K, value: BlogFormState[K]) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleTitleChange(value: string) {
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: slugTouched ? prev.slug : slugify(value),
    }));
  }

  function insertAtCaret(text: string) {
    const el = contentRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = form.content.slice(0, start) + text + form.content.slice(end);
    updateField("content", next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + text.length;
      el.setSelectionRange(pos, pos);
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit(form);
  }

  // SEO metrics
  const words = countWords(form.content);
  const titleLen = form.title.length;
  const descLen = form.excerpt.length;
  const slug = form.slug || slugify(form.title);
  const internalLinks = (form.content.match(/\]\(\/(?!\/)/g) || []).length;
  const faqCount = form.faq.filter((f) => f.question.trim() && f.answer.trim()).length;

  return (
    <form onSubmit={handleSubmit}>
      {/* ── Draft restore prompt ── */}
      {pendingDraft && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-amber-900">
            <RotateCcw className="h-4 w-4 shrink-0" />
            <span>
              <span className="font-medium">Unsaved draft found</span>
              {" — saved "}
              {new Date(pendingDraft.savedAt).toLocaleString()}
              . Restore it to continue where you left off?
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={restoreDraft}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700"
            >
              <RotateCcw className="h-3 w-3" /> Restore draft
            </button>
            <button
              type="button"
              onClick={discardDraft}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
            >
              <Trash2 className="h-3 w-3" /> Discard
            </button>
          </div>
        </div>
      )}

      {/* ── Auto-save status ── */}
      <div className="mb-4 flex items-center justify-end gap-1.5 text-xs text-gray-400">
        {pendingDraft ? (
          <span>Choose restore or discard to start auto-saving</span>
        ) : status === "pending" ? (
          <><Clock className="h-3 w-3" /> Saving draft…</>
        ) : savedAt ? (
          <><Check className="h-3 w-3 text-green-600" /> Draft auto-saved at {new Date(savedAt).toLocaleTimeString()}</>
        ) : (
          <><Check className="h-3 w-3" /> Auto-save on — your work is kept in this browser</>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6">
        {/* ── LEFT: form ── */}
        <div className="rounded-xl bg-white shadow-sm border border-gray-200 p-6 space-y-6">
          <ImageUploader
            images={form.images}
            onChange={(imgs) => updateField("images", imgs)}
            label="Article Images"
            multiple={true}
          />

          <FormField label="Title *">
            <input
              type="text"
              value={form.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder="e.g. Why Acrylic Is the Future of Retail Displays"
              required
            />
          </FormField>

          <FormField label="URL slug">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400 shrink-0">/en/blog/</span>
              <input
                type="text"
                value={slug}
                onChange={(e) => { setSlugTouched(true); updateField("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-")); }}
                className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder="auto-generated-from-title"
              />
              {mode === "new" && (
                <button
                  type="button"
                  onClick={() => { setSlugTouched(false); updateField("slug", slugify(form.title)); }}
                  className="shrink-0 text-xs text-blue-600 hover:underline"
                  title="Regenerate from title"
                >
                  reset
                </button>
              )}
            </div>
            {mode === "edit" && initial && slug !== initial.slug && (
              <p className="mt-1 flex items-center gap-1 text-[11px] text-amber-600">
                <AlertTriangle className="h-3 w-3" />
                Changing the slug on a published post breaks its existing URL. A 301 redirect must be added.
              </p>
            )}
          </FormField>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <FormField label="Category">
              <select
                value={form.category}
                onChange={(e) => updateField("category", e.target.value)}
                className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              >
                <option value="">Select a category</option>
                {CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </FormField>

            <FormField label="Author">
              <input
                type="text"
                value={form.author}
                onChange={(e) => updateField("author", e.target.value)}
                className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder="Author name (defaults to Admin)"
              />
            </FormField>
          </div>

          <FormField label="Meta Description">
            <textarea
              value={form.excerpt}
              onChange={(e) => updateField("excerpt", e.target.value)}
              rows={2}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              placeholder="Brief page description for search engines (120–160 characters recommended)"
            />
          </FormField>

          <FormField label="Content *">
            {/* Insertion toolbar */}
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500">Insert:</span>
              <button type="button" onClick={() => insertAtCaret("\n## Section heading\n")} className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-50">H2</button>
              <button type="button" onClick={() => insertAtCaret("\n### Subheading\n")} className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-50">H3</button>
              <button type="button" onClick={() => insertAtCaret("**bold text**")} className="rounded border border-gray-300 px-2 py-1 text-xs font-bold text-gray-700 hover:bg-gray-50">Bold</button>
              <button type="button" onClick={() => insertAtCaret("- list item\n")} className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-50">List</button>
              <button type="button" onClick={() => insertAtCaret("\n| Column A | Column B |\n|---|---|\n| value | value |\n")} className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-50">Table</button>
              <button type="button" onClick={() => insertAtCaret("[anchor text](/products/acrylic-displays-2)")} className="inline-flex items-center gap-1 rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-50"><Link2 className="h-3 w-3" />Link</button>
              {form.images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => insertAtCaret(`{{image:${i}}}`)}
                  className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-800 hover:bg-amber-100"
                  title={`Insert image ${i + 1} at cursor`}
                >
                  <ImagePlus className="h-3 w-3" />Img {i + 1}
                </button>
              ))}
            </div>
            <textarea
              ref={contentRef}
              value={form.content}
              onChange={(e) => updateField("content", e.target.value)}
              rows={18}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 font-mono leading-relaxed"
              placeholder="Write your blog post content here. Supports Markdown formatting."
              required
            />
            <p className="mt-1 text-xs text-gray-400">
              Headings: # / ## / ### or * / ** · **bold** · [text](url) · - list · | table | · &#123;&#123;image:0&#125;&#125; for images
            </p>
          </FormField>

          {/* FAQ Editor */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-medium text-gray-700">FAQ (optional)</label>
              <button type="button" onClick={() => updateField("faq", [...form.faq, { question: "", answer: "" }])} className="text-xs text-blue-600 hover:underline">+ Add FAQ</button>
            </div>
            {form.faq.length === 0 ? (
              <p className="text-xs text-gray-400">No FAQs added yet. Click &quot;+ Add FAQ&quot; to start. FAQs render as an SEO-friendly FAQPage block.</p>
            ) : (
              <div className="space-y-3">
                {form.faq.map((item, i) => (
                  <div key={i} className="rounded-lg border border-gray-200 bg-gray-50/50 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-gray-500">FAQ #{i + 1}</span>
                      <div className="flex gap-2">
                        {i > 0 && <button type="button" onClick={() => { const f = [...form.faq]; [f[i], f[i - 1]] = [f[i - 1], f[i]]; updateField("faq", f); }} className="text-xs text-gray-500 hover:underline" title="Move up">↑</button>}
                        {i < form.faq.length - 1 && <button type="button" onClick={() => { const f = [...form.faq]; [f[i], f[i + 1]] = [f[i + 1], f[i]]; updateField("faq", f); }} className="text-xs text-gray-500 hover:underline" title="Move down">↓</button>}
                        <button type="button" onClick={() => updateField("faq", form.faq.filter((_, j) => j !== i))} className="text-xs text-red-500 hover:underline">× Remove</button>
                      </div>
                    </div>
                    <input type="text" value={item.question} onChange={(e) => { const f = [...form.faq]; f[i].question = e.target.value; updateField("faq", f); }}
                      className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 mb-2" placeholder="Question" />
                    <textarea value={item.answer} onChange={(e) => { const f = [...form.faq]; f[i].answer = e.target.value; updateField("faq", f); }}
                      rows={3} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900" placeholder="Answer" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT: SEO panel + live preview ── */}
        <div className="space-y-6">
          {/* SEO panel */}
          <div className="rounded-xl bg-white shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-800">SEO checks</h2>
              <span className="text-[11px] text-gray-400">updates as you type</span>
            </div>
            <div className="space-y-2.5">
              <Metric label="Word count" value={`${words} words`} ok={words >= 300} hint={words < 300 ? "Aim for 300+; pillar articles 2500–3000" : words < 1200 ? "Good for a cluster article" : "Pillar-length content"} />
              <Metric label="Title length" value={`${titleLen} chars`} ok={titleLen >= 30 && titleLen <= 65} hint={titleLen < 30 ? "Too short — add the target keyword" : titleLen > 65 ? "May be truncated in Google" : "Good length"} />
              <Metric label="Meta description" value={`${descLen} chars`} ok={descLen >= 120 && descLen <= 160} hint={descLen < 120 ? "Aim for 120–160 chars" : descLen > 160 ? "May be truncated" : "Good length"} />
              <Metric label="Internal links" value={`${internalLinks} link${internalLinks === 1 ? "" : "s"}`} ok={internalLinks >= 2} hint={internalLinks < 2 ? "Add 2+ links to other pages/products" : "Links weight to your money pages"} />
              <Metric label="FAQ entries" value={`${faqCount} completed`} ok={faqCount >= 1} hint={faqCount === 0 ? "Add an FAQ for rich results" : "Can earn a Google FAQ snippet"} />
              <Metric label="Slug" value={slug || "(auto)"} ok={!!slug && slug === slugify(slug)} hint="Lowercase words separated by hyphens" />
            </div>
          </div>

          {/* Live preview */}
          <div className="rounded-xl bg-white shadow-sm border border-gray-200 p-5 lg:sticky lg:top-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-800">Live preview</h2>
              <div className="flex items-center gap-2">
                <div className="flex rounded-lg border border-gray-200 overflow-hidden">
                  <button type="button" onClick={() => setPreviewTab("article")} className={`px-2.5 py-1 text-xs ${previewTab === "article" ? "bg-primary-600 text-white" : "text-gray-600 hover:bg-gray-50"}`}>Article</button>
                  <button type="button" onClick={() => setPreviewTab("meta")} className={`px-2.5 py-1 text-xs ${previewTab === "meta" ? "bg-primary-600 text-white" : "text-gray-600 hover:bg-gray-50"}`}>Search</button>
                </div>
                <button type="button" onClick={() => setShowPreview((v) => !v)} className="text-gray-400 hover:text-gray-700" title={showPreview ? "Hide preview" : "Show preview"}>
                  {showPreview ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {showPreview && (
              <div className="max-h-[620px] overflow-y-auto rounded-lg border border-gray-100 bg-white p-5">
                {previewTab === "meta" ? (
                  <div className="space-y-2 font-sans">
                    <div className="text-[11px] text-gray-500">www.maxcustomacrylics.com › en › blog › {slug || "..."}</div>
                    <div className="text-[#1a0dab] text-lg leading-snug">{form.title || "Your article title"} | Max Custom Acrylics</div>
                    <div className="text-[#4d5156] text-xs leading-relaxed">{form.excerpt || "Your meta description will appear here."}</div>
                  </div>
                ) : (
                  <article>
                    {form.images?.[0] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={form.images[0]} alt="cover" className="w-full rounded-xl object-cover aspect-video mb-5" />
                    )}
                    <div className="text-xs font-medium text-primary-600 uppercase mb-1">{form.category || "Category"}</div>
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">{form.title || "Your title"}</h1>
                    {form.content.trim() ? (
                      <div className="text-sm">
                        <BlogContentRenderer content={form.content} images={form.images} title={form.title} postSlug={slug} />
                      </div>
                    ) : (
                      <p className="text-sm text-gray-400 italic">Start typing in the Content box to see the rendered article here…</p>
                    )}
                    {faqCount > 0 && (
                      <div className="mt-6 border-t border-gray-200 pt-4">
                        <h2 className="text-base font-semibold text-gray-900 mb-3">Frequently asked questions</h2>
                        {form.faq.filter((f) => f.question.trim()).map((f, i) => (
                          <div key={i} className="mb-3">
                            <div className="text-sm font-medium text-gray-800">{f.question}</div>
                            <div className="text-xs text-gray-600 mt-1">{f.answer}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Actions ── */}
      <div className="mt-6 flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : mode === "new" ? "Create Blog Post" : "Save Changes"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <X className="h-4 w-4" />
          Cancel
        </button>
      </div>
    </form>
  );
}
