import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function CostBreakdownCard(props: {
  title: string;
  supplierName: string;
  rows: Array<{ label: string; value: number | string }>;
  total: number;
  leadDays: number;
}) {
  return (
    <Card className="border-white/10 bg-white/[0.02]">
      <CardHeader>
        <CardTitle className="text-xl font-bold">{props.title}</CardTitle>
        <div className="text-sm text-zinc-400">{props.supplierName}</div>
      </CardHeader>
      <CardContent className="space-y-3">
        {props.rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between text-sm">
            <span className="text-zinc-400">{row.label}</span>
            <span className="font-medium text-zinc-100">
              {typeof row.value === "number" ? `USD ${row.value.toLocaleString()}` : row.value}
            </span>
          </div>
        ))}
        <div className="mt-4 border-t border-white/10 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-zinc-300">总成本</span>
            <span className="text-xl font-black text-white">USD {props.total.toLocaleString()}</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-zinc-400">总时效</span>
            <span className="font-semibold text-zinc-100">{props.leadDays} 天</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

