import { estimateTransportForMaterial } from "./logistics-estimator";
import {
  ChinaScenario,
  ChinaSupplierQuote,
  LocalScenario,
  LocalSupplierQuote,
  PeripheralRequirementInput,
  RankedChinaSupplier,
  RankedLocalSupplier,
  TransportMode,
} from "./types";

const TRANSPORT_PRIORITY: TransportMode[] = ["sea", "air", "express"];

export function rankChinaSuppliers(input: PeripheralRequirementInput, quotes: ChinaSupplierQuote[]): RankedChinaSupplier[] {
  const valid = quotes.filter((quote) => quote.moq <= input.quantity);

  return valid
    .map((quote) => {
      const transportMode = pickTransportMode(input, quote);
      const transport = estimateTransportForMaterial(input, transportMode, quote.customsRate ?? 7);
      const productCost = round2(quote.unitPrice * input.quantity);
      const customsCost = round2((productCost + transport.costUsd) * ((quote.customsRate ?? 7) / 100));
      const clearanceCost = quote.clearanceFee ?? 95;
      const totalLeadDays = quote.productionDays + transport.conservativeDays;
      const totalCost = round2(productCost + transport.costUsd + customsCost + clearanceCost);
      const scenario: ChinaScenario = {
        supplier: { ...quote, transportMode, shippingDays: transport.conservativeDays, shippingCost: transport.costUsd, totalCost },
        transport,
        productCost,
        logisticsCost: transport.costUsd,
        customsCost,
        clearanceCost,
        totalCost,
        totalLeadDays,
      };

      const timeFit = totalLeadDays <= input.maxLeadDays;
      const score = buildChinaScore(totalCost, totalLeadDays, quote.rating ?? 4, timeFit);
      const reasons = [
        `MOQ ${quote.moq} 满足当前需求`,
        `总成本约 USD ${totalCost.toLocaleString()}`,
        `总时效约 ${totalLeadDays} 天`,
        `${transport.label}成本测算已联动物流算法`,
      ];

      return {
        quote: { ...quote, transportMode, shippingDays: transport.conservativeDays, shippingCost: transport.costUsd, totalCost },
        score,
        scenario,
        reasons,
      };
    })
    .filter((item) => item.scenario.totalLeadDays <= input.maxLeadDays)
    .sort((a, b) => b.score - a.score || a.scenario.totalCost - b.scenario.totalCost || a.scenario.totalLeadDays - b.scenario.totalLeadDays || (b.quote.rating ?? 0) - (a.quote.rating ?? 0));
}

export function rankLocalSuppliers(input: PeripheralRequirementInput, quotes: LocalSupplierQuote[]): RankedLocalSupplier[] {
  const valid = quotes.filter((quote) => quote.moq <= input.quantity);

  return valid
    .map((quote) => {
      const productCost = round2(quote.unitPrice * input.quantity);
      const sampleFee = quote.sampleFee ?? 0;
      const localDeliveryCost = quote.localDeliveryFee ?? quote.shippingCost ?? 0;
      const totalCost = round2(productCost + sampleFee + localDeliveryCost);
      const totalLeadDays = quote.productionDays;
      const scenario: LocalScenario = {
        supplier: { ...quote, totalCost },
        productCost,
        sampleFee,
        localDeliveryCost,
        totalCost,
        totalLeadDays,
      };
      const timeFit = totalLeadDays <= input.maxLeadDays;
      const score = buildLocalScore(totalCost, totalLeadDays, quote.rating ?? 4, timeFit);

      return {
        quote: { ...quote, totalCost },
        score,
        scenario,
        reasons: [
          `MOQ ${quote.moq} 满足当前需求`,
          `总成本约 USD ${totalCost.toLocaleString()}`,
          `总时效约 ${totalLeadDays} 天`,
          `本地供应链交付路径更短`,
        ],
      };
    })
    .filter((item) => item.scenario.totalLeadDays <= input.maxLeadDays)
    .sort((a, b) => b.score - a.score || a.scenario.totalCost - b.scenario.totalCost || a.scenario.totalLeadDays - b.scenario.totalLeadDays || (b.quote.rating ?? 0) - (a.quote.rating ?? 0));
}

function pickTransportMode(input: PeripheralRequirementInput, quote: ChinaSupplierQuote): TransportMode {
  if (input.maxLeadDays < 7) return "express";
  if (input.maxLeadDays < 14) return "air";
  if (quote.estimatedVolumeCbm > 1 || quote.estimatedWeightKg > 200) return "sea";
  return TRANSPORT_PRIORITY[0];
}

function buildChinaScore(totalCost: number, totalLeadDays: number, rating: number, timeFit: boolean): number {
  return round1((timeFit ? 40 : 10) + rating * 10 - totalCost / 40 - totalLeadDays * 0.7);
}

function buildLocalScore(totalCost: number, totalLeadDays: number, rating: number, timeFit: boolean): number {
  return round1((timeFit ? 42 : 10) + rating * 10 - totalCost / 45 - totalLeadDays * 0.6);
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

