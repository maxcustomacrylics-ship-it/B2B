"use client";

import { useMemo } from "react";
import type { SeoFormState } from "./types";

type Props = {
  seo: SeoFormState;
  name: string;
  description: string;
  longDescription: string;
  slug: string;
  /** Primary keywords of the OTHER products, for conflict detection. */
  otherPrimaryKeywords?: string[];
  images?: { src: string; alt?: string }[];
};

type Level = "pass" | "warning" | "review";
type Check = { label: string; level: Level; detail: string };

const norm = (s: string) =>
  (s || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

/** Primary keyword present as a phrase, or all its words present in order-ish. */
function keywordIn(pk: string, haystack: string): boolean {
  const k = norm(pk);
  const h = norm(haystack);
  if (!k) return false;
  if (h.includes(k)) return true;
  const words = k.split(" ").filter((w) => w.length > 2);
  if (words.length === 0) return false;
  return words.every((w) => h.includes(w));
}

/**
 * Live SEO checks. Length checks are editor hints only — not a Google rule.
 * Levels: pass / warning / needs review.
 */
export default function SeoChecker({
  seo,
  name,
  description,
  longDescription,
  slug,
  otherPrimaryKeywords = [],
  images = [],
}: Props) {
  const preferredTitle = seo.seoTitle || name;
  const preferredDesc = seo.metaDescription || description;
  const preferredH1 = seo.h1 || name;
  const body = `${description} ${longDescription}`;
  const pk = seo.primaryKeyword.trim();

  const checks = useMemo<Check[]>(() => {
    const out: Check[] = [];

    if (!pk) {
      out.push({ label: "Primary keyword filled", level: "review", detail: "No primary keyword set." });
    } else {
      out.push({ label: "Primary keyword filled", level: "pass", detail: pk });
    }

    const titleHit = pk ? keywordIn(pk, preferredTitle) : false;
    out.push({
      label: "Keyword in SEO title",
      level: !pk ? "review" : titleHit ? "pass" : "warning",
      detail: !pk ? "Set a primary keyword first." : titleHit ? "Found." : `Not in "${preferredTitle || "auto title"}"`,
    });

    const h1Hit = pk ? keywordIn(pk, preferredH1) : false;
    out.push({
      label: "Keyword in H1",
      level: !pk ? "review" : h1Hit ? "pass" : "warning",
      detail: !pk ? "Set a primary keyword first." : h1Hit ? "Found." : `Not in "${preferredH1 || "auto H1"}"`,
    });

    const descHit = pk ? keywordIn(pk, preferredDesc) : false;
    out.push({
      label: "Keyword in meta description",
      level: !pk ? "review" : descHit ? "pass" : "warning",
      detail: !pk ? "Set a primary keyword first." : descHit ? "Found." : "Not present in description.",
    });

    const bodyHit = pk ? keywordIn(pk, body) : false;
    out.push({
      label: "Keyword in product body",
      level: !pk ? "review" : bodyHit ? "pass" : "warning",
      detail: !pk ? "Set a primary keyword first." : bodyHit ? "Natural mention found." : "Add a natural mention — do not stuff.",
    });

    const missingAlt = images.filter((i) => i.src && !(i.alt || "").trim());
    out.push({
      label: "Image ALT",
      level: images.length === 0 ? "review" : missingAlt.length === 0 ? "pass" : "warning",
      detail: images.length === 0
        ? "No images on this product."
        : missingAlt.length === 0
          ? `${images.length} image(s), all with ALT.`
          : `${missingAlt.length} image(s) missing ALT.`,
    });

    const tLen = preferredTitle.length;
    out.push({
      label: "SEO title length",
      level: tLen >= 30 && tLen <= 60 ? "pass" : tLen > 70 || (tLen > 0 && tLen < 20) ? "review" : "warning",
      detail: `${tLen} chars (hint only, not a ranking rule).`,
    });

    const dLen = preferredDesc.length;
    out.push({
      label: "Meta description length",
      level: dLen >= 120 && dLen <= 160 ? "pass" : dLen > 170 || (dLen > 0 && dLen < 80) ? "review" : "warning",
      detail: `${dLen} chars (hint only, not a ranking rule).`,
    });

    const conflict = pk
      ? otherPrimaryKeywords.filter((k) => k && norm(k) === norm(pk))
      : [];
    out.push({
      label: "Keyword conflict",
      level: !pk ? "review" : conflict.length === 0 ? "pass" : "review",
      detail: !pk
        ? "Set a primary keyword first."
        : conflict.length === 0
          ? "No other product uses this exact primary keyword."
          : `${conflict.length} other product(s) use the same primary keyword — differentiate positioning.`,
    });

    const slugOk = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 80;
    out.push({
      label: "Slug quality",
      level: slugOk ? "pass" : "warning",
      detail: slugOk ? slug : "Use lowercase letters, numbers and hyphens only; avoid spaces, commas, &.",
    });

    return out;
  }, [pk, preferredTitle, preferredDesc, preferredH1, body, images, otherPrimaryKeywords, slug]);

  const counts = {
    pass: checks.filter((c) => c.level === "pass").length,
    warning: checks.filter((c) => c.level === "warning").length,
    review: checks.filter((c) => c.level === "review").length,
  };

  const badge: Record<Level, string> = {
    pass: "bg-green-50 text-green-700 border-green-200",
    warning: "bg-amber-50 text-amber-700 border-amber-200",
    review: "bg-red-50 text-red-700 border-red-200",
  };
  const label: Record<Level, string> = {
    pass: "Pass",
    warning: "Warning",
    review: "Needs review",
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-green-700">{counts.pass} Pass</span>
        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-700">{counts.warning} Warning</span>
        <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-red-700">{counts.review} Needs review</span>
      </div>
      <p className="text-xs text-gray-400">
        Length checks are editing aids only — they are not Google ranking rules.
      </p>
      <div className="divide-y divide-gray-100 rounded-lg border border-gray-200">
        {checks.map((c) => (
          <div key={c.label} className="flex items-start gap-3 px-3 py-2.5">
            <span className={`mt-0.5 shrink-0 rounded border px-2 py-0.5 text-[11px] ${badge[c.level]}`}>
              {label[c.level]}
            </span>
            <div className="min-w-0">
              <p className="text-sm text-gray-800">{c.label}</p>
              <p className="text-xs text-gray-500 break-words">{c.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
