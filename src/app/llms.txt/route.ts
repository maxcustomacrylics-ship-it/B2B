import { buildLlmsTxt } from "@/lib/llms-txt";

/**
 * /llms.txt
 *
 * The llms.txt convention asks for a plain-text index of the site's most
 * useful pages at a predictable, non-localised path. It lives at the site
 * root on purpose: the locale middleware redirects every path that is not
 * already prefixed, but it skips any path containing a dot, so /llms.txt is
 * served as-is by agents that request it by convention.
 *
 * The body is generated from the same data store the pages render from, so
 * it cannot drift out of sync with the articles, guides and case studies
 * that actually exist. See src/lib/llms-txt.ts.
 */

// The data store reads Supabase with `cache: "no-store"`, so this route must
// not be prerendered at build time.
export const dynamic = "force-dynamic";

export async function GET() {
  const body = await buildLlmsTxt();

  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      // Cached at the edge for an hour so the Supabase round trip is not paid
      // on every agent request, but still refreshed within the hour.
      "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
