"use client";

import { motion } from "framer-motion";
import { Check, ArrowRight } from "lucide-react";
import type { TraceEvent } from "@/lib/types";
import { AGENTS } from "@/lib/agents";
import { cn } from "@/lib/utils";

type AgentState = "idle" | "active" | "done";

/** Derive each agent's state from the trace: active while it has unfinished "start" events. */
export function agentStates(events: TraceEvent[], finished: boolean): Record<string, AgentState> {
  const open: Record<string, number> = {};
  const seen = new Set<string>();
  for (const e of events) {
    seen.add(e.agent);
    if (e.event === "start") open[e.agent] = (open[e.agent] ?? 0) + 1;
    if (e.event === "done" || e.event === "error") open[e.agent] = Math.max(0, (open[e.agent] ?? 0) - 1);
  }
  const out: Record<string, AgentState> = {};
  for (const a of AGENTS) {
    out[a.name] = !finished && (open[a.name] ?? 0) > 0 ? "active" : seen.has(a.name) ? "done" : "idle";
  }
  return out;
}

export function AgentPipeline({ events, finished }: { events: TraceEvent[]; finished: boolean }) {
  const states = agentStates(events, finished);
  const counts: Record<string, number> = {};
  for (const e of events) if (e.event === "done" || e.event === "tool") counts[e.agent] = (counts[e.agent] ?? 0) + 1;

  return (
    <ol className="flex flex-wrap items-stretch gap-2" aria-label="Agent pipeline">
      {AGENTS.map((a, i) => {
        const st = states[a.name];
        return (
          <li key={a.name} className="flex items-center gap-2">
            <div
              className={cn(
                "relative flex min-w-[8.5rem] items-center gap-2.5 rounded-2xl border px-3 py-2.5 transition-colors duration-300",
                st === "active" && "border-primary/40 bg-primary/5 shadow-soft",
                st === "done" && "border-success/25 bg-success/5",
                st === "idle" && "border-border bg-surface"
              )}
              aria-label={`${a.short}: ${st === "active" ? "working" : st === "done" ? "finished a step" : "waiting"}`}
            >
              <span className={cn("relative grid h-8 w-8 shrink-0 place-items-center rounded-xl", a.tone)}>
                <a.icon className="h-4 w-4" aria-hidden />
                {st === "active" && (
                  <motion.span
                    className="absolute inset-0 rounded-xl ring-2 ring-primary/50"
                    animate={{ opacity: [0.9, 0.2, 0.9] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                  />
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-tight text-foreground">{a.short}</span>
                <span className="block text-[11px] leading-tight text-muted-foreground">
                  {st === "active" ? "working…" : st === "done" ? `${counts[a.name] ?? 1} step${(counts[a.name] ?? 1) === 1 ? "" : "s"}` : a.isAgent ? "AI agent" : "tool"}
                </span>
              </span>
              {st === "done" && <Check className="ml-auto h-4 w-4 text-success" aria-hidden />}
            </div>
            {i < AGENTS.length - 1 && <ArrowRight className="hidden h-4 w-4 text-border sm:block" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}
