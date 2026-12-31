import EditableBody from "@/components/shared/EditableBody";
import type { Metadata } from "next";
import { withPageSeo, getPageSeoOverride, pickSeoH1, pickSeoIntro } from "@/lib/page-seo-overrides";
import Link from "next/link";
import Container from "@/components/ui/Container";
import SchemaOrg from "@/components/shared/SchemaOrg";
import { generateOrganizationSchema, generateWebSiteSchema, generateFAQSchema } from "@/lib/schema";
import { getBlogPosts, getCaseStudies, getProducts, getSettings } from "@/lib/data-store";
import FeaturedProducts from "@/components/products/FeaturedProducts";
import { blogPath } from "@/lib/urls";
import { buildHomeFaqs } from "@/data/home-faq";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  return withPageSeo("/en", {
  // `absolute` bypasses every template in the stack. The homepage is the one
  // route whose metadata stack is too short for the locale layout template to
  // be stashed, so it needs to own its title outright.
  title: {
    absolute: "Custom Acrylic Products & Sourcing | Max Custom Acrylics",
  },
  description:
    "Custom acrylic products made to your drawings — laser cutting, CNC machining, UV printing, bonding and polishing. Managed from review to delivery.",
});
}

export default async function HomePage() {
  const posts = await getBlogPosts();
  const projects = await getCaseStudies();
  const products = await getProducts();
  const s = await getSettings();
  const seo = await getPageSeoOverride("/en");

  const orgSchema = generateOrganizationSchema(s);
  const webSiteSchema = generateWebSiteSchema();

  // The FAQ list is defined once and used twice: the visible accordion below
  // and the FAQPage schema. Keeping them on the same array is what stops the
  // structured data from drifting away from the text on the page. Four of the
  // questions can be reworded from the admin area (Settings → FAQ).
  const faqs = buildHomeFaqs(s);

  return (
    <>
      <SchemaOrg data={[orgSchema, webSiteSchema, generateFAQSchema(faqs.map((f) => ({ question: f.q, answer: f.a })))]} />
      <div className="bg-white text-slate-900">

      {/* ========== 1. HERO ========== */}
      <section className="relative bg-slate-900 overflow-hidden" aria-labelledby="hero-heading">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0F2744] via-[#1a3a5c] to-slate-900" />
        <div className="absolute inset-0 opacity-10">
          <div className="grid grid-cols-4 gap-1 h-full">
            {Array.from({length:12}).map((_,i)=>(<div key={i} className={`${i%3===0?'bg-blue-400':i%3===1?'bg-sky-400':'bg-indigo-400'} rounded-sm opacity-20`} />))}
          </div>
        </div>
        <Container className="relative py-20 lg:py-28 text-center">
          <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-300 tracking-wide mb-4">{s.heroBadge || "Engineering & Project Partner"}</span>
          <h1 id="hero-heading" className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[56px] lg:leading-tight">
            {pickSeoH1("/en", s.heroHeadline || "Custom Acrylic Products Designed Around Your Business", seo)}
          </h1>
          <p className="mt-5 text-base text-blue-200 leading-relaxed sm:text-lg max-w-[560px] mx-auto">
            {pickSeoIntro("/en", s.heroSubheadline || "From concept to delivery, we coordinate custom acrylic production for retail, commercial and industrial buyers.", seo)}
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/en/contact" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-semibold text-[#0F2744] hover:bg-blue-50 transition-colors shadow-sm">Request a Quote<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></Link>
            <Link href="/en/products" className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-white/30 bg-transparent px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors">View Products<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></Link>
            <Link href="/en/quote" className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 px-7 py-3.5 text-sm font-semibold text-white hover:bg-blue-400 transition-colors shadow-sm">Estimate Price<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></Link>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {["Low MOQ · From 1 Piece", "Prototype in 7 Days", "24h Quotation"].map((b) => (
              <span key={b} className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-blue-200">
                <svg className="h-3.5 w-3.5 text-emerald-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>{b}
              </span>
            ))}
          </div>
        </Container>
      </section>

      {/* ========== 2. SMALL BATCH CUSTOM ========== */}
      <EditableBody path={`/en`} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <section className="bg-white" aria-labelledby="smallbatch-heading">
        <Container className="py-[120px]">
          <div className="text-center max-w-[560px] mx-auto mb-12">
            <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 tracking-wide mb-4">Small Batch Custom Manufacturing</span>
            <h2 id="smallbatch-heading" className="text-3xl font-bold tracking-tight text-[#0F2744] sm:text-4xl">{s.sbTitle || "Small Batch? No Problem."}</h2>
            <p className="mt-4 text-gray-500 leading-relaxed">{s.sbSub || "From one-piece prototypes to small production runs — no minimum order barriers, the same engineering and quality control. Sample fees are credited toward your first bulk order."}</p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mx-auto">
            {[
              { num: s.sb1Num || "1+", label: s.sb1Label || "Minimum Order Qty" },
              { num: s.sb2Num || "7", label: s.sb2Label || "Days Rapid Prototype" },
              { num: s.sb3Num || "10-18", label: s.sb3Label || "Days Batch Production" },
              { num: s.sb4Num || "24h", label: s.sb4Label || "Quote Response" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-gray-200 bg-gray-50 p-8 text-center">
                <p className="text-4xl sm:text-5xl font-bold text-[#0F2744]">{stat.num}</p>
                <p className="mt-3 text-sm text-gray-500">{stat.label}</p>
              </div>
            ))}
          </div>
          <div className="mt-12 text-center">
            <Link href="/en/contact" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F2744] px-8 py-4 text-sm font-semibold text-white hover:bg-blue-800 transition-colors shadow-sm">{s.sbCta || "Get Your Small-Batch Quote"}<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></Link>
          </div>
        </Container>
      </section>

      {/* ========== 3. PRODUCT CATEGORIES ========== */}
      <section className="bg-gray-50" aria-labelledby="categories-heading">
        <Container className="py-[120px]">
          <div className="max-w-[520px] mb-12">
            <h2 id="categories-heading" className="text-3xl font-bold tracking-tight text-[#0F2744] sm:text-4xl">{s.catTitle || "What We Supply"}</h2>
            <p className="mt-3 text-gray-500 leading-relaxed">{s.catSub || "Browse our range of custom acrylic products designed for commercial and industrial applications."}</p>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: "Custom Acrylic Displays", slug: "/en/products/acrylic-displays-2", color: "from-sky-100 to-sky-200/60", imgKey: "catImg2" },
              { title: "Custom Acrylic Boxes", slug: "/en/products/acrylic-boxes-2", color: "from-indigo-100 to-indigo-200/60", imgKey: "catImg3" },
              { title: "Custom Acrylic Signs", slug: "/en/products/acrylic-signs-2", color: "from-emerald-100 to-emerald-200/60", imgKey: "catImg4" },
              { title: "Custom Acrylic Shelves & Trays", slug: "/en/products/acrylic-trays-shelves", color: "from-amber-100 to-amber-200/60", imgKey: "catImg5" },
              { title: "Custom Acrylic Protective Products", slug: "/en/products/protective-products-2", color: "from-purple-100 to-purple-200/60", imgKey: "catImg6" },
              { title: "Acrylic Furniture", slug: "/en/products/acrylic-furniture", color: "from-teal-100 to-teal-200/60", imgKey: "catImg8" },
              { title: "Custom Acrylic Trophies", slug: "/en/products/acrylic-trophies", color: "from-yellow-100 to-yellow-200/60", imgKey: "catImg9" },
              { title: "Custom Acrylic Accessories", slug: "/en/products/acrylic-accessories", color: "from-orange-100 to-orange-200/60", imgKey: "catImg10" },
              { title: "Custom Acrylic Keychain", slug: "/en/products/custom-acrylic-keychain", color: "from-rose-100 to-rose-200/60", imgKey: "catImg11" },
              { title: "Custom Acrylic Parts", slug: "/en/products/custom-acrylic-parts", color: "from-blue-100 to-blue-200/60", imgKey: "catImg1" },
            ].map((cat) => (
              <Link key={cat.slug} href={cat.slug} className="group rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-all">
                <div className={`relative overflow-hidden bg-gradient-to-br ${cat.color}`} style={{ paddingBottom: "100%" }}>
                  {s[cat.imgKey] ? <img src={s[cat.imgKey]} alt={cat.title} className="absolute top-0 left-0 w-full h-full object-contain" style={{ position: "absolute" }} /> : <div className="absolute inset-0 flex items-center justify-center"><svg className="w-12 h-12 text-gray-400/20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></div>}
                </div>
                <div className="p-5">
                  <h3 className="text-base font-semibold text-[#0F2744] group-hover:text-blue-700 transition-colors">{cat.title}</h3>
                  <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-[#0F2744] group-hover:text-blue-700 transition-colors">Explore Collection<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* ========== 4. FEATURED PRODUCTS ========== */}
      <FeaturedProducts products={products} />

      {/* ========== 5. WHY CHOOSE US ========== */}
      <section className="bg-white" aria-labelledby="why-heading">
        <Container className="py-[120px]">
          <div className="max-w-[520px] mb-12">
            <h2 id="why-heading" className="text-3xl font-bold tracking-tight text-[#0F2744] sm:text-4xl">{s.whyTitle || "Why Choose Max Custom Acrylics"}</h2>
            <p className="mt-3 text-gray-500 leading-relaxed">{s.whySub || "Engineering-driven approach with quality management throughout your project."}</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: s.why1Title || "Fully Customized", desc: s.why1Desc || "Every product manufactured to your exact specifications.", color: "from-blue-100 to-blue-200/50", imgKey: "whyImg1" },
              { title: s.why2Title || "Premium Materials", desc: s.why2Desc || "High-clarity cast and extruded acrylic options.", color: "from-sky-100 to-sky-200/50", imgKey: "whyImg2" },
              { title: s.why3Title || "OEM & ODM Support", desc: s.why3Desc || "Custom manufacturing for your brand requirements.", color: "from-indigo-100 to-indigo-200/50", imgKey: "whyImg3" },
              { title: s.why4Title || "Worldwide Delivery", desc: s.why4Desc || "Export-ready packaging to over 30 countries.", color: "from-emerald-100 to-emerald-200/50", imgKey: "whyImg4" },
            ].map((item) => (
              <div key={item.title} className="text-center">
                <div className={`w-40 h-40 sm:w-56 sm:h-56 lg:w-72 lg:h-72 mx-auto rounded-2xl bg-gradient-to-br ${item.color} relative overflow-hidden`}>
                  {s[item.imgKey] ? <img src={s[item.imgKey]} alt={item.title} style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : <div className="absolute inset-0 flex items-center justify-center"><svg className="w-16 h-16 text-gray-400/25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></div>}
                </div>
                <h3 className="mt-4 text-sm font-semibold text-[#0F2744]">{item.title}</h3>
                <p className="mt-1 text-sm text-gray-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ========== 6. CAPABILITIES ========== */}
      <section className="bg-gray-50" aria-labelledby="cap-heading">
        <Container className="py-[120px]">
          <div className="max-w-[520px] mb-12">
            <h2 id="cap-heading" className="text-3xl font-bold tracking-tight text-[#0F2744] sm:text-4xl">{s.capTitle || "Manufacturing Capabilities"}</h2>
            <p className="mt-3 text-gray-500 leading-relaxed">{s.capSub || "Comprehensive acrylic fabrication coordinated through engineering and quality management."}</p>
          </div>
          <div className="flex gap-5 overflow-x-auto pb-4 -mx-4 px-4 snap-x">
            {[
              { title: "Materials", slug: "/en/materials", color: "from-slate-100 to-slate-200/60", imgKey: "capImg1" },
              { title: "Laser Cutting", slug: "/en/services/laser-cutting", color: "from-blue-100 to-blue-200/60", imgKey: "capImg2" },
              { title: "CNC Machining", slug: "/en/services/cnc-machining", color: "from-indigo-100 to-indigo-200/60", imgKey: "capImg3" },
              { title: "Diamond Polishing", slug: "/en/services/diamond-polishing", color: "from-amber-100 to-amber-200/60", imgKey: "capImg4" },
              { title: "UV Printing", slug: "/en/services/uv-printing", color: "from-purple-100 to-purple-200/60", imgKey: "capImg5" },
              { title: "Assembly & Packaging", slug: "/en/services/bonding-assembly", color: "from-emerald-100 to-emerald-200/60", imgKey: "capImg6" },
              { title: "Quality Control", slug: "/en/services/oem-project-support", color: "from-teal-100 to-teal-200/60", imgKey: "capImg7" },
            ].map((cap) => (
              <Link key={cap.title} href={cap.slug} className="group flex-shrink-0 w-[220px] snap-start rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-all">
                <div className={`aspect-[4/3] bg-gradient-to-br ${cap.color} relative overflow-hidden`}>
                  {s[cap.imgKey] ? <img src={s[cap.imgKey]} alt={cap.title} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" /> : <div className="absolute inset-0 flex items-center justify-center"><svg className="w-10 h-10 text-gray-400/25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></div>}
                </div>
                <div className="p-4">
                  <h3 className="text-sm font-semibold text-[#0F2744] group-hover:text-blue-700 transition-colors">{cap.title}</h3>
                  <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#0F2744] group-hover:text-blue-700 transition-colors">View Capability<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* ========== 7. FEATURED PROJECTS ========== */}
      <section className="bg-white" aria-labelledby="projects-heading">
        <Container className="py-[120px]">
          <div className="max-w-[520px] mb-12">
            <h2 id="projects-heading" className="text-3xl font-bold tracking-tight text-[#0F2744] sm:text-4xl">{s.projTitle || "Featured Projects"}</h2>
            <p className="mt-3 text-gray-500 leading-relaxed">{s.projSub || "Custom acrylic solutions delivered for clients worldwide."}</p>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {projects[0] && (
              <Link href={`/en/projects/${projects[0].slug}`} className="group relative rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow lg:row-span-2">
                <div className="aspect-[4/5] lg:aspect-auto lg:h-full bg-gradient-to-br from-blue-100 to-blue-200/50 flex items-center justify-center">
                  {projects[0].image ? <img src={projects[0].image} alt={projects[0].title} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-700" /> : <svg className="w-16 h-16 text-gray-300/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>}
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/70 via-black/30 to-transparent">
                  <span className="text-xs font-medium text-blue-200">{projects[0].industry}</span>
                  <h3 className="mt-1 text-lg font-semibold text-white">{projects[0].title}</h3>
                  <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-white">View Project<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span>
                </div>
              </Link>
            )}
            <div className="grid gap-6">
              {projects.slice(1, 3).map((p, i) => (
                <Link key={p.slug} href={`/en/projects/${p.slug}`} className="group rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow flex">
                  <div className={`w-2/5 bg-gradient-to-br flex items-center justify-center shrink-0 ${["from-sky-100 to-sky-200/50","from-indigo-100 to-indigo-200/50"][i]}`}>
                    {p.image ? <img src={p.image} alt={p.title} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" /> : <svg className="w-8 h-8 text-gray-300/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>}
                  </div>
                  <div className="p-4 flex flex-col justify-center flex-1">
                    <span className="text-xs text-gray-400">{p.industry}</span>
                    <h3 className="mt-1 text-sm font-semibold text-[#0F2744] group-hover:text-blue-700 transition-colors line-clamp-2">{p.title}</h3>
                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#0F2744] group-hover:text-blue-700 transition-colors">View Project<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* ========== 8. PROCESS ========== */}
      <section className="bg-gray-50" aria-labelledby="process-heading">
        <Container className="py-[120px]">
          <div className="max-w-[520px] mb-12">
            <h2 id="process-heading" className="text-3xl font-bold tracking-tight text-[#0F2744] sm:text-4xl">{s.procTitle || "How We Work"}</h2>
            <p className="mt-3 text-gray-500 leading-relaxed">{s.procSub || "A proven process from your initial inquiry to final delivery."}</p>
          </div>
          <div className="flex flex-wrap items-start justify-center gap-2 sm:gap-3 max-w-4xl mx-auto">
            {[
              { step: "01", title: "Inquiry", icon: "💬" },
              { step: "02", title: "Design", icon: "📐" },
              { step: "03", title: "Prototype", icon: "🔬" },
              { step: "04", title: "Production", icon: "⚙️" },
              { step: "05", title: "Delivery", icon: "🚢" },
            ].map((s, i) => (
              <div key={s.step} className="flex items-center">
                <div className="flex flex-col items-center text-center w-[90px] sm:w-[110px]">
                  <span className="text-5xl sm:text-6xl">{s.icon}</span>
                  <span className="mt-3 text-xs font-bold text-gray-300 tracking-wider">{s.step}</span>
                  <span className="mt-2 text-sm font-semibold text-[#0F2744]">{s.title}</span>
                </div>
                {i < 4 && <span className="text-2xl text-gray-300 mx-1 sm:mx-2 mb-8">→</span>}
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ========== 9. INSIGHTS ========== */}
      <section className="bg-white" aria-labelledby="insights-heading">
        <Container className="py-[120px]">
          <div className="flex items-end justify-between mb-12">
            <div className="max-w-[520px]">
              <h2 id="insights-heading" className="text-3xl font-bold tracking-tight text-[#0F2744] sm:text-4xl">{s.insTitle || "Industry Insights"}</h2>
              <p className="mt-3 text-gray-500 leading-relaxed">{s.insSub || "Practical guides and design ideas for custom acrylic projects."}</p>
            </div>
            <Link href="/en/blog" className="hidden sm:inline-flex items-center gap-2 text-sm font-semibold text-[#0F2744] hover:text-blue-700 transition-colors shrink-0">View All Articles<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></Link>
          </div>
          <div className="grid gap-8 sm:grid-cols-2">
            {posts.slice(0, 2).map((post) => (
              <Link key={post.slug} href={blogPath(post.slug)} className="group rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                <div className="aspect-[16/9] bg-gradient-to-br from-blue-50 to-gray-100 flex items-center justify-center">
                  {post.images?.[0] ? <img src={post.images[0]} alt={post.title} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" /> : <svg className="w-12 h-12 text-gray-300/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>}
                </div>
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-[#0F2744] group-hover:text-blue-700 transition-colors line-clamp-2">{post.title}</h3>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-[#0F2744] group-hover:text-blue-700 transition-colors">Read More<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* ========== 10. FAQ ========== */}
      <section className="bg-gray-50" aria-labelledby="faq-heading">
        <Container className="py-[120px]">
          <div className="max-w-[520px] mb-12">
            <h2 id="faq-heading" className="text-3xl font-bold tracking-tight text-[#0F2744] sm:text-4xl">Frequently Asked Questions</h2>
          </div>
          <div className="max-w-3xl grid gap-4 sm:grid-cols-2">
            {faqs.map((faq, i) => (
              <details key={i} className="group rounded-xl border border-gray-200 bg-white [&_summary::-webkit-details-marker]:hidden">
                <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-[#0F2744] list-none flex items-start justify-between gap-3">
                  <span>{faq.q}</span>
                  <span className="shrink-0 text-gray-400 group-open:hidden text-lg leading-none mt-0.5">+</span>
                  <span className="shrink-0 text-gray-400 hidden group-open:block text-lg leading-none mt-0.5">−</span>
                </summary>
                <p className="px-5 pb-4 text-sm text-gray-500 leading-relaxed">{faq.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* ========== 11. FINAL CTA ========== */}
      </EditableBody>
      <section className="bg-[#0F2744]" aria-labelledby="cta-heading">
        <Container className="py-[120px] text-center">
          <h2 id="cta-heading" className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">{s.ctaTitle || "Let's Build Your Next Acrylic Project"}</h2>
          <p className="mt-5 text-lg text-blue-200 leading-relaxed max-w-[560px] mx-auto">{s.ctaSub || "Tell us your ideas and we'll provide the right acrylic solution."}</p>
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/en/contact" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-8 py-4 text-sm font-semibold text-[#0F2744] hover:bg-blue-50 transition-colors shadow-sm">Request a Quote<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></Link>
            <Link href="/en/contact" className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-white/30 bg-transparent px-8 py-4 text-sm font-semibold text-white hover:bg-white/10 transition-colors"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg>Upload Your Drawing</Link>
          </div>
          <p className="mt-8 text-sm text-blue-300/70">Low MOQ from 1 piece · 7-day prototype · 24h quote response</p>
        </Container>
      </section>

    </div>
    </>
  );
}
