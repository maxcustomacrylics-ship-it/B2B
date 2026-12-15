"use client";

import { useMemo, useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import { calculateAcrylicQuote, formatCurrency } from "@/lib/quote";
import type { PricingConfig, QuoteInput, QuoteProcess } from "@/lib/types";
import { quoteDefaults } from "@/data/pricing";

const materialOptions = [
  { value: "clear", label: "Clear acrylic" },
  { value: "colored", label: "Colored acrylic" },
  { value: "frosted", label: "Frosted acrylic" },
  { value: "mirror", label: "Mirror acrylic (× clear)" },
  { value: "fluorescent", label: "Fluorescent acrylic (× clear)" },
  { value: "customColor", label: "Custom colour (× clear)" },
  { value: "specialty", label: "Special-function sheet — quote on request" },
];

const thicknessOptions = [2, 3, 5, 8, 10, 15, 20];

const processGroups: { title: string; unit: string; items: { value: QuoteProcess; label: string }[] }[] = [
  {
    title: "Cutting", unit: "per linear metre",
    items: [
      { value: "laserCutting", label: "Laser cutting" },
      { value: "cncMachining", label: "CNC machining" },
    ],
  },
  {
    title: "Edge finishing", unit: "per linear metre",
    items: [
      { value: "edgePolish", label: "Standard edge polish" },
      { value: "diamondPolish", label: "Diamond edge polish" },
      { value: "flamePolish", label: "Flame polish" },
      { value: "bevel", label: "Bevelled edge" },
    ],
  },
  {
    title: "Surface finishing", unit: "per m²",
    items: [
      { value: "uvSingle", label: "UV printing — one side" },
      { value: "uvDouble", label: "UV printing — both sides" },
      { value: "engraving", label: "Laser engraving" },
      { value: "heatBending", label: "Heat bending" },
    ],
  },
  {
    title: "Assembly", unit: "per piece",
    items: [{ value: "assembly", label: "Bonding & assembly" }],
  },
];

const complexityOptions = [
  { value: "simple", label: "Simple — flat cut, basic holes" },
  { value: "moderate", label: "Moderate — multi-part, standard bonding" },
  { value: "complex", label: "Complex — shaped structure, precision assembly" },
];

const leadTimeOptions = [
  { value: "standard", label: "Standard 10-15 days" },
  { value: "express", label: "Express 7-10 days" },
  { value: "rush", label: "Rush 4-6 days" },
];

export default function QuoteCalculator() {
  const t = useTranslations("quote");
  const [pricingConfig, setPricingConfig] = useState<PricingConfig | null>(null);
  const [form, setForm] = useState<QuoteInput>({
    name: "", email: "", company: "", phone: "",
    materialType: "clear",
    width: quoteDefaults.width,
    height: quoteDefaults.height,
    thickness: quoteDefaults.thickness,
    quantity: quoteDefaults.quantity,
    complexity: "simple",
    processes: [],
    leadTime: "standard",
    message: "",
  });
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [website, setWebsite] = useState("");

  useEffect(() => {
    fetch("/api/admin/pricing", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((config) => config && setPricingConfig(config))
      .catch((error) => console.error("Failed to fetch pricing config:", error));
  }, []);

  const estimate = useMemo(
    () => calculateAcrylicQuote(form, pricingConfig || undefined),
    [form, pricingConfig],
  );

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: ["width", "height", "thickness", "quantity"].includes(name) ? Number(value) : value,
    }));
  };

  const toggleProcess = (value: QuoteProcess) => {
    setForm((current) => ({
      ...current,
      processes: current.processes.includes(value)
        ? current.processes.filter((p) => p !== value)
        : [...current.processes, value],
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setStatus("idle");
    setErrorMessage(null);
    try {
      const payload = new FormData();
      payload.append("params", JSON.stringify({
        ...form,
        estimate: {
          area: estimate.area,
          total: estimate.total,
          totalCNY: estimate.totalCNY,
          pricePerUnit: estimate.pricePerUnit,
          pricePerUnitCNY: estimate.pricePerUnitCNY,
          materialCost: estimate.materialCost,
          cuttingCost: estimate.cuttingCost,
          edgeCost: estimate.edgeCost,
          surfaceCost: estimate.surfaceCost,
          assemblyCost: estimate.assemblyCost,
          setupCost: estimate.setupCost,
          usdRate: estimate.usdRate,
          requiresReview: estimate.requiresReview,
          leadTime: form.leadTime,
        },
      }));
      payload.append("website", website);
      const fileInput = (event.target as HTMLFormElement).querySelector('input[type="file"]') as HTMLInputElement | null;
      if (fileInput?.files?.[0]) payload.append("drawing", fileInput.files[0]);

      const response = await fetch("/api/quote", { method: "POST", body: payload });
      if (!response.ok) {
        const body = await response.json();
        setErrorMessage(body?.error || t("error"));
        setStatus("error");
      } else {
        setStatus("success");
        setForm((current) => ({
          ...current, name: "", email: "", company: "", phone: "", message: "",
        }));
        setWebsite("");
      }
    } catch {
      setErrorMessage(t("error"));
      setStatus("error");
    } finally {
      setLoading(false);
    }
  };

  const selectCls = "block w-full rounded-lg border border-border bg-white px-4 py-2.5 text-sm text-foreground focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20";
  const cnyToUsd = (v: number) => formatCurrency(v / estimate.usdRate);

  return (
    <form onSubmit={handleSubmit} className="rounded-3xl border border-border bg-white p-6 shadow-sm">
      <div aria-hidden="true" className="absolute left-[-9999px] top-[-9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="quote-website-field">Website</label>
        <input type="text" id="quote-website-field" name="website" tabIndex={-1} autoComplete="off"
          value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-foreground">{t("title")}</h2>
            <p className="mt-2 text-sm text-muted">{t("description")}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">{t("materialType")}</label>
              <select name="materialType" value={form.materialType} onChange={handleChange} className={selectCls}>
                {materialOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Thickness (mm)</label>
              <select name="thickness" value={form.thickness} onChange={handleChange} className={selectCls}>
                {thicknessOptions.map((v) => <option key={v} value={v}>{v} mm</option>)}
              </select>
            </div>
            <Input label={t("width") + " (mm)"} name="width" type="number" min={100} max={3000} value={form.width} onChange={handleChange} required />
            <Input label={t("height") + " (mm)"} name="height" type="number" min={100} max={3000} value={form.height} onChange={handleChange} required />
            <Input label={t("quantity")} name="quantity" type="number" min={1} max={10000} value={form.quantity} onChange={handleChange} required />
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">{t("complexity")}</label>
              <select name="complexity" value={form.complexity} onChange={handleChange} className={selectCls}>
                {complexityOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-border p-4 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Processing options</h3>
              <p className="text-xs text-muted mt-1">Select any processes you need — charges are added up per item.</p>
            </div>
            {processGroups.map((group) => (
              <div key={group.title}>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  {group.title} <span className="font-normal normal-case">({group.unit})</span>
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <label key={item.value} className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
                      <input type="checkbox" checked={form.processes.includes(item.value)}
                        onChange={() => toggleProcess(item.value)}
                        className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                      {item.label}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">{t("leadTime")}</label>
            <select name="leadTime" value={form.leadTime} onChange={handleChange} className={selectCls}>
              {leadTimeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          <div className="grid gap-4">
            <Input label={t("name")} name="name" value={form.name} onChange={handleChange} required />
            <Input label={t("email")} name="email" type="email" value={form.email} onChange={handleChange} required />
            <Input label={t("company")} name="company" value={form.company} onChange={handleChange} required />
            <Input label={t("phone")} name="phone" type="tel" value={form.phone} onChange={handleChange} />
            <Textarea label={t("message")} name="message" value={form.message} onChange={handleChange} placeholder={t("message")} rows={4} />
            <div className="rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/50 p-4">
              <label className="block text-sm font-semibold text-foreground mb-1">
                📐 Attach a drawing or reference file (optional)
              </label>
              <p className="text-xs text-muted mb-3">
                PDF, DWG, DXF, AI, STEP, JPG, PNG — max 10 MB. A drawing gets you a far more accurate quotation.
              </p>
              <label className="inline-flex items-center gap-2 rounded-lg bg-white border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-gray-50 cursor-pointer transition-colors shadow-sm">
                Choose File
                <input type="file" name="drawing"
                  accept=".pdf,.dwg,.dxf,.ai,.eps,.step,.iges,.stl,.jpg,.jpeg,.png,.webp" className="hidden" />
              </label>
            </div>
            {status === "error" && <p className="text-sm text-red-500">{errorMessage || t("error")}</p>}
            {status === "success" && (
              <div className="rounded-xl bg-green-50 border border-green-200 p-4 text-green-800">{t("success")}</div>
            )}
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? t("estimating") : t("submit")}
            </Button>
          </div>
        </div>

        <aside className="rounded-3xl bg-primary-50 p-6 text-sm text-foreground">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-foreground">{t("estimateTitle")}</h3>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-gray-500">USD</span>
          </div>
          <div className="mt-6 space-y-3">
            <div className="flex justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm">
              <span>Material (incl. {Math.round((pricingConfig?.wasteRate ?? 0.15) * 100)}% waste)</span>
              <strong>{cnyToUsd(estimate.materialCost)}</strong>
            </div>
            <div className="flex justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm">
              <span>Cutting</span><strong>{cnyToUsd(estimate.cuttingCost)}</strong>
            </div>
            <div className="flex justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm">
              <span>Edge finishing</span><strong>{cnyToUsd(estimate.edgeCost)}</strong>
            </div>
            <div className="flex justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm">
              <span>Surface finishing</span><strong>{cnyToUsd(estimate.surfaceCost)}</strong>
            </div>
            <div className="flex justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm">
              <span>Assembly & packing</span><strong>{cnyToUsd(estimate.assemblyCost)}</strong>
            </div>
            {estimate.setupCost > 0 && (
              <div className="flex justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm">
                <span>Minimum processing charge</span><strong>{cnyToUsd(estimate.setupCost)}</strong>
              </div>
            )}
            <div className="flex justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm">
              <span>Discount ({Math.round(estimate.discountRate * 100)}%)</span>
              <strong>-{cnyToUsd(estimate.discountValue)}</strong>
            </div>
            <div className="flex justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm">
              <span>Complexity ×{estimate.complexityFactor}</span>
              <span>Lead time ×{estimate.leadTimeFactor}</span>
            </div>
          </div>

          <div className="mt-6 rounded-3xl border border-border bg-white p-4 text-sm">
            <div className="flex justify-between text-muted">
              <span>Per piece</span><strong className="text-foreground">{formatCurrency(estimate.pricePerUnit)}</strong>
            </div>
            <div className="flex justify-between text-muted mt-2">
              <span>Order total</span><strong className="text-foreground">{formatCurrency(estimate.total)}</strong>
            </div>
            <p className="mt-2 text-xs text-muted">{t("disclaimer")}</p>
          </div>

          {estimate.requiresReview && (
            <div className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
              <strong>Manual review required.</strong> This configuration (complex structure, specialty sheet,
              printing + assembly, or sample quantity) is an estimate only — our team confirms the final price.
            </div>
          )}

          <div className="mt-6 rounded-3xl bg-white p-4 text-xs text-muted">
            <div className="flex justify-between py-1"><span>{t("width")}</span><span>{form.width} mm</span></div>
            <div className="flex justify-between py-1"><span>{t("height")}</span><span>{form.height} mm</span></div>
            <div className="flex justify-between py-1"><span>Thickness</span><span>{form.thickness} mm</span></div>
            <div className="flex justify-between py-1"><span>{t("quantity")}</span><span>{form.quantity}</span></div>
            <div className="flex justify-between py-1">
              <span>{t("leadTime")}</span><span>{leadTimeOptions.find((o) => o.value === form.leadTime)?.label}</span>
            </div>
            <div className="flex justify-between py-1"><span>Est. area / piece</span><span>{estimate.area} m²</span></div>
          </div>
        </aside>
      </div>
    </form>
  );
}
