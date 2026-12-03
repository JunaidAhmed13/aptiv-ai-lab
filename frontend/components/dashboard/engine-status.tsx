"use client";

import { Cpu } from "lucide-react";
import { useHealth } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Shows whether the local AI engine (Python backend + Ollama) is reachable. */
export function EngineStatus() {
  const { data, isLoading, isError } = useHealth();
  const online = !!data && data.chat_model_ready;
  const label = isLoading ? "Checking AI engine…" : online ? "AI engine online" : "AI engine offline";

  return (
    <div className="flex items-start gap-2.5 rounded-xl bg-surface-muted px-3 py-2.5 text-xs" aria-live="polite">
      <span className="relative mt-1 flex h-2 w-2 shrink-0">
        {online && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" />}
        <span className={cn("relative inline-flex h-2 w-2 rounded-full",
          isLoading ? "bg-muted-foreground" : online ? "bg-success" : "bg-danger")} />
      </span>
      <div className="min-w-0">
        <p className="font-semibold text-foreground">{label}</p>
        <p className="mt-0.5 flex items-center gap-1 truncate text-muted-foreground">
          <Cpu className="h-3 w-3 shrink-0" aria-hidden />
          {online ? `${data.chat_model} · local GPU` : isError ? "Start backend\\start.ps1" : "Connecting"}
        </p>
      </div>
    </div>
  );
}
