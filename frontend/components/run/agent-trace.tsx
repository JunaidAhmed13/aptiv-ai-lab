"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, RotateCcw, Wrench } from "lucide-react";
import type { TraceEvent } from "@/lib/types";
import { agentMeta } from "@/lib/agents";
import { cn } from "@/lib/utils";

/** Chronological log of agent steps. Auto-scrolls while live unless the user scrolled up. */
export function AgentTrace({
  events,
  live = false,
  className,
}: {
  events: TraceEvent[];
  live?: boolean;
  className?: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const autoTopRef = useRef(0); // where our own auto-scroll last left the log

  useEffect(() => {
    const el = boxRef.current;
    if (live && el && stickRef.current) {
      el.scrollTop = el.scrollHeight;
      autoTopRef.current = el.scrollTop;
    }
  }, [events.length, live]);

  // "start" rows are shown by the pipeline view as active agents; the log keeps results only.
  const rows = events.filter((e) => e.event !== "start");

  return (
    <div
      ref={boxRef}
      onScroll={(e) => {
        // Stop following only when the user scrolls UP; content growing during a burst
        // of events (which also fires scroll) must not switch auto-follow off.
        const el = e.currentTarget;
        if (el.scrollHeight - el.scrollTop - el.clientHeight < 40) stickRef.current = true;
        else if (el.scrollTop < autoTopRef.current - 4) stickRef.current = false;
      }}
      className={cn(
        "overflow-y-auto rounded-xl border border-border bg-surface-muted/40 p-2 font-mono text-xs",
        className
      )}
      role="log"
      aria-live={live ? "polite" : "off"}
      aria-label="Agent activity log"
    >
      {rows.length === 0 ? (
        <p className="p-4 font-sans text-[13px] text-muted-foreground">Waiting for the first agent to start…</p>
      ) : (
        <ol className="space-y-0.5">
          {rows.map((e, i) => {
            const meta = agentMeta(e.agent);
            const isError = e.event === "error";
            const isRetry = e.event === "retry" || e.message.includes("sending back");
            return (
              <li
                key={e.seq ?? i}
                className={cn(
                  "flex flex-col gap-1 rounded-md px-2 py-1.5 leading-relaxed sm:flex-row sm:items-start sm:gap-2.5",
                  isError && "bg-danger/[0.06]",
                  isRetry && "bg-warning/[0.06]"
                )}
              >
                <div className="flex items-center gap-2 sm:contents">
                  <span className="shrink-0 tabular-nums text-muted-foreground sm:w-12 sm:text-right">
                    {e.t.toFixed(1)}s
                  </span>
                  <span className="grid h-4 w-4 shrink-0 place-items-center text-muted-foreground sm:mt-0.5">
                    <meta.icon className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                  </span>
                  <span className="truncate font-medium text-foreground sm:w-24 sm:shrink-0">{meta.short}</span>
                </div>
                <span
                  className={cn(
                    "min-w-0 flex-1 break-words text-foreground-secondary",
                    isRetry && "text-warning",
                    isError && "text-danger"
                  )}
                >
                  {e.event === "tool" && (
                    <Wrench className="mr-1.5 inline h-3 w-3 text-muted-foreground" strokeWidth={1.5} aria-label="tool call" />
                  )}
                  {isRetry && <RotateCcw className="mr-1.5 inline h-3 w-3 text-warning" strokeWidth={1.5} aria-hidden />}
                  {isError && <AlertTriangle className="mr-1.5 inline h-3 w-3 text-danger" strokeWidth={1.5} aria-hidden />}
                  {e.message}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
