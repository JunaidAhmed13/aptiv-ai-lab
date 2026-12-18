"use client";

import { Check } from "lucide-react";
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
    <ol className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6" aria-label="Agent pipeline">
      {AGENTS.map((a, i) => {
        const st = states[a.name];
        const nextSt = i < AGENTS.length - 1 ? states[AGENTS[i + 1].name] : "idle";
        const count = counts[a.name] ?? 1;
        const beamActive = st === "active" || (st === "done" && nextSt === "active");

        return (
          <li key={a.name} className="relative flex">
            <div
              className={cn(
                "relative flex w-full flex-col gap-3 rounded-xl border p-3",
                "transition-[border-color,background-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                st === "active" && "ai-border-active",
                st === "done" && "border-border bg-surface",
                st === "idle" && "border-border bg-surface-muted/40"
              )}
              aria-label={`${a.short}: ${st === "active" ? "working" : st === "done" ? "finished a step" : "waiting"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "grid h-7 w-7 shrink-0 place-items-center rounded-md border",
                    st === "active"
                      ? "border-border-strong bg-surface-muted text-foreground"
                      : "border-border bg-surface-muted text-foreground-secondary"
                  )}
                >
                  <a.icon className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                </span>
                {st === "active" ? (
                  <span
                    className="h-2 w-2 shrink-0 rounded-full ai-gradient animate-ai-pulse"
                    aria-hidden
                  />
                ) : st === "done" ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-success" strokeWidth={1.75} aria-hidden />
                ) : (
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground/70" aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                )}
              </div>

              <div className="min-w-0">
                <span className="block truncate text-[13px] font-medium leading-tight text-foreground">
                  {a.short}
                </span>
                <span className="mt-1 block truncate font-mono text-[11px] tabular-nums leading-tight text-muted-foreground">
                  {st === "active"
                    ? "Working…"
                    : st === "done"
                      ? `${count} step${count === 1 ? "" : "s"}`
                      : a.isAgent
                        ? "Agent"
                        : "Tool"}
                </span>
              </div>
            </div>

            {i < AGENTS.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute -right-2.5 top-1/2 hidden h-px w-2.5 -translate-y-1/2 lg:block",
                  beamActive
                    ? "ai-bar-gradient animate-ai-pulse"
                    : st === "done" && nextSt === "done"
                      ? "bg-border-strong"
                      : "bg-border"
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
