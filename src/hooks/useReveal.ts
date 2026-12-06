import { useEffect, useRef, useState, type RefObject } from "react";

export interface UseRevealOptions {
  /** Fraction of element visible before revealing. Default 0.12 */
  threshold?: number;
  /** Reveal only once (default true) */
  once?: boolean;
  /** Root margin for earlier trigger */
  rootMargin?: string;
  /** Start revealed (used for above-the-fold content) */
  immediate?: boolean;
}

/**
 * Ultra-smooth scroll reveal. Uses IntersectionObserver + GPU-accelerated
 * transform/opacity transitions. Elements stay visible once revealed (once: true).
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(
  options: UseRevealOptions = {}
): { ref: RefObject<T | null>; isVisible: boolean } {
  const { threshold = 0.12, once = true, rootMargin = "0px 0px -8% 0px", immediate = false } =
    options;
  const ref = useRef<T | null>(null);
  const [isVisible, setIsVisible] = useState(immediate);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    // Reduced motion or unsupported: render immediately with no animation
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (immediate || prefersReduced || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      node.classList.add("is-visible", "reveal-immediate");
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            node.classList.add("is-visible");
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setIsVisible(false);
            node.classList.remove("is-visible");
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, once, rootMargin, immediate]);

  return { ref, isVisible };
}
