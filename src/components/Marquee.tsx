import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { cn } from "../utils/cn";

export interface MarqueeItem {
  /** Unique key for React list rendering */
  id: string;
  content: ReactNode;
}

interface MarqueeProps {
  items: MarqueeItem[];
  /** Mobile card width class, e.g. "w-[85vw] max-w-[360px]" */
  mobileCardClass?: string;
  /** Base card classes applied to every item */
  itemClassName?: string;
  /** Seconds for a full loop. Default 42 */
  duration?: number;
  /** Reverse direction */
  reversed?: boolean;
  /** Space between cards */
  gap?: string;
  /** Show the pause/resume control button */
  showToggle?: boolean;
  /** Accessible label for the region */
  label?: string;
}

/**
 * Smooth continuous marquee.
 * - Mobile: cards sized to be read one at a time.
 * - Pauses on hover, touch-hold and drag.
 * - Respects prefers-reduced-motion (falls back to native swipe scrolling).
 * - Duplicates items once so the -50% translate loop is seamless.
 */
export function Marquee({
  items,
  mobileCardClass = "w-[85vw] max-w-[360px]",
  itemClassName,
  duration = 42,
  reversed = false,
  gap = "gap-4",
  showToggle = false,
  label = "Scrollable card carousel",
}: MarqueeProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const resumeTimer = useRef<number | undefined>(undefined);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragState = useRef({ startX: 0, dragging: false, moved: false });

  // Clear any pending resume timer on unmount
  useEffect(() => () => window.clearTimeout(resumeTimer.current), []);

  // Build the looped list (items + duplicate set for the seamless wrap)
  const looped = [...items, ...items.map((i) => ({ ...i, id: `${i.id}-copy` }))];

  // Keyboard focus on interactive children (buttons/links inside cards) pauses so users can read
  useEffect(() => {
    const node = viewportRef.current;
    if (!node) return;

    function onFocusIn() {
      setIsPaused(true);
    }
    function onFocusOut() {
      setIsPaused(false);
    }

    node.addEventListener("focusin", onFocusIn);
    node.addEventListener("focusout", onFocusOut);
    return () => {
      node.removeEventListener("focusin", onFocusIn);
      node.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    window.clearTimeout(resumeTimer.current);
    dragState.current = { startX: e.clientX, dragging: true, moved: false };
    setIsDragging(true);
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!dragState.current.dragging) return;
    const delta = Math.abs(e.clientX - dragState.current.startX);
    if (delta > 6) dragState.current.moved = true;
  }

  function handlePointerUp() {
    dragState.current.dragging = false;
    setIsDragging(false);
    // Give the reader a beat to settle before motion resumes after a tap
    resumeTimer.current = window.setTimeout(() => setIsPaused(false), 1400);
  }

  return (
    <div
      className={cn("relative w-full min-w-0", isDragging && "marquee-paused")}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
        <div
          ref={viewportRef}
          role="group"
          aria-label={label}
          data-reversed={reversed}
        className={cn(
          "marquee-viewport w-full min-w-0 py-1",
          isPaused && "marquee-paused",
          "touch-pan-y select-none"
        )}
        style={{ ["--marquee-duration" as string]: `${duration}s` }}
      >
        <div
          className={cn("marquee-track items-stretch", gap)}
          data-paused={isPaused}
        >
          {looped.map((item, index) => (
            <div
              key={`${item.id}-${index}`}
              className={cn(
                "shrink-0 min-w-0",
                // Mobile-first sizing: cleanly readable one card at a time
                mobileCardClass,
                // Tablet / desktop: comfortable equal-width cards
                "sm:w-[340px] md:w-[380px] lg:w-[400px]",
                itemClassName
              )}
            >
              {item.content}
            </div>
          ))}
        </div>
      </div>

      {showToggle && (
        <div className="mt-5 flex items-center justify-center">
          <button
            type="button"
            onClick={() => {
              window.clearTimeout(resumeTimer.current);
              setIsPaused((v) => !v);
            }}
            aria-pressed={isPaused}
            className="marquee-toggle inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-muted transition-colors hover:border-solid hover:text-ink"
          >
            {isPaused ? (
              <>
                <svg
                  className="h-3 w-3"
                  viewBox="0 0 12 12"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M2.5 1.5l7 4.5-7 4.5z" />
                </svg>
                Resume motion
              </>
            ) : (
              <>
                <svg
                  className="h-3 w-3"
                  viewBox="0 0 12 12"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <rect x="2" y="1.5" width="2.4" height="9" rx="0.6" />
                  <rect x="7.6" y="1.5" width="2.4" height="9" rx="0.6" />
                </svg>
                Pause motion
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
