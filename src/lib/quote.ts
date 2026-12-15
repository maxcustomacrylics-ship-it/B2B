import defaultPricing from "@/data/pricing";
import type { PricingConfig, QuoteEstimate, QuoteInput, QuoteProcess } from "@/lib/types";

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const round2 = (value: number) => Number(value.toFixed(2));

const findQuantityDiscount = (quantity: number, discounts: Array<{ min: number; rate: number }>) => {
  // Tiers are stored descending in config; take the highest tier the order reaches.
  const matched = [...discounts].sort((a, b) => b.min - a.min).find((item) => quantity >= item.min);
  return matched?.rate ?? 0;
};

/** Sheet prices are quoted at fixed thicknesses. Round UP to the next tier so
 * a 4 mm part never gets the 3 mm rate (conservative — no under-quoting). */
function thicknessTier(thickness: number, rates: PricingConfig["materialRates"]): number {
  const tiers = Object.keys(rates).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (!tiers.length) return Math.max(1, Math.round(thickness));
  return tiers.find((t) => thickness <= t) ?? tiers[tiers.length - 1];
}

const LINEAR_PROCESSES: QuoteProcess[] = [
  "laserCutting", "cncMachining", "edgePolish", "diamondPolish", "flamePolish", "bevel",
];
const AREA_PROCESSES: QuoteProcess[] = ["uvSingle", "uvDouble", "engraving"];

/** Configurations that need a human check before a final price is committed. */
function needsReview(input: QuoteInput): boolean {
  if (input.complexity === "complex") return true;          // multi-layer / special shapes
  if (input.materialType === "specialty") return true;       // special-function sheet: quote only
  const hasUv = input.processes.some((p) => p === "uvSingle" || p === "uvDouble");
  if (hasUv && input.processes.includes("assembly")) return true; // printed + assembled
  if (input.processes.includes("cncMachining") && input.processes.includes("diamondPolish")) return true;
  if (input.quantity <= 10) return true;                     // samples / prototypes
  return false;
}

export function calculateAcrylicQuote(
  input: QuoteInput,
  pricingConfig?: PricingConfig,
): QuoteEstimate {
  const config: PricingConfig = pricingConfig || defaultPricing;
  const rate = (key: string) => Number(config.processRates[key] ?? 0);
  const usdRate = Number(config.usdRate) > 0 ? Number(config.usdRate) : 6.7;

  const width = clamp(input.width, 100, 3000);
  const height = clamp(input.height, 100, 3000);
  const quantity = clamp(input.quantity, 1, 10000);
  const processes = input.processes ?? [];

  const area = round2((width / 1000) * (height / 1000));       // m² per piece
  const perimeter = round2(2 * ((width + height) / 1000));    // linear m per piece

  // ── M: material + waste allowance ─────────────────────────────────────────
  const tier = thicknessTier(input.thickness, config.materialRates);
  const tierRates = config.materialRates[String(tier)] ?? config.materialRates["3"] ?? { clear: 0, colored: 0, frosted: 0 };
  const colourColumn = input.materialType === "colored" || input.materialType === "frosted"
    ? input.materialType
    : "clear";
  const baseRate = Number(tierRates[colourColumn] ?? tierRates.clear ?? 0);
  const multiplier = ["mirror", "fluorescent", "customColor", "specialty"].includes(input.materialType)
    ? Number(config.specialtyMultipliers[input.materialType] ?? 1)
    : 1;
  const materialNet = area * baseRate * multiplier * quantity;
  const wasteCost = materialNet * Number(config.wasteRate ?? 0);
  const materialCost = round2(materialNet + wasteCost);

  const cuttingCost = round2(
    processes.filter((p) => p === "laserCutting" || p === "cncMachining")
      .reduce((sum, p) => sum + rate(p), 0) * perimeter * quantity,
  );

  // ── E: edge processing (linear metre) ─────────────────────────────────────
  const edgeCost = round2(
    processes.filter((p) => p === "edgePolish" || p === "diamondPolish" || p === "flamePolish" || p === "bevel")
      .reduce((sum, p) => sum + rate(p), 0) * perimeter * quantity,
  );

  // ── S: surface processing (m²) + heat bending (one bend line per piece) ───
  let surfaceCost = processes.filter((p) => AREA_PROCESSES.includes(p))
    .reduce((sum, p) => sum + rate(p), 0) * area * quantity;
  if (processes.includes("heatBending")) {
    surfaceCost += rate("heatBending") * (width / 1000) * quantity;
  }
  const hasUv = processes.includes("uvSingle") || processes.includes("uvDouble");
  const uvMinimum = Number(config.uvMinimumFee ?? 0);
  if (hasUv && surfaceCost < uvMinimum) surfaceCost = uvMinimum;
  surfaceCost = round2(surfaceCost);

  // ── A: assembly + packaging ───────────────────────────────────────────────
  const packagingCost = round2(Number(config.packagingPerPiece ?? 0) * quantity);
  const assemblyCost = round2((processes.includes("assembly") ? rate("assembly") : 0) * quantity + packagingCost);

  // Minimum processing charge per order, applied to the processing subtotal only.
  const setupCost = round2(Math.max(0, Number(config.minimumProcessingFee ?? 0) - (edgeCost + surfaceCost + assemblyCost)));

  // ── P = (M + E + S + A) × C × T × (1 − D) / N ─────────────────────────────
  // cuttingCost is part of E in the source formula; keep it as its own display line.
  const subtotalCNY = round2(materialCost + cuttingCost + edgeCost + surfaceCost + assemblyCost + setupCost);
  const complexityFactor = Number(config.complexityRates[input.complexity] ?? 1);
  const leadTimeFactor = Number(config.leadTimeMultipliers[input.leadTime] ?? 1);
  const discountRate = findQuantityDiscount(quantity, config.quantityDiscounts || []);
  const discountValue = round2(subtotalCNY * discountRate);
  const totalCNY = round2((subtotalCNY - discountValue) * complexityFactor * leadTimeFactor);
  const pricePerUnitCNY = round2(totalCNY / quantity);

  const total = round2(totalCNY / usdRate);
  const pricePerUnit = round2(pricePerUnitCNY / usdRate);

  return {
    area,
    perimeter,
    thicknessTier: tier,
    materialCost,
    wasteCost: round2(wasteCost),
    cuttingCost,
    edgeCost,
    surfaceCost,
    assemblyCost,
    packagingCost,
    setupCost,
    subtotalCNY,
    complexityFactor,
    leadTimeFactor,
    discountRate,
    discountValue,
    totalCNY,
    pricePerUnitCNY,
    usdRate,
    total,
    pricePerUnit,
    minEstimate: round2(pricePerUnit * 0.95),
    maxEstimate: round2(pricePerUnit * 1.1),
    quantity,
    requiresReview: needsReview(input),
  };
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}
