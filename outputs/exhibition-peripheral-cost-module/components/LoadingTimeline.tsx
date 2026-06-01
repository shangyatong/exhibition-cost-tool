import { motion } from "framer-motion";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { SearchProgressEvent, SearchStep } from "../types";

const ACTIVE_STEPS: SearchStep[] = ["searching_china", "searching_local", "calculating_logistics"];

export function LoadingTimeline(props: { progress: SearchProgressEvent[] }) {
  return (
    <Card className="border-white/10 bg-white/[0.02]">
      <CardHeader>
        <CardTitle className="text-xl font-bold">智能搜索进行中</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {props.progress.map((item, index) => {
          const isActive = ACTIVE_STEPS.includes(item.step);
          const isDone = item.step === "completed";
          return (
            <motion.div
              key={`${item.step}-${index}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: index * 0.08 }}
              className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.025] p-4"
            >
              <div className="mt-1 flex h-4 w-4 items-center justify-center">
                <motion.div
                  animate={isActive ? { scale: [1, 1.25, 1] } : { scale: 1 }}
                  transition={{ repeat: isActive ? Infinity : 0, duration: 1.2 }}
                  className={`h-3 w-3 rounded-full ${isDone ? "bg-emerald-400" : isActive ? "bg-red-400" : "bg-zinc-500"}`}
                />
              </div>
              <div className="space-y-1">
                <div className="font-medium text-zinc-100">{item.label}</div>
                <div className="text-sm leading-6 text-zinc-400">{item.detail}</div>
              </div>
            </motion.div>
          );
        })}

        <div className="grid gap-3 pt-2 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <motion.div
              key={index}
              animate={{ opacity: [0.35, 0.8, 0.35] }}
              transition={{ repeat: Infinity, duration: 1.5, delay: index * 0.2 }}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
            >
              <div className="mb-3 h-3 w-24 rounded bg-white/10" />
              <div className="mb-2 h-8 w-full rounded bg-white/10" />
              <div className="h-3 w-2/3 rounded bg-white/10" />
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

