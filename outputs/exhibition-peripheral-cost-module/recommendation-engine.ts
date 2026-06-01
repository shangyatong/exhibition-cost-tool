import { getMaterial } from "./data";
import { PeripheralRequirementInput, RankedChinaSupplier, RankedLocalSupplier, RecommendationResult } from "./types";

export function buildRecommendation(
  input: PeripheralRequirementInput,
  bestChina: RankedChinaSupplier | null,
  bestLocal: RankedLocalSupplier | null,
): RecommendationResult | null {
  if (!bestChina && !bestLocal) return null;
  if (!bestChina && bestLocal) {
    return {
      target: "local",
      badge: "⚠ 推荐本地采购",
      title: "海外本地采购更划算",
      summary: "中国供应商方案未通过 MOQ 或时效筛选。",
      reasons: ["中国供应商无法满足当前 MOQ/时效条件", "本地供应商方案具备可执行性"],
      risks: ["建议继续补充中国供应商样本，以避免样本偏少导致判断偏差"],
    };
  }
  if (!bestLocal && bestChina) {
    return {
      target: "china",
      badge: "✅ 推荐中国采购",
      title: "中国定制运输更划算",
      summary: "本地供应商方案未通过 MOQ 或时效筛选。",
      reasons: ["本地供应商不满足 MOQ 或时效要求", "中国方案具备更完整的供应链落地能力"],
      risks: ["仍需确认清关、保险和末端派送细节"],
    };
  }

  const material = getMaterial(input.materialId);
  const china = bestChina!;
  const local = bestLocal!;
  const savings = round2(Math.abs(local.scenario.totalCost - china.scenario.totalCost));
  const reasons: string[] = [];
  const risks: string[] = [];

  const chinaBetter = china.scenario.totalCost < local.scenario.totalCost;
  const target = chinaBetter ? "china" : "local";

  if (chinaBetter) {
    reasons.push(`中国供应商单价更低，即使加入国际物流后仍节省 USD ${savings.toLocaleString()}`);
  } else {
    reasons.push(`本地供应商总成本更优，节省约 USD ${savings.toLocaleString()}`);
  }

  if (input.quantity > 3000 && chinaBetter) {
    reasons.push("数量较大，显著摊薄了中国生产成本与海运成本");
  }
  if (input.quantity < 200 && !chinaBetter) {
    reasons.push("小批量下跨境运输的固定成本占比过高，更适合本地采购");
  }
  if (material.bulky && china.quote.transportMode === "air") {
    reasons.push("体积较大导致空运成本偏高，若时间允许建议改走海运");
    risks.push("当前采用空运的中国方案仍有进一步优化空间");
  }
  if (input.maxLeadDays < china.scenario.totalLeadDays) {
    risks.push("中国方案总时效超过用户可接受时效，存在误展风险");
  }
  if (input.maxLeadDays < 7) {
    reasons.push("总时效要求过紧，不适合海运或常规跨境生产流程");
  }
  if (material.fragile && chinaBetter) {
    risks.push("该物料存在易碎属性，跨境运输需增加缓冲包装和保险");
  }

  if (chinaBetter) {
    return {
      target: "china",
      badge: "✅ 推荐中国采购",
      title: "中国定制运输更划算",
      summary: `中国方案总成本约 USD ${china.scenario.totalCost.toLocaleString()}，本地方案约 USD ${local.scenario.totalCost.toLocaleString()}。`,
      reasons,
      risks: risks.length ? risks : ["建议最终向供应商确认税费、样品和末端配送范围。"],
    };
  }

  return {
    target: "local",
    badge: "⚠ 推荐本地采购",
    title: "海外本地采购更划算",
    summary: `本地方案总成本约 USD ${local.scenario.totalCost.toLocaleString()}，中国方案约 USD ${china.scenario.totalCost.toLocaleString()}。`,
    reasons,
    risks: risks.length ? risks : ["若后续数量放大，建议重新评估中国定制+海运的成本优势。"],
  };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

