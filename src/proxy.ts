import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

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


  // Explicitly skip static assets and Next.js internals.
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
