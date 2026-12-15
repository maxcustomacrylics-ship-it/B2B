"use client";

import { useState, useEffect } from "react";
import { showToast } from "@/components/admin/Toast";
import FormField from "@/components/admin/FormField";
import { DollarSign, Save } from "lucide-react";
import type { PricingConfig } from "@/lib/types";

const NUM = "block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500";
const LABEL = (key: string) => key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

const PROCESS_UNITS: Record<string, string> = {
  laserCutting: "CNY / linear m", cncMachining: "CNY / linear m",
  edgePolish: "CNY / linear m", diamondPolish: "CNY / linear m",
  flamePolish: "CNY / linear m", bevel: "CNY / linear m",
  uvSingle: "CNY / m²", uvDouble: "CNY / m²", engraving: "CNY / m²",
  heatBending: "CNY / bend m", assembly: "CNY / piece",
};

export default function PricingManager() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<PricingConfig | null>(null);

  useEffect(() => { fetchPricing(); }, []);

  async function fetchPricing() {
    try {
      const res = await fetch("/api/admin/pricing", { cache: "no-store" });
      setForm(await res.json());
    } catch {
      showToast("Failed to load pricing", "error");
    } finally {
      setLoading(false);
    }
  }

  function patch(fn: (draft: PricingConfig) => void) {
    setForm((prev) => {
      if (!prev) return prev;
      const next = JSON.parse(JSON.stringify(prev)) as PricingConfig;
      fn(next);
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) showToast("Pricing saved — the calculator picks it up on next page load");
      else showToast("Failed to update pricing", "error");
    } catch {
      showToast("Failed to update pricing", "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !form) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 text-sm text-blue-900">
        All rates are in <strong>CNY (RMB)</strong>. The calculator converts to USD for display using the
        exchange rate below. Changing a rate here takes effect as soon as the quote page is reloaded — no code change needed.
      </div>

      {/* Exchange rate + general charges */}
      <section className="rounded-xl bg-white shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <DollarSign className="h-5 w-5" /> General
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FormField label="USD exchange rate (CNY per 1 USD)">
            <input type="number" step="0.01" value={form.usdRate} onChange={(e) => patch((d) => { d.usdRate = Number(e.target.value); })} className={NUM} />
          </FormField>
          <FormField label="Material waste allowance (0.15 = +15%)">
            <input type="number" step="0.01" value={form.wasteRate} onChange={(e) => patch((d) => { d.wasteRate = Number(e.target.value); })} className={NUM} />
          </FormField>
          <FormField label="Minimum processing fee / order (CNY)">
            <input type="number" value={form.minimumProcessingFee} onChange={(e) => patch((d) => { d.minimumProcessingFee = Number(e.target.value); })} className={NUM} />
          </FormField>
          <FormField label="UV minimum print fee / order (CNY)">
            <input type="number" value={form.uvMinimumFee} onChange={(e) => patch((d) => { d.uvMinimumFee = Number(e.target.value); })} className={NUM} />
          </FormField>
          <FormField label="Packaging per piece (CNY, placeholder)">
            <input type="number" value={form.packagingPerPiece} onChange={(e) => patch((d) => { d.packagingPerPiece = Number(e.target.value); })} className={NUM} />
          </FormField>
        </div>
      </section>

      {/* Sheet prices by thickness */}
      <section className="rounded-xl bg-white shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-1">Cast Acrylic Sheet — CNY / m²</h2>
        <p className="text-xs text-gray-500 mb-4">Fresh cast material. These are selling rates, not purchase costs.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-gray-500">
              <th className="pb-2">Thickness (mm)</th><th className="pb-2">Clear</th><th className="pb-2">Colored</th><th className="pb-2">Frosted</th>
            </tr></thead>
            <tbody>
              {Object.entries(form.materialRates).sort((a, b) => Number(a[0]) - Number(b[0])).map(([thickness, rates]) => (
                <tr key={thickness} className="border-t border-gray-100">
                  <td className="py-2 font-medium">{thickness}</td>
                  {(["clear", "colored", "frosted"] as const).map((colour) => (
                    <td key={colour} className="py-2 pr-3">
                      <input type="number" value={rates[colour]}
                        onChange={(e) => patch((d) => { d.materialRates[thickness][colour] = Number(e.target.value); })}
                        className={`${NUM} w-24`} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Object.entries(form.specialtyMultipliers).map(([key, value]) => (
            <FormField key={key} label={`${LABEL(key)} × (vs clear)`}>
              <input type="number" step="0.01" value={value}
                onChange={(e) => patch((d) => { d.specialtyMultipliers[key] = Number(e.target.value); })}
                className={NUM} />
            </FormField>
          ))}
        </div>
      </section>

      {/* Processing rates */}
      <section className="rounded-xl bg-white shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Processing Rates (CNY)</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(form.processRates).map(([key, value]) => (
            <FormField key={key} label={`${LABEL(key)} (${PROCESS_UNITS[key] || "CNY"})`}>
              <input type="number" step="0.5" value={value}
                onChange={(e) => patch((d) => { d.processRates[key] = Number(e.target.value); })}
                className={NUM} />
            </FormField>
          ))}
        </div>
      </section>

      {/* Complexity */}
      <section className="rounded-xl bg-white shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Complexity Multipliers</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {Object.entries(form.complexityRates).map(([key, value]) => (
            <FormField key={key} label={LABEL(key)}>
              <input type="number" step="0.01" value={value}
                onChange={(e) => patch((d) => { d.complexityRates[key] = Number(e.target.value); })}
                className={NUM} />
            </FormField>
          ))}
        </div>
      </section>

      {/* Lead time */}
      <section className="rounded-xl bg-white shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Lead Time Multipliers</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {Object.entries(form.leadTimeMultipliers).map(([key, value]) => (
            <FormField key={key} label={LABEL(key)}>
              <input type="number" step="0.01" value={value}
                onChange={(e) => patch((d) => { d.leadTimeMultipliers[key] = Number(e.target.value); })}
                className={NUM} />
            </FormField>
          ))}
        </div>
      </section>

      {/* Quantity discounts */}
      <section className="rounded-xl bg-white shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quantity Discounts</h2>
        <div className="space-y-3">
          {form.quantityDiscounts.map((discount, index) => (
            <div key={index} className="flex gap-4 items-end">
              <FormField label="Min Quantity" className="flex-1">
                <input type="number" value={discount.min}
                  onChange={(e) => patch((d) => { d.quantityDiscounts[index].min = Number(e.target.value); })}
                  className={NUM} />
              </FormField>
              <FormField label="Discount (0.12 = 12%)" className="flex-1">
                <input type="number" step="0.01" value={discount.rate}
                  onChange={(e) => patch((d) => { d.quantityDiscounts[index].rate = Number(e.target.value); })}
                  className={NUM} />
              </FormField>
              <button type="button"
                onClick={() => patch((d) => { d.quantityDiscounts.splice(index, 1); })}
                className="text-sm px-3 py-2 rounded bg-red-600 text-white hover:bg-red-700">Remove</button>
            </div>
          ))}
          <button type="button"
            onClick={() => patch((d) => { d.quantityDiscounts.push({ min: 100, rate: 0 }); })}
            className="text-sm px-3 py-1 rounded bg-primary-600 text-white hover:bg-primary-700">+ Add Tier</button>
        </div>
      </section>

      <button type="submit" disabled={saving}
        className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50">
        <Save className="h-4 w-4" />{saving ? "Saving..." : "Save Pricing"}
      </button>
    </form>
  );
}
