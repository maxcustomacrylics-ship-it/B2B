"use client";

import type { KeywordState } from "./types";

type Props = {
  value: KeywordState;
  onChange: (next: KeywordState) => void;
};

const inputCls =
  "block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500";

/** A simple add/remove/edit list of keyword strings. */
function KeywordList({
  label,
  hint,
  items,
  onChange,
}: {
  label: string;
  hint: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="block text-sm font-medium text-gray-700">{label}</label>
        <button
          type="button"
          onClick={() => onChange([...items, ""])}
          className="text-xs text-blue-600 hover:underline"
        >
          + Add
        </button>
      </div>
      <p className="text-xs text-gray-400 mb-2">{hint}</p>
      <div className="space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex gap-2 items-center">
            <input
              type="text"
              value={item}
              onChange={(e) => {
                const next = [...items];
                next[i] = e.target.value;
                onChange(next);
              }}
              className={inputCls}
              placeholder="keyword"
            />
            <button
              type="button"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              className="text-xs text-red-500 hover:underline shrink-0"
              aria-label={`Remove ${label} ${i + 1}`}
            >
              ×
            </button>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-xs text-gray-400 italic">None added yet.</p>
        )}
      </div>
    </div>
  );
}

/**
 * Keyword research editor. Values are stored as their own fields and are
 * NEVER spliced into the product body — they are the targeting brief that
 * the SEO checker validates against title / H1 / description / body.
 */
export default function KeywordManager({ value, onChange }: Props) {
  const set = (field: keyof KeywordState, v: string | string[]) =>
    onChange({ ...value, [field]: v });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Primary keyword <span className="text-gray-400">(single, core term)</span>
          </label>
          <input
            type="text"
            value={value.primaryKeyword}
            onChange={(e) => set("primaryKeyword", e.target.value)}
            className={inputCls}
            placeholder="e.g. acrylic jewelry display stand"
          />
          <p className="text-xs text-gray-400 mt-1">
            One phrase this page should rank for. Used by the SEO checker — not written into the body automatically.
          </p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Search intent</label>
          <select
            value={value.searchIntent}
            onChange={(e) => set("searchIntent", e.target.value)}
            className={inputCls}
          >
            <option value="">Not set</option>
            <option value="Transactional">Transactional</option>
            <option value="Commercial">Commercial</option>
            <option value="Informational">Informational</option>
            <option value="Navigational">Navigational</option>
          </select>
        </div>
      </div>

      <KeywordList
        label="Secondary keywords"
        hint="3–5 related terms. Add / remove freely."
        items={value.secondaryKeywords}
        onChange={(v) => set("secondaryKeywords", v)}
      />

      <KeywordList
        label="Long-tail keywords"
        hint="3–8 longer B2B purchase phrases (manufacturer / supplier / wholesale / country)."
        items={value.longTailKeywords}
        onChange={(v) => set("longTailKeywords", v)}
      />

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Target customer</label>
          <input
            type="text"
            value={value.targetCustomer}
            onChange={(e) => set("targetCustomer", e.target.value)}
            className={inputCls}
            placeholder="e.g. jewelry retailers, boutique owners"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Main application</label>
          <input
            type="text"
            value={value.mainApplication}
            onChange={(e) => set("mainApplication", e.target.value)}
            className={inputCls}
            placeholder="e.g. retail and exhibition merchandising"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Keyword notes</label>
        <textarea
          value={value.keywordNotes}
          onChange={(e) => set("keywordNotes", e.target.value)}
          rows={3}
          className={inputCls}
          placeholder="Source, confidence, cannibalization notes — internal only, not shown on the page."
        />
      </div>
    </div>
  );
}
