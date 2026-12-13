import type { Product } from "@/lib/types";

/**
 * Turns the SEO keyword fields stored per product into visible on-page copy.
 *
 * These fields used to be "strategy notes" only: they sat in the database and
 * were never rendered, so Google could never read the secondary / long-tail
 * terminology the admin had entered. This module closes that loop by writing
 * the field values into natural prose that is appended to the product body
 * and into additional FAQ entries (which also feed the FAQPage JSON-LD).
 *
 * Positioning: Max Custom Acrylics is a SOLUTION PROVIDER, not a factory.
 * Production is carried out by vetted specialist partners; we handle design
 * review, coordination, quality inspection and delivery. This matches the
 * About page. Buyer search words (manufacturer / supplier / wholesale) are
 * kept because they are real queries, but the page never claims to be the
 * manufacturer, and country claims such as "supplier USA" are removed.
 *
 * Design rules:
 *  - Append only. Hand-written content in src/data/product-content wins and
 *    is never replaced; an empty field renders nothing.
 *  - Vary句式 by slug hash so 115 products do not share one boilerplate line.
 *  - Every factual claim (MOQ, lead time, quote window) matches SUPPLY_POLICY.
 */

export type FieldFaq = { q: string; a: string };

const clean = (s: unknown): string => (typeof s === "string" ? s.trim() : "");

const lowerFirst = (s: string): string => {
  const t = s.trim();
  if (!t) return t;
  const first = t.split(/[\s,]/)[0];
  // Keep acronyms / codes intact: LED, PMMA, OEM, B2B, ISO...
  if (/^[A-Z]/.test(first) && (/[0-9]/.test(first) || /^[A-Z]{2,}/.test(first))) return t;
  return t.charAt(0).toLowerCase() + t.slice(1);
};

/** Remove country claims (e.g. "supplier USA") from a keyword before display. */
const stripCountry = (s: string): string =>
  s
    .replace(/\bU\.?S\.?A\.?\b/gi, "")
    .replace(/\bChina\b|\bChinese\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+,/g, ",")
    .replace(/^[,\s]+|[,\s]+$/g, "")
    .trim();

const hash = (s: string): number => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

function joinList(items: string[]): string {
  const list = items.map((s) => stripCountry(clean(s))).filter(Boolean);
  if (list.length === 0) return "";
  if (list.length === 1) return list[0];
  if (list.length === 2) return `${list[0]} or ${list[1]}`;
  return `${list.slice(0, -1).join(", ")} or ${list[list.length - 1]}`;
}

/**
 * Paragraphs appended to the product intro, built from target customer,
 * main application and secondary keywords. One paragraph per available
 * signal, so a product with only some fields filled still reads naturally.
 * Positioning stays "solution provider + specialist production partners".
 */
export function buildFieldIntro(product: Product): string[] {
  const slug = product.slug || product.name || "";
  const h = hash(slug);
  const pk = clean(product.primaryKeyword) || lowerFirst(product.name);
  const tc = clean(product.targetCustomer);
  const tcMid = tc ? lowerFirst(tc) : "B2B buyers"; // lowercase when used mid-sentence
  const ma = clean(product.mainApplication) || lowerFirst(product.name);
  const secs = (product.secondaryKeywords || []).map(clean).filter(Boolean);

  const paras: string[] = [];

  if (tc || product.mainApplication) {
    const a = `Max Custom Acrylics provides ${pk} solutions for ${tcMid}, coordinating production with our specialist fabrication partners. Typical use: ${ma}. Size, thickness, colour and finish are built to your drawing, from a single prototype through to repeat production.`;
    const b = `Looking for ${lowerFirst(pk)}? As a solution provider, we deliver for ${tcMid} through a network of vetted production partners, with ${lowerFirst(ma)} as the primary application. Every piece follows your drawing and specified PMMA grade, from one prototype to volume runs.`;
    const c = `We develop ${pk} solutions for ${tcMid} who need ${lowerFirst(ma)}. Our team coordinates design review, production and quality inspection with specialist manufacturing partners, holding the same specification whether you need one piece or a repeat batch.`;
    paras.push([a, b, c][h % 3]);
  }

  if (secs.length) {
    const names = joinList(secs.slice(0, 3));
    const x = `Across different markets the same product is ordered as ${names}. These are simply different names for the same build — material, drawing and tolerances stay identical whichever term you use.`;
    const y = `Buyers also specify this item as ${names}. Whichever name you search with, it is the same part: produced to the PMMA grade you choose and to your drawing, with no change to quality or lead time.`;
    const z = `You may find this product listed as ${names}. They all describe the same component — same material options, same drawing, same finish — so you can order with confidence under any of these names.`;
    paras.push([x, y, z][(h >> 2) % 3]);
  }

  return paras;
}

function faqQuestion(longTail: string, h: number): string {
  // Buyer search words stay; country claims do not.
  const lt = stripCountry(longTail.trim());
  if (/\b(manufacturer|supplier|factory|vendor|company|maker)\b/i.test(lt)) {
    const forms = [`Looking for a ${lt}?`, `Need a ${lt}?`];
    return forms[h % forms.length];
  }
  if (/\b(wholesale|bulk|orders?)\b/i.test(lt)) {
    const forms = [`Do you offer ${lt}?`, `Can I place ${lt}?`];
    return forms[h % forms.length];
  }
  // "make / produce" would imply we own the factory; "source / arrange" does not.
  const forms = [`Can you source ${lt}?`, `Can you arrange ${lt}?`];
  return forms[h % forms.length];
}

function faqAnswer(product: Product, h: number): string {
  const pk = clean(product.primaryKeyword) || lowerFirst(product.name);
  const tcRaw = clean(product.targetCustomer);
  const tcMid = tcRaw ? lowerFirst(tcRaw) : "B2B buyers"; // mid-sentence
  const tcFront = tcRaw || "B2B buyers"; // sentence start, keep capital
  const ma = clean(product.mainApplication) || lowerFirst(product.name);
  const a = `We work as a solution provider, coordinating production through specialist fabrication partners. We deliver ${pk} for ${tcMid}. Typical use: ${ma}. Each piece follows your drawing, thickness and finish — prototypes from one piece, bulk from 50 per design, and a quote within 24 hours.`;
  const b = `We coordinate this for ${tcFront}. As a solution provider we manage design review, production and quality inspection with our manufacturing partners, for ${lowerFirst(ma)}. Send the drawing and we will quote to your size and finish; samples start at one piece and bulk production at 50 per design, with a quotation within 24 hours.`;
  const c = `That is a standard request we handle for ${tcMid}. As a solution provider, we arrange ${pk} production with vetted partners, including for ${lowerFirst(ma)}. Prototypes start from one piece, bulk from 50 per design, and we reply with a quote within 24 hours.`;
  return [a, b, c][h % 3];
}

/**
 * FAQ entries appended to the product-specific FAQs. Questions are the
 * buyer's long-tail search phrases (country claims stripped); answers state
 * the solution-provider positioning and reuse the real policy data shown
 * elsewhere on the page. Empty long-tail fields produce nothing.
 */
export function buildFieldFaqs(product: Product): FieldFaq[] {
  const longTails = (product.longTailKeywords || [])
    .map(clean)
    .filter(Boolean)
    .slice(0, 3);
  if (!longTails.length) return [];

  const slug = product.slug || product.name || "";
  const base = hash(slug);

  return longTails.map((lt, i) => {
    const h = base + i * 7;
    return { q: faqQuestion(lt, h), a: faqAnswer(product, h) };
  });
}
