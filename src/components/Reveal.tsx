import type { ReactNode } from "react";
import { useReveal } from "../hooks/useReveal";
import { cn } from "../utils/cn";

export interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Stagger step 0-5 (adds 70ms each) */
  delay?: 0 | 1 | 2 | 3 | 4 | 5;
  /** Entry direction */
  direction?: "up" | "left" | "right";
  /** Above-the-fold: skip animation entirely */
  immediate?: boolean;
  as?: "div" | "section" | "li" | "article" | "header" | "footer";
}

/**
 * Reveals content with a soft-focus blur and vertical drift when it enters view.
 * The shared observer settles each element once and respects reduced motion.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  direction = "up",
  immediate = false,
  as: Tag = "div",
}: RevealProps) {
  const { ref } = useReveal<HTMLDivElement>({ immediate });

  const directionClass =
    direction === "left" ? "reveal-from-left" : direction === "right" ? "reveal-from-right" : "";

  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={cn(
        "reveal min-w-0",
        directionClass,
        delay > 0 && `reveal-delay-${delay}`,
        immediate && "reveal-immediate",
        className
      )}
    >
      {children}
    </Tag>
  );
}
