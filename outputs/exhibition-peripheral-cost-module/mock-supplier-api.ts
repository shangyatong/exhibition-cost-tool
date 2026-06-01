import { getMaterial } from "./data";
import { estimateMaterialVolume, estimateMaterialWeight } from "./logistics-estimator";
import { ChinaSupplierQuote, LocalSupplierQuote, PeripheralRequirementInput, SupplierSearchAdapter } from "./types";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildChinaSearchTerm(input: PeripheralRequirementInput) {
  return `${getMaterial(input.materialId).aliases[0]} ${input.quantity} pcs`;
}

function buildLocalSearchTerm(input: PeripheralRequirementInput) {
  return `${getMaterial(input.materialId).aliases[0]} supplier ${input.city}`;
}

class MockSupplierSearchAdapter implements SupplierSearchAdapter {
  async searchChinaSuppliers(input: PeripheralRequirementInput): Promise<ChinaSupplierQuote[]> {
    await sleep(1200);

    const material = getMaterial(input.materialId);
    const weight = estimateMaterialWeight(input);
    const volume = estimateMaterialVolume(input);
    const customizationFactor = input.logoCustomization ? 1.08 : 1;
    const colorFactor = input.multicolorPrint ? 1.06 : 1;
    const baseUnit = material.moqHint > input.quantity ? 1.12 : 1;
    const unitBase = baseUnit * customizationFactor * colorFactor;

    void buildChinaSearchTerm(input);

    return [
      {
        id: "cn-a",
        region: "china",
        supplierName: "Alibaba Supplier A",
        country: "China",
        unitPrice: round2((0.92 + material.baseWeightKg * 5.4) * unitBase),
        moq: material.moqHint,
        productionDays: 6 + (material.bulky ? 3 : 1),
        sampleFee: 35,
        rating: 4.8,
        source: "Alibaba Mock API",
        totalCost: 0,
        estimatedWeightKg: weight,
        estimatedVolumeCbm: volume,
        customsRate: 7,
        clearanceFee: 95,
      },
      {
        id: "cn-b",
        region: "china",
        supplierName: "1688 Supplier B",
        country: "China",
        unitPrice: round2((0.84 + material.baseWeightKg * 5.1) * unitBase),
        moq: Math.max(100, Math.floor(material.moqHint * 0.8)),
        productionDays: 5 + (material.bulky ? 3 : 1),
        sampleFee: 28,
        rating: 4.6,
        source: "1688 Mock API",
        totalCost: 0,
        estimatedWeightKg: weight,
        estimatedVolumeCbm: volume,
        customsRate: 7,
        clearanceFee: 95,
      },
      {
        id: "cn-c",
        region: "china",
        supplierName: "Made-in-China Supplier C",
        country: "China",
        unitPrice: round2((0.98 + material.baseWeightKg * 5.7) * unitBase),
        moq: material.moqHint + 100,
        productionDays: 7 + (material.bulky ? 3 : 1),
        sampleFee: 40,
        rating: 4.9,
        source: "Made-in-China Mock API",
        totalCost: 0,
        estimatedWeightKg: weight,
        estimatedVolumeCbm: volume,
        customsRate: 7,
        clearanceFee: 95,
      },
    ];
  }

  async searchLocalSuppliers(input: PeripheralRequirementInput): Promise<LocalSupplierQuote[]> {
    await sleep(1200);

    const material = getMaterial(input.materialId);
    const isNorthAmerica = /usa|united states|美国|canada|加拿大/.test(input.country.toLowerCase());
    const locationMultiplier = isNorthAmerica ? 1.35 : 1.12;
    const customizationFactor = input.logoCustomization ? 1.15 : 1;
    const colorFactor = input.multicolorPrint ? 1.1 : 1;
    const unitBase = locationMultiplier * customizationFactor * colorFactor;

    void buildLocalSearchTerm(input);

    return [
      {
        id: "local-a",
        region: "local",
        supplierName: "VistaPrint Mock",
        country: input.country,
        unitPrice: round2((1.85 + material.baseWeightKg * 7.2) * unitBase),
        moq: 100,
        productionDays: 6 + (material.bulky ? 1 : 0),
        sampleFee: 45,
        shippingCost: 35,
        rating: 4.7,
        source: "VistaPrint Mock API",
        totalCost: 0,
        localDeliveryFee: 35,
      },
      {
        id: "local-b",
        region: "local",
        supplierName: `${input.city || input.country} Local Supplier`,
        country: input.country,
        unitPrice: round2((1.72 + material.baseWeightKg * 6.8) * unitBase),
        moq: 50,
        productionDays: 5 + (material.bulky ? 1 : 0),
        sampleFee: 30,
        shippingCost: 25,
        rating: 4.5,
        source: "Google Shopping Mock API",
        totalCost: 0,
        localDeliveryFee: 25,
      },
      {
        id: "local-c",
        region: "local",
        supplierName: "Etsy Business Mock",
        country: input.country,
        unitPrice: round2((2.05 + material.baseWeightKg * 7.8) * unitBase),
        moq: 20,
        productionDays: 7 + (material.bulky ? 1 : 0),
        sampleFee: 18,
        shippingCost: 20,
        rating: 4.4,
        source: "Etsy Mock API",
        totalCost: 0,
        localDeliveryFee: 20,
      },
    ];
  }
}

export const mockSupplierSearchAdapter = new MockSupplierSearchAdapter();

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

