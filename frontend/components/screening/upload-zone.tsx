"use client";

import { useCallback, useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Drag-and-drop + click-to-browse PDF dropzone. Validation is delegated to the
 * caller (it owns the accepted/rejected split and messaging).
 */
export function UploadZone({
  onFiles,
  multiple = false,
  label,
  hint,
  disabled,
}: {
  onFiles: (files: File[]) => void;
  multiple?: boolean;
  label: string;
  hint: string;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      if (disabled) return;
      const files = Array.from(e.dataTransfer.files);
      if (files.length) onFiles(files);
    },
    [onFiles, disabled]
  );

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      aria-label={label}
      onClick={() => !disabled && inputRef.current?.click()}
      onKeyDown={(e) => {
        if (disabled) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setDragging(false);
        }
      }}
      onDrop={handleDrop}
      className={cn(
        "group flex cursor-pointer flex-col items-center justify-center rounded-xl border px-6 py-10 text-center",
        "transition-[background-color,border-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        dragging
          ? "ai-border-active border-solid"
          : "border-dashed border-border-strong bg-surface-muted/50 hover:border-foreground/30 hover:bg-surface-muted",
        disabled && "pointer-events-none opacity-50"
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) onFiles(files);
          // Reset so re-selecting the same file fires change again.
          e.target.value = "";
        }}
      />
      <div
        className={cn(
          "grid h-10 w-10 place-items-center rounded-lg border bg-surface text-foreground-secondary",
          "transition-[border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
          dragging
            ? "scale-[1.04] border-border-strong text-foreground"
            : "border-border group-hover:border-border-strong group-hover:text-foreground"
        )}
      >
        <UploadCloud className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden />
      </div>
      <p className="mt-3.5 text-sm font-medium text-foreground">{label}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
