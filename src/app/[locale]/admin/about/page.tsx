"use client";

import { useState, useEffect } from "react";
import { showToast } from "@/components/admin/Toast";
import { Save, Type, Image } from "lucide-react";
import SettingsImageField from "@/components/admin/SettingsImageField";

export default function AdminAboutPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    try {
      const res = await fetch("/api/admin/settings");
      const d = await res.json();
      setForm({
        aboutHeroH1: d.aboutHeroH1 || "About Max Custom Acrylics",
        aboutHeroSub: d.aboutHeroSub || "We help businesses develop custom acrylic products through engineering support, coordinated manufacturing and quality-focused project management.",
        aboutWhoH2: d.aboutWhoH2 || "Who We Are",
        aboutWhoP1: d.aboutWhoP1 || "We help international businesses develop custom acrylic products by combining engineering expertise with coordinated production management.",
        aboutWhoP2: d.aboutWhoP2 || "Rather than operating a single facility, we work with specialized production partners — each selected for their expertise in specific acrylic fabrication processes.",
        aboutWhy1Title: d.aboutWhy1Title || "Engineering Support",
        aboutWhy1Desc: d.aboutWhy1Desc || "Design review and manufacturability analysis for every project.",
        aboutWhy2Title: d.aboutWhy2Title || "Flexible Production",
        aboutWhy2Desc: d.aboutWhy2Desc || "From prototypes to full production runs with consistent quality.",
        aboutWhy3Title: d.aboutWhy3Title || "Quality Control",
        aboutWhy3Desc: d.aboutWhy3Desc || "Multi-stage inspection with documented reports at every checkpoint.",
        aboutWhy4Title: d.aboutWhy4Title || "Responsive Communication",
        aboutWhy4Desc: d.aboutWhy4Desc || "Clear updates and timely responses throughout your project.",
        aboutQualityH2: d.aboutQualityH2 || "Our Quality System",
        aboutQualitySub: d.aboutQualitySub || "Every project goes through a documented quality control process — from material verification to final inspection before shipment.",
        aboutQs1: d.aboutQs1 || "Incoming Material Inspection",
        aboutQs2: d.aboutQs2 || "Sample Approval",
        aboutQs3: d.aboutQs3 || "In-Process Quality Check",
        aboutQs4: d.aboutQs4 || "Final Inspection",
        aboutQs5: d.aboutQs5 || "Packaging Control",
        aboutStep1Title: d.aboutStep1Title || "Share Your Requirements",
        aboutStep1Desc: d.aboutStep1Desc || "Send us your drawings or project brief.",
        aboutStep2Title: d.aboutStep2Title || "Engineering Review",
        aboutStep2Desc: d.aboutStep2Desc || "We assess manufacturability and provide a quotation.",
        aboutStep3Title: d.aboutStep3Title || "Production Coordination",
        aboutStep3Desc: d.aboutStep3Desc || "We manage manufacturing and quality inspection.",
        aboutStep4Title: d.aboutStep4Title || "Delivery",
        aboutStep4Desc: d.aboutStep4Desc || "Products are packed and shipped to your destination.",
        aboutHeroImg: d.aboutHeroImg || "",
        aboutWhoImg: d.aboutWhoImg || "",
      });
    } catch { showToast("Failed to load", "error"); }
    finally { setLoading(false); }
  }

  function update(f: string, v: string) { setForm((p) => ({ ...p, [f]: v })); }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      if (res.ok) showToast("About page saved");
      else showToast("Save failed", "error");
    } catch { showToast("Save failed", "error"); }
    finally { setSaving(false); }
  }

  if (loading) return <div className="flex items-center justify-center py-20"><div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" /></div>;

  const inp = "block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";
  const sec = "rounded-xl bg-white shadow-sm border border-gray-200 p-6";

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div><h1 className="text-2xl font-bold text-gray-900">About Page</h1><p className="mt-1 text-sm text-gray-500">Edit the About page content</p></div>
        <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"><Save className="h-4 w-4" />{saving ? "Saving..." : "Save All"}</button>
      </div>

      <div className="space-y-6">
        {/* Hero */}
        <div className={sec}><h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2"><Type className="h-5 w-5 text-blue-600" /> Hero Section</h2>
          <div className="grid gap-4"><div><label className="block text-sm font-medium text-gray-700 mb-1">H1 Title</label><input type="text" value={form.aboutHeroH1} onChange={(e) => update("aboutHeroH1", e.target.value)} className={inp} /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Description</label><textarea value={form.aboutHeroSub} onChange={(e) => update("aboutHeroSub", e.target.value)} rows={2} className={inp} /></div></div>
        </div>

        {/* Who We Are */}
        <div className={sec}><h2 className="text-lg font-semibold text-gray-900 mb-4">Who We Are</h2>
          <div className="grid gap-4"><div><label className="block text-sm font-medium text-gray-700 mb-1">H2 Title</label><input type="text" value={form.aboutWhoH2} onChange={(e) => update("aboutWhoH2", e.target.value)} className={inp} /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Paragraph 1</label><textarea value={form.aboutWhoP1} onChange={(e) => update("aboutWhoP1", e.target.value)} rows={2} className={inp} /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Paragraph 2</label><textarea value={form.aboutWhoP2} onChange={(e) => update("aboutWhoP2", e.target.value)} rows={2} className={inp} /></div></div>
        </div>

        {/* Why Work With Us */}
        <div className={sec}><h2 className="text-lg font-semibold text-gray-900 mb-4">Why Work With Us (4 Cards)</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {[1,2,3,4].map((n) => (<div key={n} className="border border-gray-200 rounded-lg p-4"><p className="text-xs font-medium text-gray-400 mb-2">Card {n}</p>
              <div className="space-y-2"><input type="text" value={form[`aboutWhy${n}Title`]} onChange={(e) => update(`aboutWhy${n}Title`, e.target.value)} className={inp} placeholder="Title" />
                <input type="text" value={form[`aboutWhy${n}Desc`]} onChange={(e) => update(`aboutWhy${n}Desc`, e.target.value)} className={inp} placeholder="Description" /></div></div>))}
          </div>
        </div>

        {/* Quality System */}
        <div className={sec}><h2 className="text-lg font-semibold text-gray-900 mb-4">Quality System</h2>
          <div className="grid gap-4"><div><label className="block text-sm font-medium text-gray-700 mb-1">H2 Title</label><input type="text" value={form.aboutQualityH2} onChange={(e) => update("aboutQualityH2", e.target.value)} className={inp} /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Subtitle</label><input type="text" value={form.aboutQualitySub} onChange={(e) => update("aboutQualitySub", e.target.value)} className={inp} /></div>
            <div className="grid gap-2 sm:grid-cols-5">{[1,2,3,4,5].map((n) => (<input key={n} type="text" value={form[`aboutQs${n}`]} onChange={(e) => update(`aboutQs${n}`, e.target.value)} className={inp} placeholder={`Step ${n}`} />))}</div></div>
        </div>

        {/* How We Work */}
        <div className={sec}><h2 className="text-lg font-semibold text-gray-900 mb-4">How We Work (4 Steps)</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {[1,2,3,4].map((n) => (<div key={n} className="border border-gray-200 rounded-lg p-4"><p className="text-xs font-medium text-gray-400 mb-2">Step {n}</p>
              <div className="space-y-2"><input type="text" value={form[`aboutStep${n}Title`]} onChange={(e) => update(`aboutStep${n}Title`, e.target.value)} className={inp} placeholder="Title" />
                <input type="text" value={form[`aboutStep${n}Desc`]} onChange={(e) => update(`aboutStep${n}Desc`, e.target.value)} className={inp} placeholder="Description" /></div></div>))}
          </div>
        </div>
        {/* Images */}
        <div className={sec}>
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2"><Image className="h-5 w-5 text-blue-600" /> Page Images</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SettingsImageField label="Hero Banner (full-width)" value={form.aboutHeroImg || ""} onChange={(v) => update("aboutHeroImg", v)} />
            <SettingsImageField label="Who We Are (side image)" value={form.aboutWhoImg || ""} onChange={(v) => update("aboutWhoImg", v)} />
          </div>
        </div>
      </div>
    </div>
  );
}
