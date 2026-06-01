"use client";

import { motion } from "framer-motion";
import { Search, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import { RecommendationPanel } from "./components/RecommendationPanel";
import { CostBreakdownCard } from "./components/CostBreakdownCard";
import { LoadingTimeline } from "./components/LoadingTimeline";
import { SupplierQuoteCard } from "./components/SupplierQuoteCard";
import { MATERIALS } from "./data";
import { usePeripheralQuoteSearch } from "./hooks/usePeripheralQuoteSearch";
import { PeripheralRequirementInput } from "./types";

const panelClass = "border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.015))] backdrop-blur-sm";

const defaultInput: PeripheralRequirementInput = {
  country: "美国",
  city: "Las Vegas",
  materialId: "scent-card",
  quantity: 500,
  logoCustomization: true,
  multicolorPrint: false,
  maxLeadDays: 35,
};

export default function PeripheralCostComparisonPage() {
  const [input, setInput] = useState<PeripheralRequirementInput>(defaultInput);
  const { search, isLoading, progress, result, error } = usePeripheralQuoteSearch();

  const material = useMemo(
    () => MATERIALS.find((item) => item.id === input.materialId) ?? MATERIALS[0],
    [input.materialId]
  );

  return (
    <div className="min-h-screen bg-[#090b10] text-zinc-50">
      <div className="mx-auto max-w-7xl px-6 py-10 md:px-8">
        <div className="mb-10 border-b border-white/10 pb-8">
          <div className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-red-400">Peripheral Quote Intelligence</div>
          <h1 className="text-4xl font-black tracking-tight md:text-6xl">周边物料成本比价</h1>
          <p className="mt-4 max-w-3xl text-base leading-8 text-zinc-400 md:text-lg">
            用户只输入需求，系统自动搜索中国供应商与海外本地供应商报价，联动国际物流成本，并自动完成最优方案推荐。
          </p>
        </div>

        <section className="grid gap-8 xl:grid-cols-[1.05fr_0.95fr]">
          <Card className={panelClass}>
            <CardHeader>
              <CardTitle className="text-2xl font-bold">STEP 1 · 输入需求</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-6 md:grid-cols-2">
              <Field label="展会国家">
                <Input value={input.country} onChange={(e) => setInput((prev) => ({ ...prev, country: e.target.value }))} className="border-white/10 bg-white/[0.03]" />
              </Field>
              <Field label="展会城市">
                <Input value={input.city} onChange={(e) => setInput((prev) => ({ ...prev, city: e.target.value }))} className="border-white/10 bg-white/[0.03]" />
              </Field>
              <Field label="物料名称">
                <Select value={input.materialId} onValueChange={(value) => setInput((prev) => ({ ...prev, materialId: value as PeripheralRequirementInput["materialId"] }))}>
                  <SelectTrigger className="border-white/10 bg-white/[0.03]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MATERIALS.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="采购数量">
                <Input type="number" value={input.quantity} onChange={(e) => setInput((prev) => ({ ...prev, quantity: Number(e.target.value || 0) }))} className="border-white/10 bg-white/[0.03]" />
              </Field>
              <ToggleField label="需要 Logo 定制" checked={input.logoCustomization} onCheckedChange={(checked) => setInput((prev) => ({ ...prev, logoCustomization: checked }))} />
              <ToggleField label="多色印刷" checked={input.multicolorPrint} onCheckedChange={(checked) => setInput((prev) => ({ ...prev, multicolorPrint: checked }))} />
              <Field label="可接受总时效（天）">
                <Input type="number" value={input.maxLeadDays} onChange={(e) => setInput((prev) => ({ ...prev, maxLeadDays: Number(e.target.value || 0) }))} className="border-white/10 bg-white/[0.03]" />
              </Field>
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-sm leading-7 text-zinc-400">
                当前选择：<span className="font-semibold text-zinc-100">{material.label}</span>，系统将模拟搜索中国供应商和
                {input.country || "目标国家"} 本地供应商，并自动计算最优物流与综合成本。
              </div>
            </CardContent>
          </Card>

          <Card className={panelClass}>
            <CardHeader>
              <CardTitle className="text-2xl font-bold">STEP 2 · 智能搜索</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-red-300">
                  <Sparkles className="h-4 w-4" />
                  Search Flow
                </div>
                <ul className="space-y-2 text-sm leading-7 text-zinc-400">
                  <li>1. 搜索中国供应商：模拟 Alibaba / 1688 / Made-in-China。</li>
                  <li>2. 搜索海外本地供应商：模拟 VistaPrint / Etsy / Local Supplier。</li>
                  <li>3. 自动联动物流算法、MOQ 筛选、时效筛选与综合排序。</li>
                </ul>
              </div>

              <Button
                size="lg"
                className="h-14 w-full rounded-2xl border border-red-500/50 bg-red-500/10 text-base font-bold text-white hover:bg-red-500/20"
                onClick={() => search(input)}
                disabled={isLoading}
              >
                <Search className="mr-2 h-4 w-4" />
                {isLoading ? "智能搜索中..." : "智能搜索供应商报价"}
              </Button>

              {error ? <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-200">{error}</div> : null}
            </CardContent>
          </Card>
        </section>

        <div className="mt-8 space-y-8">
          {isLoading ? <LoadingTimeline progress={progress} /> : null}

          {result ? (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="space-y-8">
              <section className="grid gap-8 xl:grid-cols-2">
                <Card className={panelClass}>
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold">中国供应商列表</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {result.chinaSuppliers.map((item, index) => (
                      <SupplierQuoteCard key={item.quote.id} variant="china" item={item} highlighted={index === 0} />
                    ))}
                  </CardContent>
                </Card>

                <Card className={panelClass}>
                  <CardHeader>
                    <CardTitle className="text-2xl font-bold">海外本地供应商列表</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {result.localSuppliers.map((item, index) => (
                      <SupplierQuoteCard key={item.quote.id} variant="local" item={item} highlighted={index === 0} />
                    ))}
                  </CardContent>
                </Card>
              </section>

              {result.bestChina && result.bestLocal ? (
                <section className="grid gap-8 xl:grid-cols-2">
                  <CostBreakdownCard
                    title="中国最优方案"
                    supplierName={result.bestChina.quote.supplierName}
                    rows={[
                      { label: "产品成本", value: result.bestChina.scenario.productCost },
                      { label: "国际物流", value: result.bestChina.scenario.logisticsCost },
                      { label: "税费", value: result.bestChina.scenario.customsCost },
                      { label: "清关费", value: result.bestChina.scenario.clearanceCost },
                    ]}
                    total={result.bestChina.scenario.totalCost}
                    leadDays={result.bestChina.scenario.totalLeadDays}
                  />

                  <CostBreakdownCard
                    title="海外最优方案"
                    supplierName={result.bestLocal.quote.supplierName}
                    rows={[
                      { label: "产品成本", value: result.bestLocal.scenario.productCost },
                      { label: "打样费", value: result.bestLocal.scenario.sampleFee },
                      { label: "本地配送", value: result.bestLocal.scenario.localDeliveryCost },
                    ]}
                    total={result.bestLocal.scenario.totalCost}
                    leadDays={result.bestLocal.scenario.totalLeadDays}
                  />
                </section>
              ) : null}

              {result.recommendation ? <RecommendationPanel recommendation={result.recommendation} /> : null}
            </motion.div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Field(props: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label className="text-zinc-300">{props.label}</Label>
      {props.children}
    </div>
  );
}

function ToggleField(props: { label: string; checked: boolean; onCheckedChange: (value: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3">
      <div className="text-sm font-medium text-zinc-300">{props.label}</div>
      <Switch checked={props.checked} onCheckedChange={props.onCheckedChange} />
    </div>
  );
}

