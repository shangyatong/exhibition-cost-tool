import { Star } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { RankedChinaSupplier, RankedLocalSupplier } from "../types";

type QuoteCardProps =
  | { variant: "china"; item: RankedChinaSupplier; highlighted?: boolean }
  | { variant: "local"; item: RankedLocalSupplier; highlighted?: boolean };

export function SupplierQuoteCard(props: QuoteCardProps) {
  const common = props.item;
  const isChina = props.variant === "china";

  return (
    <Card className={`border-white/10 bg-white/[0.02] ${props.highlighted ? "ring-1 ring-red-500/50" : ""}`}>
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle className="text-lg font-bold">{common.quote.supplierName}</CardTitle>
            <div className="mt-1 text-sm text-zinc-400">{common.quote.source}</div>
          </div>
          <Badge className="bg-red-500/10 text-red-200 hover:bg-red-500/10">
            {isChina ? "中国供应商" : "海外本地供应商"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="grid grid-cols-2 gap-3">
          <Metric label="单价" value={`USD ${common.quote.unitPrice}`} />
          <Metric label="MOQ" value={`${common.quote.moq}`} />
          <Metric label="生产周期" value={`${common.quote.productionDays} 天`} />
          <Metric label="评分" value={common.quote.rating ? `${common.quote.rating} / 5` : "-"} icon={<Star className="h-3.5 w-3.5 text-amber-300" />} />
        </div>

        {isChina ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="mb-2 text-zinc-300">联动后的中国方案</div>
            <div className="space-y-2 text-zinc-400">
              <div>运输方式：{props.item.scenario.transport.label}</div>
              <div>产品成本：USD {props.item.scenario.productCost.toLocaleString()}</div>
              <div>国际物流：USD {props.item.scenario.logisticsCost.toLocaleString()}</div>
              <div>关税 + 清关：USD {(props.item.scenario.customsCost + props.item.scenario.clearanceCost).toLocaleString()}</div>
              <div className="font-semibold text-zinc-100">总成本：USD {props.item.scenario.totalCost.toLocaleString()}</div>
              <div className="font-semibold text-zinc-100">总时效：{props.item.scenario.totalLeadDays} 天</div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="mb-2 text-zinc-300">联动后的本地方案</div>
            <div className="space-y-2 text-zinc-400">
              <div>产品成本：USD {props.item.scenario.productCost.toLocaleString()}</div>
              <div>打样费：USD {props.item.scenario.sampleFee.toLocaleString()}</div>
              <div>本地配送：USD {props.item.scenario.localDeliveryCost.toLocaleString()}</div>
              <div className="font-semibold text-zinc-100">总成本：USD {props.item.scenario.totalCost.toLocaleString()}</div>
              <div className="font-semibold text-zinc-100">总时效：{props.item.scenario.totalLeadDays} 天</div>
            </div>
          </div>
        )}

        <ul className="space-y-1 text-zinc-400">
          {common.reasons.map((reason) => (
            <li key={reason}>• {reason}</li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function Metric(props: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <div className="mb-1 text-xs uppercase tracking-[0.16em] text-zinc-500">{props.label}</div>
      <div className="flex items-center gap-2 font-semibold text-zinc-100">
        {props.icon}
        {props.value}
      </div>
    </div>
  );
}

