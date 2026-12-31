import "server-only";
import { getSettings } from "@/lib/data-store";
import { normalisePagePath } from "@/lib/page-seo-overrides";

/**
 * Step 3 of the SEO editing model: structured body-block overrides.
 *
 * Stored in the existing `settings` table under `page_content_blocks` as a JSON
 * map keyed by canonical path. Each entry is an ordered list of H2/H3 sections.
 * Heading levels are LOCKED to `h2` | `h3` by the template layer — the editor
 * cannot emit H1, H4+ or arbitrary HTML, and an H3 cannot precede the first H2.
 *
 * When a path has no entry, the site renders its normal template default.
 * Deleting the entry restores the default completely.
 */
export const PAGE_CONTENT_BLOCKS_KEY = "page_content_blocks";

export type ContentLevel = "h2" | "h3";
export type ContentBlock = {
  level: ContentLevel;
  heading: string;
  body: string;
};
export type ContentBlocksMap = Record<string, ContentBlock[]>;

const MAX_BLOCKS = 80;
const MAX_HEADING = 180;
const MAX_BODY = 15000;

/** Strip HTML tags and dangerous markup while keeping plain text readable. */
function stripHtml(value: string): string {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

/** Sanitise body text: no heading syntax (H1/H4+), no HTML, keep safe inline markdown. */
export function sanitiseBlockBody(raw: string): string {
  const cleaned = stripHtml(String(raw || ""))
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .filter((line) => !/^\s*#{1}\s/.test(line) && !/^\s*#{4,}\s/.test(line))
    .join("\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
  return cleaned.slice(0, MAX_BODY);
}

export function sanitiseBlockHeading(raw: string): string {
  return stripHtml(String(raw || ""))
    .replace(/^\s*#{1,6}\s*/, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_HEADING);
}

/**
 * Validate and normalise a submitted block list.
 * Throws a descriptive Error when the hierarchy or level lock is violated.
 */
export function normaliseContentBlocks(input: unknown): ContentBlock[] {
  if (!Array.isArray(input)) throw new Error("Blocks must be an array.");
  if (input.length > MAX_BLOCKS) throw new Error(`Maximum ${MAX_BLOCKS} blocks per page.`);

  const out: ContentBlock[] = [];
  let seenH2 = false;
  for (const item of input) {
    const level = (item as any)?.level;
    if (level !== "h2" && level !== "h3") {
      throw new Error(`Invalid heading level "${String(level)}". Only H2 and H3 are allowed.`);
    }
    if (level === "h3" && !seenH2) {
      throw new Error("An H3 block cannot appear before the first H2 block.");
    }
    const heading = sanitiseBlockHeading((item as any)?.heading);
    if (!heading) throw new Error("Every block needs a heading.");
    const body = sanitiseBlockBody((item as any)?.body);
    if (level === "h2") seenH2 = true;
    out.push({ level, heading, body });
  }
  return out;
}

export async function getPageContentBlocksMap(): Promise<ContentBlocksMap> {
  try {
    const settings = await getSettings();
    const raw = settings?.[PAGE_CONTENT_BLOCKS_KEY];
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as ContentBlocksMap;
  } catch {
    return {};
  }
}

/** Returns the override blocks for a page, or null when the template default applies. */
export async function getPageContentBlocks(path: string): Promise<ContentBlock[] | null> {
  const map = await getPageContentBlocksMap();
  const blocks = map[normalisePagePath(path)];
  return Array.isArray(blocks) && blocks.length > 0 ? blocks : null;
}
