import { cn } from "../utils/cn";

/**
 * Decorative helpers — no photos or sky images anywhere.
 * Depth now comes from the <Threads /> canvas and clean light/dark surfaces.
 *
 * CloudWisps is kept as a soft, photo-free horizon shade so existing sections
 * can keep their subtle edge treatment in both themes.
 */
export function CloudWisps({
  className,
  opacity = 0.7,
}: {
  className?: string;
  opacity?: number;
  tone?: "light" | "dark" | "white";
}) {
  return (
    <div
      className={cn("pointer-events-none absolute inset-x-0 h-px bg-line", className)}
      style={{ opacity }}
      aria-hidden="true"
    />
  );
}

/** Small subtle dot grid for the dark obsidian card. */
export function DotGrid({
  className,
  color = "#1f2937",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      className={className}
      aria-hidden="true"
      width="100%"
      height="100%"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id="dotGrid" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill={color} opacity="0.25" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#dotGrid)" />
    </svg>
  );
}
