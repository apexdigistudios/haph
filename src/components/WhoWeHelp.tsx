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
    name: "Bulk Goods & Packaging",
    aside: "Bags, boxes, wholesale items, supplies",
    body: "Reach shop owners, event planners, hotels, and buyers who order in larger amounts.",
    icon: (
      <>
        <path d="M3 7l9-4 9 4v10l-9 4-9-4V7z" />
        <path d="M3 7l9 4 9-4M12 11v10" />
      </>
    ),
  },
  {
    name: "Schools & Local Shops",
    aside: "Schools, clinics, salons, local services",
    body: "Reach local decision-makers with simple, friendly messages that fit nearby communities.",
    icon: (
      <>
        <path d="M3 21h18M5 21V8l7-5 7 5v13" />
        <path d="M9 21v-6h6v6M9 11h.01M15 11h.01" />
      </>
    ),
  },
  {
    name: "Marketing & Design Teams",
    aside: "Ads, branding, content, creative work",
    body: "Reach business owners and marketing leads who want more customers without hiring full-time staff.",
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
    name: "Tech & Computer Help",
    aside: "Websites, apps, IT support, tools",
    body: "Reach owners and managers who need dependable tech help to save time or fix problems.",
    icon: (
      <>
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4M7 9l2 2-2 2M12 13h4" />
      </>
    ),
  },
  {
    name: "Hiring, Property & Delivery",
    aside: "Staffing, spaces, moving goods, logistics",
    body: "Reach busy managers and owners who need reliable workers, space, or delivery right now.",
    icon: (
      <>
        <path d="M1 8h13v9H1zM14 11h4l3 3v3h-7z" />
        <circle cx="5.5" cy="18.5" r="1.8" />
        <circle cx="17.5" cy="18.5" r="1.8" />
      </>
    ),
  },
  {
    name: "Food, Hotels & Events",
    aside: "Catering, venues, hospitality, planners",
    body: "Reach event organizers, managers, and companies planning gatherings or buying supplies.",
    icon: (
      <>
        <path d="M4 3v7a2 2 0 002 2v9M8 3v7a2 2 0 01-2 2M6 3v5" />
        <path d="M15 3c-1.5 2-2 4.5-2 7 0 2 1 3 3 3v8M16 3v18" />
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
            Built for many kinds of businesses and markets.
          </h2>
          <p className="t-body mx-auto mt-3 min-w-0 max-w-2xl text-muted">
            Whether you sell bulk goods in Accra, run a local service, or offer B2B help in the US
            or UK, we shape the message to fit how buyers talk.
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
