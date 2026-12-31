import EditableBody from "@/components/shared/EditableBody";
import { notFound } from "next/navigation";
import { withPageSeo, getPageSeoOverride, pickSeoH1 } from "@/lib/page-seo-overrides";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import Container from "@/components/ui/Container";
import Breadcrumb from "@/components/ui/Breadcrumb";
import InquiryForm from "@/components/products/InquiryForm";
import SchemaOrg from "@/components/shared/SchemaOrg";
import { generateArticleSchema, generateBreadcrumbSchema } from "@/lib/schema";
import { SITE_URL } from "@/lib/utils";
import { productPath } from "@/lib/urls";
import { getCaseBySlug, getCaseStudies, getProductBySlug } from "@/lib/data-store";
import { LINKABLE_SERVICES, sectionIdByHeading } from "@/lib/case-sections";
import { ArrowRight, Check, ArrowLeft } from "lucide-react";

type Props = { params: Promise<{ slug: string }> };

/**
 * The process route is per project. It used to be a module-level constant, so
 * all six case studies rendered the identical six steps regardless of what
 * was actually made.
 */
const DEFAULT_PROCESS_STEPS = [
  "Drawing review and manufacturability check",
  "Material and process route selection",
  "Cutting and machining",
  "Edge finishing and assembly",
  "Final inspection before packing",
];

/**
 * Meta description for a case study. A hand-written description ships with
 * each case in src/data/case-details.json; the fallback derives one from the
 * `challenge` column, which is a long paragraph and was previously pasted
 * into the meta tag verbatim.
 */
function buildDescription(p: {
  title: string;
  industry: string;
  challenge: string;
  meta_description?: string;
}): string {
  if (p.meta_description && p.meta_description.length >= 110) {
    return p.meta_description;
  }
  const firstSentence = p.challenge
    .split(/(?<=[.!?])\s+/)
    .slice(0, 2)
    .join(" ")
    .trim();
  const trimmed =
    firstSentence.length > 155 ? firstSentence.slice(0, 152).replace(/\s+\S*$/, "") + "…" : firstSentence;
  if (trimmed.length >= 110) return trimmed;
  const suffix = ` Custom acrylic fabrication case study: materials, tolerances, process route and quality checks for ${p.industry.toLowerCase()} projects.`;
  return (trimmed + suffix).slice(0, 160).replace(/\s+\S*$/, "");
}

// Hand-written meta descriptions that exceeded 160 characters in the case
// study record are trimmed here so they are not cut off in search results.
const CASE_META_OVERRIDES: Record<string, string> = {
  "robot-shaped-acrylic-connector-sample-boards-for-amphenol":
    "A robot-shaped blue acrylic board holding 22 client-supplied connectors, each with its series name engraved above it, produced from the client's vector file.",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getCaseBySlug(slug);
  if (!p) return {};
  return withPageSeo(`/en/projects/${slug}`, {
    title: p.title,
    description: CASE_META_OVERRIDES[slug] ?? buildDescription(p),
  });
}

export default async function ProjectDetail({ params }: Props) {
  const { slug } = await params;
  const seo = await getPageSeoOverride(`/en/projects/${slug}`);
  const p = await getCaseBySlug(slug);
  if (!p) notFound();

  const articleSchema = generateArticleSchema(p);
  const bcSchema = generateBreadcrumbSchema([
    { name: "Home", url: SITE_URL },
    { name: "Projects", url: `${SITE_URL}/en/projects` },
    { name: p.title, url: `${SITE_URL}/en/projects/${slug}` },
  ]);

  const processSteps = p.process_steps?.length ? p.process_steps : DEFAULT_PROCESS_STEPS;

  // Related content. Everything is resolved against real records so a
  // dangling slug cannot produce a 404 link.
  const relatedProducts = (p.related_products || [])
    .map((s) => ({ slug: s, name: s }))
    .filter((x) => x.slug);
  const productNames = await Promise.all(
    relatedProducts.map(async (x) => {
      const prod = await getProductBySlug(x.slug);
      return prod ? { slug: x.slug, name: prod.name } : null;
    })
  );
  const validProducts = productNames.filter(Boolean) as { slug: string; name: string }[];

  // Only services with a routable page are linkable — the list lives in
  // src/lib/case-sections.ts so that the admin picker and this renderer
  // cannot drift apart.
  const serviceLabels: Record<string, string> = Object.fromEntries(
    LINKABLE_SERVICES.map((s) => [s.slug, s.label]),
  );
  const validServices = (p.related_services || [])
    .filter((s) => serviceLabels[s])
    .map((s) => ({ slug: s, label: serviceLabels[s] }));

  const allCases = await getCaseStudies();
  const validCases = (p.related_cases || [])
    .map((s) => allCases.find((c) => c.slug === s))
    .filter(Boolean) as { slug: string; title: string }[];

  const gallery = [p.image, ...(p.gallery || [])].filter(Boolean);

  // Sections switched off in the admin area. A case that has never been
  // edited carries no flags, so it renders exactly as it did before.
  const hidden = new Set(p.hidden_sections || []);
  const shownSections = (p.sections || []).filter((s) => {
    if (!s.body?.trim()) return false;
    const id = sectionIdByHeading(s.heading);
    return !(id && hidden.has(id));
  });

  return (
    <>
      <SchemaOrg data={[articleSchema, bcSchema]} />
      <Container className="py-12">
        <Breadcrumb items={[{ label: "Home", href: "/en" }, { label: "Projects", href: "/en/projects" }, { label: p.title }]} />
        <Link href="/en/projects" className="mt-6 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#0F2744]"><ArrowLeft className="h-4 w-4" />Back to Projects</Link>

        {/* Hero */}
        <div className="mt-8">
          <div className="flex flex-wrap gap-3 text-sm mb-3">
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{p.industry}</span>
            <span className="text-gray-400">{p.client_type || p.client}</span>
          </div>
          <h1 className="text-3xl font-bold text-[#0F2744] sm:text-4xl">{pickSeoH1(`/en/projects/${slug}`, p.title, seo)}</h1>
        </div>

        {/* Image */}
        <div className="mt-8 overflow-hidden rounded-xl bg-gradient-to-br from-blue-50 to-gray-100">
          {p.image ? (
            <Image
              src={p.image}
              alt={`${p.title} — fabricated acrylic project`}
              width={p.image_width ?? 1680}
              height={p.image_height ?? 720}
              sizes="(max-width: 1024px) 100vw, 1200px"
              className="h-auto w-full object-cover"
              priority
            />
          ) : (
            <div className="flex aspect-[21/9] items-center justify-center"><span className="text-8xl opacity-20">📂</span></div>
          )}
        </div>

        {gallery.length > 1 && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.slice(1).map((src, i) => (
              <Image
                key={src}
                src={src}
                alt={`${p.title} — project photo ${i + 2}`}
                width={840}
                height={560}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="h-auto w-full rounded-xl object-cover"
              />
            ))}
          </div>
        )}

        <EditableBody path={`/en/projects/${slug}`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {/* Overview + Solution */}
        <div className="mt-12 grid gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-10">
            {!hidden.has("project-overview") &&
              (p.client_type || p.client || p.industry || p.challenge) && (
              <div>
                <h2 className="text-2xl font-bold text-[#0F2744]">Project Overview</h2>
                <div className="mt-4 space-y-4 text-gray-500 leading-relaxed">
                  {seo.firstParagraph?.trim() ? (
                    <p className="text-gray-500 leading-relaxed">{seo.firstParagraph.trim()}</p>
                  ) : (
                    <p><strong className="text-gray-700">Client type:</strong> {p.client_type || p.client}</p>
                  )}
                  <p><strong className="text-gray-700">Industry:</strong> {p.industry}</p>
                  <p><strong className="text-gray-700">Challenge:</strong> {p.challenge}</p>
                </div>
              </div>
            )}
            {!hidden.has("solution") && p.solution && (
              <div>
                <h2 className="text-2xl font-bold text-[#0F2744]">Solution</h2>
                <p className="mt-4 text-gray-500 leading-relaxed">{p.solution}</p>
              </div>
            )}
            {!hidden.has("results") && p.results && (
              <div>
                <h2 className="text-2xl font-bold text-[#0F2744]">Results</h2>
                <p className="mt-4 text-gray-500 leading-relaxed">{p.results}</p>
              </div>
            )}

            {shownSections.length > 0 && (
              <div className="space-y-8">
                {shownSections.map((s) => (
                  <div key={s.heading}>
                    <h2 className="text-2xl font-bold text-[#0F2744]">{s.heading}</h2>
                    {s.body
                      .split(/\n{2,}/)
                      .map((para) => para.trim())
                      .filter(Boolean)
                      .map((para, i) => (
                        <p key={i} className="mt-4 text-gray-500 leading-relaxed">{para}</p>
                      ))}
                  </div>
                ))}
              </div>
            )}

            {!hidden.has("manufacturing-parameters") && p.spec_table && p.spec_table.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-[#0F2744]">Manufacturing Parameters</h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[520px] border-collapse text-sm">
                    <tbody>
                      {p.spec_table.map((row, i) => (
                        <tr key={`${row.label}-${i}`} className={i % 2 === 0 ? "bg-gray-50" : "bg-white"}>
                          <th scope="row" className="w-1/3 border border-gray-200 px-4 py-2.5 text-left font-medium text-[#0F2744]">{row.label}</th>
                          <td className="border border-gray-200 px-4 py-2.5 text-gray-600">{row.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {!hidden.has("products-used") && validProducts.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-[#0F2744]">Products Used</h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {validProducts.map((prod) => (
                    <li key={prod.slug}>
                      <Link href={productPath(prod.slug)} className="inline-flex rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-sm text-[#0F2744] hover:border-blue-300 hover:text-blue-700 transition-colors">
                        {prod.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!hidden.has("processes-applied") && validServices.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-[#0F2744]">Processes Applied</h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {validServices.map((s) => (
                    <li key={s.slug}>
                      <Link href={`/en/services/${s.slug}`} className="inline-flex rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-sm text-[#0F2744] hover:border-blue-300 hover:text-blue-700 transition-colors">
                        {s.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!hidden.has("related-projects") && validCases.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold text-[#0F2744]">Related Projects</h2>
                <ul className="mt-4 space-y-3">
                  {validCases.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/en/projects/${c.slug}`} className="inline-flex items-center gap-2 text-sm font-medium text-[#0F2744] hover:text-blue-700 transition-colors">
                        {c.title}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <h3 className="font-semibold text-[#0F2744] mb-3">Manufacturing Process</h3>
              <ul className="space-y-2">{processSteps.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-500">
                  <Check className="h-4 w-4 mt-0.5 text-green-600 shrink-0" />
                  <span>{s}</span>
                </li>
              ))}</ul>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <h3 className="font-semibold text-[#0F2744] mb-3">Key Facts</h3>
              <ul className="space-y-2 text-sm text-gray-500">
                {[{ k: "Industry", v: p.industry }, { k: "Client type", v: p.client_type || p.client }].map((f, i) => (
                  <li key={i} className="flex justify-between gap-4">
                    <span className="text-gray-400">{f.k}</span>
                    <span className="font-medium text-[#0F2744] text-right">{f.v}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-[#0F2744] p-5 text-center text-white"><h3 className="font-semibold">Need a Similar Solution?</h3><p className="mt-2 text-xs text-blue-200">Share your project details with us.</p><div className="mt-3"><InquiryForm /></div></div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-16 rounded-xl bg-[#0F2744] p-8 text-center text-white">
          <h2 className="text-2xl font-bold">Start Your Custom Acrylic Project</h2>
          <p className="mt-2 text-blue-200">Tell us about your requirements and receive a detailed proposal within 24 hours.</p>
          <div className="mt-6"><Link href="/en/contact" className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-[#0F2744] hover:bg-blue-50 transition-colors">Request a Quote <ArrowRight className="h-4 w-4" /></Link></div>
        </div>
        </EditableBody>
      </Container>
    </>
  );
}
