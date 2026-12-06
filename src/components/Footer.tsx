import { BRAND_CONFIG } from "../config/brand";
import { Logo } from "./Logo";
import { Reveal } from "./Reveal";

export function Footer() {
  return (
    <footer className="w-full min-w-0 overflow-x-clip border-t border-line bg-card">
      <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-10 sm:px-6 sm:py-16 md:px-8">
        <div className="grid w-full min-w-0 grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-10 md:grid-cols-5">
          {/* Brand column */}
          <Reveal className="w-full min-w-0 sm:col-span-2">
            <Logo />
            <p className="t-small mt-4 min-w-0 max-w-xs leading-relaxed text-muted">
              {BRAND_CONFIG.description}
            </p>
            <div className="mt-5 flex w-fit max-w-full items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1.5 text-[11px] font-medium leading-relaxed text-muted">
              <svg
                className="h-3.5 w-3.5 shrink-0"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <circle cx="8" cy="8" r="6.5" />
                <path d="M1.5 8h13M8 1.5c2 2 3 4 3 6.5s-1 4.5-3 6.5" />
              </svg>
              <span className="min-w-0">Serving {BRAND_CONFIG.regionsList.join(" · ")}</span>
            </div>
          </Reveal>

          {/* Product */}
          <Reveal delay={1} className="w-full min-w-0">
            <h4 className="t-micro font-semibold uppercase tracking-wider text-ink">
              Product
            </h4>
            <ul className="mt-3.5 w-full min-w-0 space-y-2.5">
              {BRAND_CONFIG.footer.product.map((l) => (
                <li key={l.label} className="min-w-0">
                  <a
                    href={l.href}
                    className="t-small transition-colors hover:text-ink text-muted"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>

          {/* Company */}
          <Reveal delay={2} className="w-full min-w-0">
            <h4 className="t-micro font-semibold uppercase tracking-wider text-ink">
              Company
            </h4>
            <ul className="mt-3.5 w-full min-w-0 space-y-2.5">
              {BRAND_CONFIG.footer.company.map((l) => (
                <li key={l.label} className="min-w-0">
                  <a
                    href={l.href}
                    className="t-small transition-colors hover:text-ink text-muted"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>

          {/* Legal */}
          <Reveal delay={3} className="w-full min-w-0">
            <h4 className="t-micro font-semibold uppercase tracking-wider text-ink">
              Privacy &amp; Safety
            </h4>
            <ul className="mt-3.5 w-full min-w-0 space-y-2.5">
              {BRAND_CONFIG.footer.legal.map((l) => (
                <li key={l.label} className="min-w-0">
                  <a
                    href={l.href}
                    className="t-small transition-colors hover:text-ink text-muted"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        {/* Bottom bar */}
        <div className="mt-8 flex w-full min-w-0 flex-col items-start justify-between gap-3 border-t border-line pt-6 sm:mt-14 sm:flex-row sm:items-center sm:gap-4">
          <p className="t-micro text-faint">
            © 2026 {BRAND_CONFIG.name}. All rights reserved.
          </p>
          <div className="flex shrink-0 items-center gap-4">
            <a
              href="#"
              aria-label="X"
              className="text-faint transition-colors hover:text-ink"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <a
              href="#"
              aria-label="LinkedIn"
              className="text-faint transition-colors hover:text-ink"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.063 2.063 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
