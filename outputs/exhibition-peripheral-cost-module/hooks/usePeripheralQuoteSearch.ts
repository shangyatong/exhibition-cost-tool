import { useState } from "react";

import { createSupplierSearchAdapter } from "../quote-adapter";
import { buildRecommendation } from "../recommendation-engine";
import { rankChinaSuppliers, rankLocalSuppliers } from "../ranking-engine";
import {
  PeripheralRequirementInput,
  QuoteSearchResult,
  SearchProgressEvent,
  SearchStep,
} from "../types";

const adapter = createSupplierSearchAdapter();

export function usePeripheralQuoteSearch() {
  const [step, setStep] = useState<SearchStep>("idle");
  const [progress, setProgress] = useState<SearchProgressEvent[]>([]);
  const [result, setResult] = useState<QuoteSearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const search = async (input: PeripheralRequirementInput) => {
    setError(null);
    setResult(null);
    setProgress([]);

    try {
      setStep("searching_china");
      setProgress((prev) => [...prev, { step: "searching_china", label: "正在搜索中国供应商...", detail: "模拟接入 Alibaba / 1688 / Made-in-China 结果" }]);
      const chinaQuotes = await adapter.searchChinaSuppliers(input);

      setStep("searching_local");
      setProgress((prev) => [...prev, { step: "searching_local", label: `正在搜索${input.country}本地供应商...`, detail: "模拟接入 VistaPrint / Etsy / Local Supplier 结果" }]);
      const localQuotes = await adapter.searchLocalSuppliers(input);

      setStep("calculating_logistics");
      setProgress((prev) => [...prev, { step: "calculating_logistics", label: "正在计算物流成本...", detail: "联动运输算法，筛选 MOQ 与总时效可行解" }]);

      const rankedChina = rankChinaSuppliers(input, chinaQuotes);
      const rankedLocal = rankLocalSuppliers(input, localQuotes);
      const bestChina = rankedChina[0] ?? null;
      const bestLocal = rankedLocal[0] ?? null;
      const recommendation = buildRecommendation(input, bestChina, bestLocal);

      const nextResult: QuoteSearchResult = {
        chinaSuppliers: rankedChina,
        localSuppliers: rankedLocal,
        bestChina,
        bestLocal,
        recommendation,
      };

      setResult(nextResult);
      setStep("completed");
      setProgress((prev) => [...prev, { step: "completed", label: "报价搜索完成", detail: "已自动完成供应商排序、物流测算与最终推荐" }]);
    } catch (unknownError) {
      const message = unknownError instanceof Error ? unknownError.message : "未知错误";
      setError(message);
      setStep("failed");
      setProgress((prev) => [...prev, { step: "failed", label: "搜索失败", detail: message }]);
    }
  };

  return {
    step,
    progress,
    result,
    error,
    isLoading: step === "searching_china" || step === "searching_local" || step === "calculating_logistics",
    search,
  };
}

