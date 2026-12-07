import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

interface NicheCard {
  name: string;
  aside: string;
  body: string;
  icon: ReactNode;
}

const NICHES: NicheCard[] = [
  {
    name: "B2B Marketing, Creative & PR Agencies",
    aside: "Paid media, brand, content, public relations",
    body: "Reach founders and marketing leaders at B2B firms launching products or expanding into new markets.",
    icon: (
      <>
        <path d="M12 19l7-7 3 3-7 7-3-3z" />
        <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
        <path d="M2 2l7.586 7.586" />
        <circle cx="11" cy="11" r="2" />
      </>
    ),
  },
  {
    name: "IT Consulting, Cybersecurity & MSPs",
    aside: "Managed IT, security, cloud support",
    body: "Reach IT and operations leaders facing security reviews, insurance renewals, or office growth.",
    icon: (
      <>
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4M7 9l2 2-2 2M12 13h4" />
      </>
    ),
  },
  {
    name: "Recruitment, Staffing & Executive Search",
    aside: "Specialist hiring, staffing, search",
    body: "Reach people leaders and hiring managers with open specialist roles or new contracts to deliver.",
    icon: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20v-1a6 6 0 0112 0v1M16 5a3 3 0 010 6M18 14a5 5 0 013 5v1" />
      </>
    ),
  },
  {
    name: "Commercial Real Estate, Property & Logistics/Freight",
    aside: "Commercial space, property, freight",
    body: "Reach operations and property leaders opening locations, renewing leases, or moving more goods.",
    icon: (
      <>
        <path d="M1 8h13v9H1zM14 11h4l3 3v3h-7z" />
        <circle cx="5.5" cy="18.5" r="1.8" />
        <circle cx="17.5" cy="18.5" r="1.8" />
      </>
    ),
  },
  {
    name: "B2B SaaS Startups & Fractional Executives",
    aside: "B2B software, GTM, fractional leadership",
    body: "Reach SaaS founders hiring sales teams, raising funds, or entering a new business market.",
    icon: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M8 8h8M8 12h3M8 16h6M16 12h.01" />
      </>
    ),
  },
  {
    name: "B2B Wholesale Distributors",
    aside: "Branded merchandise, bags, furnishings, supplies",
    body: "Reach procurement and facilities teams buying branded goods or bulk supplies for multiple sites.",
    icon: (
      <>
        <path d="M3 7l9-4 9 4v10l-9 4-9-4V7z" />
        <path d="M3 7l9 4 9-4M12 11v10" />
      </>
    ),
  },
];

export function WhoWeHelp() {
  return (
    <section
      id="who-we-help"
      className="relative w-full min-w-0 overflow-x-clip border-t border-line bg-canvas/65 py-7 sm:py-10 md:py-12"
    >
      <div className="mx-auto w-full min-w-0 max-w-7xl px-4 sm:px-6 md:px-8">
        <Reveal className="mx-auto mb-6 w-full min-w-0 max-w-3xl text-center sm:mb-8">
          <h2 className="t-h2 mx-auto mt-2.5 min-w-0 font-semibold text-ink">
            Built for six B2B sectors across three markets.
          </h2>
          <p className="t-body mx-auto mt-3 min-w-0 max-w-2xl text-muted">
            From agencies and software firms to specialist suppliers, we shape outreach around
            real buying signals in Ghana, the United States, and the United Kingdom.
          </p>
          <div className="mt-5 inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full border border-sky bg-card px-4 py-2 text-xs font-medium text-muted">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
            </span>
            Active across Ghana · United States · United Kingdom
          </div>
        </Reveal>

        <div className="grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {NICHES.map((niche, i) => (
            <Reveal
              key={niche.name}
              delay={((i % 3) + 1) as 1 | 2 | 3}
              className="group h-full w-full min-w-0 rounded-2xl border border-line bg-card p-4 transition-all hover:border-sky hover:shadow-lg hover:shadow-[#DCE7F3]/50 sm:p-5"
            >
              <div className="flex w-full min-w-0 items-center justify-between gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-line bg-canvas text-ink transition-colors group-hover:border-solid group-hover:bg-solid group-hover:text-on-solid">
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {niche.icon}
                  </svg>
                </span>
                <span className="t-micro min-w-0 truncate text-right text-faint">{niche.aside}</span>
              </div>
              <h3 className="t-h3 mt-5 min-w-0 font-semibold text-ink">{niche.name}</h3>
              <p className="t-small mt-2.5 min-w-0 leading-relaxed text-muted">{niche.body}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
