/**
 * Shared types for the product SEO editor components.
 * Mirrors ProductSeoFields in src/lib/types.ts; kept local so these client
 * components do not need a server-only import.
 */
export type KeywordState = {
  primaryKeyword: string;
  secondaryKeywords: string[];
  longTailKeywords: string[];
  searchIntent: string;
  targetCustomer: string;
  mainApplication: string;
  keywordNotes: string;
};

export type MetadataState = {
  seoTitle: string;
  metaDescription: string;
  h1: string;
  imageAltOverride: Record<string, string>;
};

export type SeoFormState = KeywordState & MetadataState;

export const EMPTY_SEO_STATE: SeoFormState = {
  primaryKeyword: "",
  secondaryKeywords: [],
  longTailKeywords: [],
  searchIntent: "",
  targetCustomer: "",
  mainApplication: "",
  keywordNotes: "",
  seoTitle: "",
  metaDescription: "",
  h1: "",
  imageAltOverride: {},
};

/** Hydrate from a product row; tolerate missing / malformed legacy values. */
export function seoFromProduct(p: Record<string, unknown>): SeoFormState {
  const asString = (v: unknown) => (typeof v === "string" ? v : "");
  const asList = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  const asRecord = (v: unknown): Record<string, string> =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.entries(v).filter(([, val]) => typeof val === "string"),
        ) as Record<string, string>
      : {};

  return {
    primaryKeyword: asString(p.primaryKeyword),
    secondaryKeywords: asList(p.secondaryKeywords),
    longTailKeywords: asList(p.longTailKeywords),
    searchIntent: asString(p.searchIntent),
    targetCustomer: asString(p.targetCustomer),
    mainApplication: asString(p.mainApplication),
    keywordNotes: asString(p.keywordNotes),
    seoTitle: asString(p.seoTitle),
    metaDescription: asString(p.metaDescription),
    h1: asString(p.h1),
    imageAltOverride: asRecord(p.imageAltOverride),
  };
}
