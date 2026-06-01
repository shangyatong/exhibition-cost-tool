import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { RecommendationResult } from "../types";

export function RecommendationPanel(props: { recommendation: RecommendationResult }) {
  const { recommendation } = props;

  return (
    <Card className="border-red-500/20 bg-[linear-gradient(180deg,rgba(255,77,79,0.10),rgba(255,77,79,0.04))]">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between gap-4">
          <CardTitle className="text-2xl font-black">{recommendation.title}</CardTitle>
          <Badge className="bg-red-500 text-white hover:bg-red-500">{recommendation.badge}</Badge>
        </div>
        <div className="text-sm leading-7 text-zinc-300">{recommendation.summary}</div>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-2">
        <div>
          <div className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-red-300">推荐原因</div>
          <ul className="space-y-2 text-sm leading-7 text-zinc-300">
            {recommendation.reasons.map((reason) => (
              <li key={reason}>• {reason}</li>
            ))}
          </ul>
        </div>
        <div>
          <div className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-amber-300">风险提示</div>
          <ul className="space-y-2 text-sm leading-7 text-zinc-300">
            {recommendation.risks.map((risk) => (
              <li key={risk}>• {risk}</li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

