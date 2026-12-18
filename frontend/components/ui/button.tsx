"use client";

import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "outline" | "ghost" | "subtle" | "danger";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  // Solid monochrome fill; subtle Gemini blue-to-violet aura ONLY on hover.
  primary:
    "btn-ai-hover bg-primary text-primary-foreground hover:opacity-[0.94] disabled:border disabled:border-border disabled:bg-surface-elevated disabled:text-muted-foreground disabled:opacity-100",
  outline:
    "border border-border bg-surface text-foreground hover:border-border-strong hover:bg-surface-muted disabled:text-muted-foreground disabled:opacity-75",
  ghost:
    "text-foreground-secondary hover:bg-surface-muted hover:text-foreground",
  subtle:
    "bg-surface-muted text-foreground hover:bg-surface-elevated",
  danger:
    "border border-danger/30 bg-danger/10 text-danger hover:bg-danger/15",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] rounded-lg gap-1.5",
  md: "h-9 px-4 text-sm rounded-lg gap-2",
  lg: "h-11 px-5 text-sm rounded-lg gap-2",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex cursor-pointer select-none items-center justify-center whitespace-nowrap font-medium",
          "transition-[background-color,border-color,color,opacity,transform,box-shadow] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
          "active:scale-[0.985]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:pointer-events-none disabled:opacity-45",
          VARIANTS[variant],
          SIZES[size],
          className
        )}
        {...props}
      >
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
