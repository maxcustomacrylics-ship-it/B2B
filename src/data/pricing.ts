import type { PricingConfig } from "@/lib/types";

/**
 * Export-market pricing for Max Custom Acrylics — first version, CNY based.
 *
 * Positioning: solution provider with a stable partner factory, free design,
 * small-batch sampling, production follow-up and QC — NOT a low-cost sheet
 * wholesaler. Rates therefore include a service margin.
 *
 * All figures are the initial reference standard supplied by the owner
 * (2026-12-15). Processing rates are the midpoint of the given ranges; edit
 * them any time in Admin → Pricing.
 */
const defaultPricing: PricingConfig = {
  // 1 USD = 6.70 CNY (2026-12-15 onshore/offshore reference). Display only;
  // all costing is done in CNY. Editable in Admin → Pricing.
  usdRate: 6.7,

  // Cast acrylic sheet, CNY per m², by thickness (mm).
  // Columns: clear / colored / frosted.
  materialRates: {
    "2": { clear: 110, colored: 130, frosted: 125 },
    "3": { clear: 150, colored: 175, frosted: 165 },
    "5": { clear: 220, colored: 250, frosted: 240 },
    "8": { clear: 340, colored: 390, frosted: 370 },
    "10": { clear: 430, colored: 490, frosted: 470 },
    "15": { clear: 650, colored: 740, frosted: 710 },
    "20": { clear: 900, colored: 1050, frosted: 980 },
  },

  // Specialty sheets as a multiple of clear sheet at the same thickness.
  // mirror ×1.25; fluorescent ×1.35; custom color ×1.40 (mid of 1.30–1.50);
  // special-function sheet ×1.50 placeholder — flagged for manual review.
  specialtyMultipliers: {
    mirror: 1.25,
    fluorescent: 1.35,
    customColor: 1.4,
    specialty: 1.5,
  },

  // Processing rates, CNY, keyed by QuoteProcess (midpoint of given ranges).
  // - Linear processes: CNY per linear metre of part perimeter / bend line.
  // - Area processes: CNY per m² of part area.
  // - Assembly: CNY per piece, from.
  processRates: {
    laserCutting: 11.5,   // 8–15 / linear m
    cncMachining: 22.5,   // 15–30 / linear m
    edgePolish: 16,       // 12–20 / linear m
    diamondPolish: 27.5,  // 20–35 / linear m
    flamePolish: 20,      // 15–25 / linear m
    bevel: 11.5,          // 8–15 / linear m
    uvSingle: 150,        // 120–180 / m²
    uvDouble: 250,        // 200–300 / m²
    engraving: 100,       // 80–120 / m²
    heatBending: 22.5,    // 15–30 / bend linear m
    assembly: 20,         // 10–30 / piece, from
  },

  complexityRates: {
    simple: 1.0,
    moderate: 1.25,
    complex: 1.6,
  },

  leadTimeMultipliers: {
    standard: 1.0,
    express: 1.15,
    rush: 1.3,
  },

  // First tier starts at 100 (1–99 gets 0%). 2000+ = 12% (was 15%).
  quantityDiscounts: [
    { min: 2000, rate: 0.12 },
    { min: 1000, rate: 0.08 },
    { min: 500, rate: 0.05 },
    { min: 100, rate: 0.02 },
  ],

  wasteRate: 0.15,             // +15% material allowance (initial estimate)
  minimumProcessingFee: 50,    // CNY per order minimum processing charge
  uvMinimumFee: 80,            // CNY per order UV minimum (placeholder)
  packagingPerPiece: 8,        // CNY per piece placeholder — size-based later
};

/** Named exports kept for any code importing the old symbols. */
export const materialRates = defaultPricing.materialRates;
export const complexityRates = defaultPricing.complexityRates;
export const processRates = defaultPricing.processRates;
export const leadTimeMultipliers = defaultPricing.leadTimeMultipliers;
export const quantityDiscounts = defaultPricing.quantityDiscounts;

export const quoteDefaults = {
  materialType: "clear",
  width: 500,
  height: 500,
  thickness: 3,
  quantity: 50,
  complexity: "simple",
  processes: [] as string[],
  leadTime: "standard",
};

export default defaultPricing;
