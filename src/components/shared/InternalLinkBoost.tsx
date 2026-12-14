import Link from "next/link";
import { headers } from "next/headers";
import { getBoostLinks } from "@/lib/internal-link-boost";

/**
 * Renders a small "Explore more" block of contextual internal links.
 *
 * The link set is data-driven (src/lib/internal-link-boost.ts) so it can be
 * added, removed or rolled back in one place without touching page bodies or
 * the database. It reads the current path from the `x-pathname` header set by
 * the proxy, resolves the matching links, and renders nothing on pages that
 * have no entry. Output is server-rendered, so crawlers see the links in the
 * initial HTML inside <main>.
 */
export default async function InternalLinkBoost() {
  const h = await headers();
  const raw = h.get("x-pathname") || "/";
  const pathname = raw.length > 1 ? raw.replace(/\/+$/, "") : raw;
  const links = getBoostLinks(pathname);

  if (links.length === 0) return null;

  return (
    <section
      aria-label="Related pages"
      className="mx-auto mt-12 max-w-5xl px-4 pb-2 sm:px-6"
    >
      <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-6 sm:p-7">
        <h2 className="text-lg font-semibold text-[#0F2744] sm:text-xl">
          Explore more
        </h2>
        <ul className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
          {links.map((link) => (
            <li key={link.href} className="leading-relaxed">
              <Link
                href={link.href}
                className="text-sm font-medium text-primary-600 hover:text-primary-700 hover:underline"
              >
                {link.anchor}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
