import { useEffect, useState } from "react";
import { BRAND_CONFIG } from "../config/brand";
import { Logo } from "./Logo";
import { cn } from "../utils/cn";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY >= 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed top-0 inset-x-0 z-30 w-full min-w-0 transition-all duration-300">
      {/* The bar sits directly over the hero: fully transparent at the top so
          <Threads /> runs clean to the viewport edge, then morphs into a
          floating rounded pill with crisp contrast once the user scrolls. */}
      <div
        className={cn(
          "flex h-12 items-center justify-between gap-2 transition-all duration-300 sm:h-14",
          scrolled
            ? "mx-3 mt-2 rounded-full border border-slate-200/80 bg-white/90 px-3 shadow-md backdrop-blur-md sm:mx-6 sm:px-4"
            : "mx-auto max-w-7xl border border-transparent bg-transparent px-4 shadow-none sm:px-6 md:px-8"
        )}
      >
        {/* Left: brand wordmark / logo */}
        <a href="#hero" className="flex min-w-0 shrink-0 items-center" aria-label="Hafnyx home">
          <Logo />
        </a>

        {/* Desktop (>= 768px): direct section links on the bar, no hamburger */}
        <nav aria-label="Sections" className="hidden min-w-0 items-center gap-5 md:flex lg:gap-7">
          {BRAND_CONFIG.nav.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="whitespace-nowrap text-[13px] font-medium text-muted transition-colors hover:text-ink"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right: primary CTA (desktop) */}
        <div className="hidden shrink-0 items-center md:flex">
          <a
            href="#cta"
            className="inline-flex items-center rounded-full bg-solid px-4 py-2 text-[13px] font-semibold leading-relaxed text-white transition-all hover:bg-black hover:shadow-lg hover:shadow-black/10"
          >
            {BRAND_CONFIG.primaryCta}
            <svg className="ml-1.5 h-3.5 w-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 8h10m-3-3 3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>

        {/* Small screens (< 768px): compact hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-white/70 text-ink transition-colors hover:bg-white md:hidden"
        >
          <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {mobileOpen ? (
              <path d="M6 6l12 12M6 18L18 6" strokeLinecap="round" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile dropdown — neat, roomy, never cramped */}
      <div
        className={cn(
          "overflow-hidden transition-all duration-300 md:hidden",
          mobileOpen ? "max-h-[480px] opacity-100" : "max-h-0 opacity-0"
        )}
      >
        <div
          className={cn(
            "mx-3 mt-2 overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 shadow-lg backdrop-blur-md sm:mx-6"
          )}
        >
          <nav aria-label="Menu" className="max-h-[340px] overflow-y-auto px-2 py-2">
            {BRAND_CONFIG.nav.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-[13px] font-medium leading-relaxed text-muted transition-colors hover:bg-canvas hover:text-ink"
              >
                {item.label}
              </a>
            ))}
            <div className="my-1.5 border-t border-line" />
            <a
              href="#cta"
              onClick={() => setMobileOpen(false)}
              className="mx-2 mt-1 mb-2 flex items-center justify-center rounded-full bg-solid px-4 py-3 text-center text-[13px] font-semibold leading-relaxed text-white transition-colors hover:bg-black"
            >
              {BRAND_CONFIG.primaryCta}
            </a>
          </nav>
        </div>
      </div>
    </header>
  );
}
