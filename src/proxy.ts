import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { getLegacyRedirects } from "./lib/legacy-redirects.mjs";

const intlMiddleware = createMiddleware(routing);

/**
 * Exact legacy redirects, keyed by locale-free path. next-intl's middleware
 * runs before next.config.mjs redirects, so the locale redirect must be issued
 * here as a 301 (not the default 307) and legacy URLs must resolve to their
 * final destination in one hop — otherwise Google keeps both /blog/... and
 * /en/blog/... as separate URLs and splits ranking signals between them.
 */
const LEGACY_REDIRECT_MAP = new Map<string, string>();
for (const { source, destination, statusCode } of getLegacyRedirects()) {
  if (statusCode !== 301 || source.includes(":")) continue;
  const stripLocale = (path: string) => path.replace(/^\/en(?=\/|$)/, "") || "/";
  const key = stripLocale(source);
  const target = stripLocale(destination);
  if (!LEGACY_REDIRECT_MAP.has(key) && target !== key) {
    LEGACY_REDIRECT_MAP.set(key, target);
  }
}

/**
 * Legacy product URLs whose "&" arrived percent-encoded.
 *
 * The database slug "acrylic-&-wood-trophy" was renamed to
 * "acrylic-and-wood-trophy" on 2026-12-03. The old URL existed in two
 * spellings: the literal "&" the category grid emitted, and the "%26" that
 * mail clients, RSS readers and CSV exports produce when they escape the
 * path. The literal form is covered by the 301 rules in
 * src/lib/legacy-redirects.mjs; the encoded form is not, because those rules
 * match the raw pathname and "%26" is not "&". Left unhandled,
 * /en/products/acrylic-%26-wood-trophy 404s.
 *
 * Keyed by path without the locale prefix. The values are the destination
 * paths without the prefix too — this redirect always lands on the /en/ form.
 */
const ENCODED_LEGACY_SLUGS: Record<string, string> = {
  "/products/acrylic-%26-wood-trophy": "/products/acrylic-and-wood-trophy",
};

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Explicitly skip static assets and Next.js internals BEFORE any redirect.
  // The config.matcher regex SHOULD do this, but in practice `next-intl`
  // with localePrefix:"always" still intercepts _next paths and issues a
  // 307 redirect to /en/_next/… — which 404s and breaks all CSS/JS/fonts.
  if (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_vercel") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // URL.pathname keeps the percent-encoding exactly as it arrived;
  // request.nextUrl.pathname does not, and that difference is the whole
  // point of this rule.
  const rawPathname = new URL(request.url).pathname;
  const withoutLocale = rawPathname.replace(/^\/en(?=\/)/, "");
  const legacyTarget = ENCODED_LEGACY_SLUGS[withoutLocale];
  if (legacyTarget) {
    const url = new URL(request.url);
    url.pathname = `/en${legacyTarget}`;
    return NextResponse.redirect(url, 301);
  }

  // Resolve legacy URLs in one 301 hop before next-intl sees the request.
  const mappedTarget = LEGACY_REDIRECT_MAP.get(withoutLocale);
  if (mappedTarget) {
    const url = new URL(request.url);
    url.pathname = mappedTarget === "/" ? "/en" : `/en${mappedTarget}`;
    return NextResponse.redirect(url, 301);
  }

  // Every canonical page lives under /en. Use a permanent redirect instead of
  // next-intl's default 307 so Google consolidates /blog/... and /products/...
  // with their /en/... counterparts.
  if (!rawPathname.startsWith("/en/") && rawPathname !== "/en") {
    const url = new URL(request.url);
    url.pathname = rawPathname === "/" ? "/en" : `/en${rawPathname}`;
    return NextResponse.redirect(url, 301);
  }

  // Pass the resolved pathname down so layouts can emit a per-page canonical
  // URL. A single site-wide canonical would tell search engines every page is
  // a duplicate of the homepage.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  const response = intlMiddleware(request);
  // Re-issue the response with the extra request header when the middleware
  // passes the request through unchanged.
  if (response.headers.get("x-middleware-next") === "1") {
    const headers = new Headers(request.headers);
    headers.set("x-pathname", pathname);
    return NextResponse.next({ request: { headers } });
  }

  return response;
}

export const config = {
  matcher: [
    // Skip static files and Next.js internals
    "/((?!api|_next|_vercel|.*\\..*).*)",
    // Also match the root path for locale redirect
    "/",
  ],
};
