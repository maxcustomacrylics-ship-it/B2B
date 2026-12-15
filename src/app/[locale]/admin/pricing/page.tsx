import type { Metadata } from "next";
import PricingManager from "@/components/admin/PricingManager";

export const metadata: Metadata = { title: "Pricing — Admin" };

export default function AdminPricingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Quote Calculator Pricing</h1>
        <p className="mt-1 text-sm text-gray-500">
          Export-market rate card (CNY based). Changes apply to the public quote calculator on next page load.
        </p>
      </div>
      <PricingManager />
    </div>
  );
}
