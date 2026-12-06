import type { ReactNode } from "react";
import { Reveal } from "./Reveal";
import { WhatsAppIcon, MailIcon } from "./icons/WhatsAppIcon";

interface Deliverable {
  title: string;
  body: string;
  phase: "Setup" | "Ongoing";
  icon: ReactNode;
}

const DELIVERABLES: Deliverable[] = [
  {
    title: "Offer & Buyer Setup",
    phase: "Setup",
    body: "We take your website or story and set up who we should reach.",
    icon: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" />
      </>
    ),
  },
  {
    title: "Buyer & Contact Search",
    phase: "Setup",
    body: "Our team + smart AI find matching businesses and key people.",
    icon: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="M21 21l-5.2-5.2" />
        <circle cx="10.5" cy="8.5" r="2" />
        <path d="M7 13.5c.7-1.5 2-2.2 3.5-2.2s2.8.7 3.5 2.2" />
      </>
    ),
  },
  {
    title: "Message & Follow-Up Writing",
    phase: "Ongoing",
    body: "Friendly first messages and follow-ups shaped around what you sell.",
    icon: <path d="M4 20h4l10.5-10.5a2.8 2.8 0 00-4-4L4 16v4zM13.5 6.5l4 4" />,
  },
  {
    title: "Reply Sorting",
    phase: "Ongoing",
    body: "See who answered, who has questions, and who wants to talk.",
    icon: (
      <>
        <path d="M21 11.5a8.4 8.4 0 01-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1121 11.5z" />
        <path d="M8.5 10.5h7M8.5 13.5h4" />
      </>
    ),
  },
  {
    title: "Meeting Booking Link",
    phase: "Ongoing",
    body: "Easy next step to put real calls on your calendar.",
    icon: (
      <>
        <rect x="3" y="4.5" width="18" height="16" rx="2.5" />
        <path d="M8 2.5v4M16 2.5v4M3 10h18M9.5 15l2 2 3.5-3.5" />
      </>
    ),
  },
  {
    title: "WhatsApp & Email Results Handoff",
    phase: "Ongoing",
    body: "Every warm reply, booked call, and campaign update is sent straight to your WhatsApp and email inbox—no complicated dashboard to check.",
    icon: (
      <>
        <path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.6A8.4 8.4 0 1 1 21 11.5z" />
        <path d="M8 11.5h8M8 14.5h5" />
      </>
    ),
  },
];

export function Deliverables() {
  return (
    <section
      id="what-you-get"
      className="relative w-full min-w-0 overflow-x-clip border-t border-line bg-canvas/65 py-7 sm:py-10 md:py-12"
    >
      <div className="mx-auto w-full min-w-0 max-w-7xl px-4 sm:px-6 md:px-8">
        <Reveal className="mb-7 w-full min-w-0 max-w-2xl sm:mb-9">
          <h2 className="t-h2 mt-2.5 min-w-0 font-semibold text-ink">
            What you get when you start.
          </h2>
          <p className="t-body mt-3 min-w-0 text-muted">
            Simple pieces working together so you aren't stuck doing everything by hand.
          </p>
        </Reveal>

        <div className="grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {DELIVERABLES.map((item, i) => (
            <Reveal
              key={item.title}
              delay={((i % 3) + 1) as 1 | 2 | 3}
              className="group h-full w-full min-w-0 rounded-2xl border border-line bg-card p-4 transition-all hover:border-sky hover:shadow-lg hover:shadow-[#DCE7F3]/50 sm:p-5"
            >
              <div className="flex w-full min-w-0 items-center justify-between gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-line bg-canvas text-ink transition-colors group-hover:border-solid group-hover:bg-solid group-hover:text-on-solid">
                  {item.title === "WhatsApp & Email Results Handoff" ? (
                    <MailIcon className="h-4 w-4" />
                  ) : (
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
                    {item.icon}
                  </svg>
                  )}
                </span>
                <span
                  className={
                    item.phase === "Setup"
                      ? "shrink-0 rounded-full bg-sky/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink"
                      : "shrink-0 rounded-full border border-line bg-canvas px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted"
                  }
                >
                  {item.phase}
                </span>
              </div>
              <h3 className="t-h3 mt-5 min-w-0 font-semibold text-ink">{item.title}</h3>
              <p className="t-small mt-2.5 min-w-0 leading-relaxed text-muted">{item.body}</p>
              {item.title === "WhatsApp & Email Results Handoff" && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-ink">
                    <WhatsAppIcon className="h-3 w-3" />
                    WhatsApp
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-ink">
                    <MailIcon className="h-3 w-3" />
                    Email
                  </span>
                </div>
              )}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
