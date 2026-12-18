import { cn } from "@/lib/utils";

type BadgeVariant = "neutral" | "success" | "warning" | "danger" | "brand";

const VARIANTS: Record<BadgeVariant, string> = {
  neutral: "bg-surface-muted text-foreground-secondary border-border",
  success: "bg-surface-muted text-success border-success/25",
  warning: "bg-surface-muted text-warning border-warning/25",
  danger: "bg-surface-muted text-danger border-danger/25",
  // "brand" stays crisp monochrome unless used on active AI states (via ai-border-active).
  brand: "bg-surface-elevated text-foreground border-border-strong",
};

export function Badge({
  children,
  variant = "neutral",
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium leading-4",
        VARIANTS[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
