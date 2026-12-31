import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSettings, saveSettings } from "@/lib/data-store";
import { withAdminWrite } from "@/lib/admin-api";
import { requireAdmin } from "@/lib/auth";
import {
  PAGE_SEO_SETTINGS_KEY,
  getPageSeoMap,
  normalisePagePath,
  type PageSeoFields,
  type PageSeoMap,
} from "@/lib/page-seo-overrides";

export const dynamic = "force-dynamic";

export async function GET() {
  const overrides = await getPageSeoMap();
  return NextResponse.json({ overrides, count: Object.keys(overrides).length });
}

/** Save one page's overrides. Empty fields clear that field; all-empty removes the row. */
export async function PUT(request: Request) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const body = await request.json();
  const path = normalisePagePath(String(body?.path || ""));
  if (!path || path === "/") {
    return NextResponse.json({ error: "A valid page path is required." }, { status: 400 });
  }
  const fields = (body?.fields || {}) as Partial<PageSeoFields>;
  const allowed: (keyof PageSeoFields)[] = ["seoTitle", "metaDescription", "h1", "firstParagraph"];

  return withAdminWrite(async () => {
    const map: PageSeoMap = { ...(await getPageSeoMap()) };
    const entry: Record<string, string> = {};
    for (const key of allowed) {
      const value = typeof fields[key] === "string" ? fields[key].trim() : "";
      if (value) entry[key] = value;
    }
    if (Object.keys(entry).length === 0) delete map[path];
    else map[path] = entry;

    const existing = await getSettings();
    await saveSettings({ ...existing, [PAGE_SEO_SETTINGS_KEY]: JSON.stringify(map) });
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
    const map: PageSeoMap = path ? { ...(await getPageSeoMap()) } : {};
    if (path) {
      delete map[path];
      revalidatePath(path);
    } else {
      revalidatePath("/en", "layout");
    }
    const existing = await getSettings();
    await saveSettings({ ...existing, [PAGE_SEO_SETTINGS_KEY]: JSON.stringify(map) });
    return { success: true, path: path || "*", overrides: map, count: Object.keys(map).length };
  });
}
