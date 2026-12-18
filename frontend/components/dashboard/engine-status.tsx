"use client";

import { Cpu } from "lucide-react";
import { useHealth } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Shows whether the local AI engine (Python backend + Ollama) is reachable. */
export function EngineStatus() {
  const { data, isLoading, isError } = useHealth();
  const online = !!data && data.chat_model_ready;
  const label = isLoading
    ? "Checking engine"
    : online
      ? "Engine online"
      : "Offline";
  const detail = online
    ? data.chat_model
    : isLoading
      ? "Connecting..."
      : isError || !data?.chat_model_ready
        ? "Run Start Aptiv.bat"
        : "Unavailable";

  return (
    <div
      className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-muted/60 px-3 py-2.5 text-xs"
      aria-live="polite"
    >
      <span
        className={cn(
          "mt-1 h-2 w-2 shrink-0 rounded-full",
          isLoading
            ? "animate-ai-pulse bg-muted-foreground"
            : online
              ? "bg-success"
              : "bg-danger"
        )}
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        <p className="font-medium leading-4 text-foreground">{label}</p>
        <p
          className="mt-1 flex items-center gap-1.5 truncate font-mono text-[11px] tabular-nums text-muted-foreground"
          title={detail}
        >
          <Cpu className="h-3 w-3 shrink-0" strokeWidth={1.5} aria-hidden />
          <span className="truncate">{detail}</span>
        </p>
      </div>
    </div>
  );
}
