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
      className={cn("overflow-y-auto rounded-2xl border border-border bg-surface-muted/60 p-2", className)}
      role="log"
      aria-live={live ? "polite" : "off"}
      aria-label="Agent activity log"
    >
      {rows.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">Waiting for the first agent to start…</p>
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
                  "flex items-start gap-2.5 rounded-xl px-2.5 py-1.5 text-[13px] leading-snug",
                  isError && "bg-danger/5",
                  isRetry && "bg-warning/5"
                )}
              >
                <span className="w-12 shrink-0 pt-0.5 text-right font-mono text-[11px] tabular-nums text-muted-foreground">
                  {e.t.toFixed(1)}s
                </span>
                <span className={cn("mt-px grid h-5 w-5 shrink-0 place-items-center rounded-md", meta.tone)}>
                  <meta.icon className="h-3 w-3" aria-hidden />
                </span>
                <span className="w-24 shrink-0 truncate font-semibold text-foreground">{meta.short}</span>
                <span className={cn("min-w-0 flex-1 break-words text-muted-foreground", isError && "text-danger")}>
                  {e.event === "tool" && <Wrench className="mr-1 inline h-3 w-3 text-primary" aria-label="tool call" />}
                  {isRetry && <RotateCcw className="mr-1 inline h-3 w-3 text-warning" aria-hidden />}
                  {isError && <AlertTriangle className="mr-1 inline h-3 w-3" aria-hidden />}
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
