import { cn } from "@/lib/utils";

type LogoSize = "sm" | "md" | "lg";

const MARK_PX: Record<LogoSize, number> = { sm: 20, md: 24, lg: 28 };
const TEXT_CLS: Record<LogoSize, string> = {
  sm: "text-sm",
  md: "text-[15px]",
  lg: "text-lg",
};

/**
 * Flat monochrome geometric "A" mark — an ascending apex symbolizing candidate ranking.
 * No gradients, glows, or 3D hover tilts.
 */
export function AptivMark({
  size = 24,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      role="img"
      aria-label="Aptiv"
    >
      <rect width="32" height="32" rx="7" fill="currentColor" />
      <path
        d="M9.5 23L16 8.5L22.5 23M12 18H20"
        stroke="rgb(var(--background))"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({
  size = "md",
  className,
  showText = true,
  showMark = true,
}: {
  size?: LogoSize;
  className?: string;
  showText?: boolean;
  showMark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2 select-none text-foreground", className)}>
      {showMark && <AptivMark size={MARK_PX[size]} />}
      {showText && (
        <span
          className={cn(
            "font-sans font-medium tracking-[-0.02em] text-foreground",
            TEXT_CLS[size]
          )}
        >
          Aptiv
        </span>
      )}
    </span>
  );
}

export default Logo;
