"use client";

import type { MetadataState } from "./types";

type Props = {
  value: MetadataState;
  onChange: (next: MetadataState) => void;
  fallbackTitle: string;
  fallbackDescription: string;
  fallbackH1: string;
};

const inputCls =
  "block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500";

/**
 * Manual SEO overrides. Leaving a field blank means the public page uses the
 * existing auto-generated value, so all 116 legacy products are unaffected.
 */
export default function SeoMetadataEditor({
  value,
  onChange,
  fallbackTitle,
  fallbackDescription,
  fallbackH1,
}: Props) {
  const set = (field: keyof MetadataState, v: string) =>
    onChange({ ...value, [field]: v });

  const titleLen = value.seoTitle.length;
  const descLen = value.metaDescription.length;

  return (
    <div className="space-y-6">
      <div className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 text-xs text-blue-800">
        Leave a field empty to keep the automatic value. Manual text takes priority once saved.
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-sm font-medium text-gray-700">SEO Title</label>
          <span className={`text-xs ${titleLen > 70 ? "text-red-600" : titleLen > 60 ? "text-amber-600" : "text-gray-400"}`}>
            {titleLen} chars · auto: {fallbackTitle.length}
          </span>
        </div>
        <input
          type="text"
          value={value.seoTitle}
          onChange={(e) => set("seoTitle", e.target.value)}
          className={inputCls}
          placeholder={fallbackTitle || "Auto-generated from product name"}
        />
        <p className="text-xs text-gray-400 mt-1">
          Brand suffix is added by the site template; do not repeat it here. Length is an editor hint, not a Google rule.
        </p>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-sm font-medium text-gray-700">Meta description</label>
          <span className={`text-xs ${descLen > 170 ? "text-red-600" : descLen > 160 ? "text-amber-600" : descLen < 80 && descLen > 0 ? "text-amber-600" : "text-gray-400"}`}>
            {descLen} chars · auto: {fallbackDescription.length}
          </span>
        </div>
        <textarea
          value={value.metaDescription}
          onChange={(e) => set("metaDescription", e.target.value)}
          rows={3}
          className={inputCls}
          placeholder={fallbackDescription || "Auto-generated from product description"}
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">H1</label>
        <input
          type="text"
          value={value.h1}
          onChange={(e) => set("h1", e.target.value)}
          className={inputCls}
          placeholder={fallbackH1 || "Auto-generated from product name"}
        />
        <p className="text-xs text-gray-400 mt-1">
          Leave empty to show the product name as H1. Keep it natural — do not keyword-stuff.
        </p>
      </div>
    </div>
  );
}
