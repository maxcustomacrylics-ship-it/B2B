import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSettings, saveSettings } from "@/lib/data-store";
import { withAdminWrite } from "@/lib/admin-api";
import { requireAdmin } from "@/lib/auth";
import { normalisePagePath } from "@/lib/page-seo-overrides";
import {
  PAGE_CONTENT_BLOCKS_KEY,
  getPageContentBlocksMap,
  normaliseContentBlocks,
  type ContentBlock,
  type ContentBlocksMap,
} from "@/lib/page-content-blocks";
import catalog from "@/data/page-content-blocks-catalog.json";

export const dynamic = "force-dynamic";

type CatalogEntry = { type: string; path: string; blocks: ContentBlock[] };
const CATALOG = catalog as CatalogEntry[];
const CATALOG_BY_PATH = new Map(CATALOG.map((p) => [p.path, p]));

/** Return all overrides, or the override + template default outline for one page. */
export async function GET(request: Request) {
  const map = await getPageContentBlocksMap();
  const url = new URL(request.url);
  const rawPath = url.searchParams.get("path");
  if (rawPath) {
    const path = normalisePagePath(rawPath);
    return NextResponse.json({
      path,
      override: map[path] || null,
      defaultBlocks: CATALOG_BY_PATH.get(path)?.blocks || [],
      type: CATALOG_BY_PATH.get(path)?.type || "Custom",
    });
  }
  return NextResponse.json({ overrides: map, count: Object.keys(map).length });
}

/** Save one page's H2/H3 content blocks. Heading levels are locked by validation. */
export async function PUT(request: Request) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const path = normalisePagePath(String(body?.path || ""));
  if (!path || path === "/") {
    return NextResponse.json({ error: "A valid page path is required." }, { status: 400 });
  }
  if (!CATALOG_BY_PATH.has(path) && path !== "/en") {
    return NextResponse.json({ error: "Unknown page path." }, { status: 400 });
  }

  let blocks: ContentBlock[];
  try {
    blocks = normaliseContentBlocks(body?.blocks);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid blocks." },
      { status: 400 },
    );
  }

  return withAdminWrite(async () => {
    const map: ContentBlocksMap = { ...(await getPageContentBlocksMap()) };
    if (blocks.length === 0) delete map[path];
    else map[path] = blocks;

    const existing = await getSettings();
    await saveSettings({ ...existing, [PAGE_CONTENT_BLOCKS_KEY]: JSON.stringify(map) });
    revalidatePath(path);
    return { success: true, path, overrides: map, count: Object.keys(map).length };
  });
}

/** Restore a page (or all pages) to template defaults. */
export async function DELETE(request: Request) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const url = new URL(request.url);
  const rawPath = url.searchParams.get("path");
  const path = rawPath ? normalisePagePath(rawPath) : "";

  return withAdminWrite(async () => {
    const map: ContentBlocksMap = path ? { ...(await getPageContentBlocksMap()) } : {};
    if (path) {
      delete map[path];
      revalidatePath(path);
    } else {
      revalidatePath("/en", "layout");
    }
    const existing = await getSettings();
    await saveSettings({ ...existing, [PAGE_CONTENT_BLOCKS_KEY]: JSON.stringify(map) });
    return { success: true, path: path || "*", overrides: map, count: Object.keys(map).length };
  });
}
