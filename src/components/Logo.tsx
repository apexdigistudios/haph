import { BRAND_CONFIG } from "../config/brand";
import { cn } from "../utils/cn";

interface LogoProps {
  className?: string;
  /** Render brand name text next to mark */
  showWordmark?: boolean;
  /** Color variant */
  variant?: "dark" | "light";
}

/**
 * Simple geometric sky/horizon placeholder mark.
 * Designed to be swapped out cleanly — replace the <svg> contents or the whole component later.
 */
export function Logo({ className, showWordmark = true, variant = "dark" }: LogoProps) {
  const textColor = variant === "dark" ? "text-ink" : "text-on-solid";
  const accentColor = "currentColor";

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-7 w-7 shrink-0"
        aria-hidden="true"
      >
        {/* Sun/circle rising */}
        <circle cx="16" cy="17" r="5.5" fill="currentColor" />
        {/* Horizon line */}
        <path
          d="M3 21.5h26"
          stroke={accentColor}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Upper sky arc */}
        <path
          d="M3 21.5c3-5 8-8 13-8s10 3 13 8"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      {showWordmark && (
        <span className={cn("text-[14px] font-semibold tracking-tight", textColor)}>
          {BRAND_CONFIG.name}
        </span>
      )}
    </div>
  );
}
