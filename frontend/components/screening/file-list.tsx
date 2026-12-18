"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FileText, X } from "lucide-react";
import { formatBytes } from "@/lib/file-validation";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function FileList({
  files,
  onRemove,
  emptyHint,
}: {
  files: File[];
  onRemove: (index: number) => void;
  emptyHint?: string;
}) {
  const reducedMotion = useReducedMotion();

  if (files.length === 0) {
    return emptyHint ? (
      <p className="px-1 py-3 text-[13px] text-muted-foreground">{emptyHint}</p>
    ) : null;
  }

  return (
    <ul className="mt-3 space-y-2">
      <AnimatePresence initial={false}>
        {files.map((file, i) => (
          <motion.li
            key={`${file.name}-${file.size}-${i}`}
            layout={!reducedMotion}
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 8 }}
            transition={{ duration: reducedMotion ? 0 : 0.18, ease: EASE_OUT }}
            className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2 transition-colors duration-150 hover:border-border-strong"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-border bg-surface-muted text-foreground-secondary">
              <FileText className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-foreground">{file.name}</p>
              <p className="font-mono text-xs tabular-nums text-muted-foreground">{formatBytes(file.size)}</p>
            </div>
            <button
              type="button"
              onClick={() => onRemove(i)}
              className="rounded-md p-1.5 text-muted-foreground transition-colors duration-150 hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
              aria-label={`Remove ${file.name}`}
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
            </button>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
