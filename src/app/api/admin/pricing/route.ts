import { NextResponse } from "next/server";
import { getPricingConfig, savePricingConfig } from "@/lib/data-store";
import { withAdminWrite } from "@/lib/admin-api";
import { requireAdmin } from "@/lib/auth";
import type { PricingConfig } from "@/lib/types";

export const dynamic = "force-dynamic";

// GET is public — the quote calculator needs pricing rates
export async function GET() {
  try {
    const config = await getPricingConfig();
    return NextResponse.json(config);
  } catch (error) {
    console.error("[api] GET /admin/pricing:", error);
    return NextResponse.json({ error: "Failed to fetch pricing" }, { status: 500 });
  }
}

// PUT requires admin auth
export async function PUT(request: Request) {
  const unauth = await requireAdmin();
  if (unauth) return unauth;

  const body = await request.json();
  const current = await getPricingConfig();
  const config: PricingConfig = {
    usdRate: Number(body.usdRate) > 0 ? Number(body.usdRate) : current.usdRate,
    materialRates: body.materialRates || current.materialRates,
    specialtyMultipliers: body.specialtyMultipliers || current.specialtyMultipliers,
    processRates: body.processRates || current.processRates,
    complexityRates: body.complexityRates || current.complexityRates,
    leadTimeMultipliers: body.leadTimeMultipliers || current.leadTimeMultipliers,
    quantityDiscounts: body.quantityDiscounts || current.quantityDiscounts,
    wasteRate: Number.isFinite(Number(body.wasteRate)) ? Number(body.wasteRate) : current.wasteRate,
    minimumProcessingFee: Number.isFinite(Number(body.minimumProcessingFee)) ? Number(body.minimumProcessingFee) : current.minimumProcessingFee,
    uvMinimumFee: Number.isFinite(Number(body.uvMinimumFee)) ? Number(body.uvMinimumFee) : current.uvMinimumFee,
    packagingPerPiece: Number.isFinite(Number(body.packagingPerPiece)) ? Number(body.packagingPerPiece) : current.packagingPerPiece,
  };

  return withAdminWrite(async () => {
    await savePricingConfig(config);
    return { message: "Pricing updated successfully", config };
  });
}
