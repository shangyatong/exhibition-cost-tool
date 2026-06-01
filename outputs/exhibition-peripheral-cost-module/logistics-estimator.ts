import { getMaterial } from "./data";
import { PeripheralRequirementInput, TransportEstimate, TransportMode } from "./types";

const LABELS: Record<TransportMode, string> = {
  sea: "海运",
  air: "空运",
  express: "快递",
};

export function estimateMaterialWeight(input: PeripheralRequirementInput): number {
  const material = getMaterial(input.materialId);
  return round2(material.baseWeightKg * input.quantity);
}

export function estimateMaterialVolume(input: PeripheralRequirementInput): number {
  const material = getMaterial(input.materialId);
  return round3(material.baseVolumeCbm * input.quantity);
}

export function estimateTransportForMaterial(
  input: PeripheralRequirementInput,
  mode: TransportMode,
  customsRate: number,
): TransportEstimate {
  const weight = estimateMaterialWeight(input);
  const volume = estimateMaterialVolume(input);
  const material = getMaterial(input.materialId);
  const routeText = `${input.country} ${input.city}`.toLowerCase();
  const isLongHaul = /usa|united states|美国|canada|加拿大|australia|澳大利亚|germany|德国|france|法国/.test(routeText);

  let costUsd = 0;
  let estimatedDays = 0;
  const notes: string[] = [];

  if (mode === "sea") {
    costUsd = Math.max(120, volume * 165 + 85) * (isLongHaul ? 1.28 : 1.0);
    estimatedDays = isLongHaul ? 28 : 12;
    notes.push("已按海运加入清关、港口拥堵和末端派送缓冲");
    if (material.bulky) notes.push("大体积物料更适合海运摊薄成本");
  }

  if (mode === "air") {
    const chargeableWeight = Math.max(weight, volume * 167);
    costUsd = Math.max(220, chargeableWeight * 6.2 + 95) * (isLongHaul ? 1.12 : 1.0);
    estimatedDays = isLongHaul ? 7 : 4;
    notes.push("已按空运加入安检排仓和清关缓冲");
    notes.push(`按计费重 ${round1(chargeableWeight)} kg 估算`);
  }

  if (mode === "express") {
    const chargeableWeight = Math.max(weight, volume * 200);
    costUsd = Math.max(260, chargeableWeight * 9.8 + 110) * (isLongHaul ? 1.1 : 1.0);
    estimatedDays = isLongHaul ? 5 : 3;
    notes.push("已按快递加入提货、转运和清关缓冲");
    notes.push(`按计费重 ${round1(chargeableWeight)} kg 估算`);
  }

  if (input.maxLeadDays < 7 && mode === "sea") {
    notes.push("当前可接受总时效小于 7 天，海运后续会在推荐阶段被降权");
  }

  const conservativeDays = estimatedDays + (mode === "sea" ? 12 : mode === "air" ? 3 : 2);
  const customsImpact = customsRate > 0 ? `默认关税率 ${customsRate}%` : "未计入关税";
  notes.push(customsImpact);

  return {
    mode,
    label: LABELS[mode],
    costUsd: round2(costUsd),
    estimatedDays,
    conservativeDays,
    notes,
  };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

