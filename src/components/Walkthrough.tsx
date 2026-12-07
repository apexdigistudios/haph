import { useState } from "react";
import { NICHE_PREVIEWS, type NicheId } from "../config/brand";
import { Marquee, type MarqueeItem } from "./Marquee";
import { Reveal } from "./Reveal";
import { cn } from "../utils/cn";
import { WhatsAppIcon, MailIcon } from "./icons/WhatsAppIcon";

/** Order of the niche switcher pills (per copy spec). */
const NICHE_ORDER: NicheId[] = ["agencies", "it", "recruitment", "realestate", "saas", "wholesale"];

function buildItems(niche: NicheId): MarqueeItem[] {
  const example = NICHE_PREVIEWS[niche];
  const shell =
    "flex h-full w-full min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 sm:p-5";
  const stepLabel = "t-micro font-semibold uppercase tracking-[0.14em] text-muted-2";
  const body = "t-small mt-2 min-w-0 leading-relaxed text-muted";
  const exampleStrip =
    "mt-auto w-full min-w-0 rounded-xl border border-line bg-canvas px-3.5 py-3 pt-3";
  const exampleLabel = "t-micro font-semibold text-ink";
  const exampleText = "t-micro mt-0.5 leading-relaxed text-muted-2";

  return [
    {
      id: "stage-1",
      content: (
        <div className={shell}>
          <p className={stepLabel}>Step 1 · Learn What You Sell &amp; Who Buys</p>
          <h3 className="t-h3 mt-2 min-w-0 font-semibold text-ink">Learn your offer &amp; your buyers</h3>
          <p className={body}>
            You share your website or a short note about what you sell. Smart AI + our team map out
            your offer, pick the right business types and decision-makers in Ghana, the US, or the
            UK, and spot buyers who need help right now.
          </p>
          <div className={exampleStrip}>
            <p className={exampleLabel}>Example: {example.businessName}</p>
            <p className={exampleText}>{example.offerSummary}</p>
          </div>
        </div>
      ),
    },
    {
      id: "stage-2",
      content: (
        <div className={shell}>
          <p className={stepLabel}>Step 2 · Find &amp; Check Good-Fit Buyers</p>
          <h3 className="t-h3 mt-2 min-w-0 font-semibold text-ink">Find buyers, drop bad fits</h3>
          <p className={body}>
            We search for matching companies and key people (up to a 98% fit match), check their
            details, and filter out bad fits so you don&apos;t waste time on cold lists or random
            guesses.
          </p>
          <div className={exampleStrip}>
            <p className={exampleLabel}>Top match: {example.matches[0].category}</p>
            <p className={exampleText}>
              {example.matches[0].score}% fit · {example.matches[0].region}
            </p>
            <p className={`${exampleLabel} mt-2`}>Buying signal</p>
            <p className={exampleText}>{example.buyingSignal}</p>
          </div>
        </div>
      ),
    },
    {
      id: "stage-3",
      content: (
        <div className={shell}>
          <p className={stepLabel}>Step 3 · Write &amp; Send Personal Messages</p>
          <h3 className="t-h3 mt-2 min-w-0 font-semibold text-ink">Write and send real messages</h3>
          <p className={body}>
            Smart AI drafts short, natural messages for each buyer and our team checks the flow —
            sending personal outreach and polite follow-ups so busy buyers actually see and answer
            you.
          </p>
          <div className={exampleStrip}>
            <p className={exampleLabel}>Outreach angle</p>
            <p className={exampleText}>{example.outreachAngle}</p>
            <p className={`${exampleLabel} mt-2`}>Sample subject: {example.sampleEmail.subject}</p>
            <p className={exampleText}>To {example.sampleEmail.toName} · {example.sampleEmail.toRole}</p>
          </div>
        </div>
      ),
    },
    {
      id: "stage-4",
      content: (
        <div className={shell}>
          <p className={stepLabel}>Step 4 · Sort Replies &amp; Book Your Calendar</p>
          <h3 className="t-h3 mt-2 min-w-0 font-semibold text-ink">Sort replies, book your calendar</h3>
          <p className={body}>
            When buyers reply with interest, we sort warm responses and send booked calls and
            updates planned for WhatsApp and email once delivery is enabled.
          </p>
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
          <div className={exampleStrip}>
            <p className={exampleLabel}>“{example.sampleReply.prospectReply}”</p>
            <p className={exampleText}>{example.sampleReply.bookedSlot}</p>
          </div>
        </div>
      ),
    },
  ];
}

export function Walkthrough() {
  const [niche, setNiche] = useState<NicheId>("wholesale");
  const items = buildItems(niche);

  return (
    <section id="how-it-works" className="relative w-full min-w-0 scroll-mt-20 bg-transparent pb-16 pt-6 sm:pb-20 sm:pt-8 md:pb-24">
      <div className="mx-auto w-full min-w-0 max-w-7xl px-4 sm:px-6 md:px-8">
        <div className="mx-auto w-full min-w-0 max-w-6xl">
          <Reveal className="mb-6 w-full min-w-0 text-center sm:mb-8">
            <h2 className="t-h2 mx-auto mt-2 min-w-0 font-semibold text-ink">
              Watch How We Turn Cold Strangers Into Paying Clients In 7 Days
            </h2>
            <p className="t-body mx-auto mt-3 min-w-0 max-w-2xl text-muted">
              No hiring salespeople. No wasting money on ads that flop. Just a done-for-you client
              machine run by real people + smart AI.
            </p>
          </Reveal>

          <Reveal delay={1} className="w-full min-w-0">
            <div className="flex w-full min-w-0 flex-wrap items-center justify-center gap-2 px-1">
              {NICHE_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setNiche(id)}
                  className={cn(
                    "min-w-0 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-all sm:px-4",
                    niche === id
                      ? "border-solid bg-solid text-white"
                      : "border-line bg-canvas text-muted hover:border-sky hover:text-ink"
                  )}
                >
                  {NICHE_PREVIEWS[id].label}
                </button>
              ))}
            </div>
          </Reveal>

          <Reveal delay={2} className="mt-6 w-full min-w-0 sm:mt-8">
            <div className="relative w-full min-w-0 overflow-hidden rounded-2xl border border-line bg-canvas shadow-xl shadow-[#C5D3E2]/25 sm:shadow-2xl sm:shadow-[#C5D3E2]/30">
              <div className="flex w-full min-w-0 items-center gap-2.5 border-b border-line bg-card px-3 py-2.5 sm:px-4 sm:py-3">
                <div className="flex shrink-0 gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#fca5a5]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#fcd34d]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#86efac]" />
                </div>
                <div className="t-micro min-w-0 flex-1 truncate rounded-md border border-line bg-canvas px-2.5 py-1 text-muted-2 sm:px-3">
                  Example walkthrough · {NICHE_PREVIEWS[niche].label}
                </div>
              </div>

              <div className="w-full min-w-0 bg-surface/70 py-5 sm:py-6">
                <Marquee
                  items={items}
                  mobileCardClass="w-[85vw] max-w-[360px]"
                  duration={46}
                  gap="gap-3 sm:gap-4"
                  label="How Hafnyx works — four steps"
                />
              </div>

              <div className="flex w-full min-w-0 items-center justify-center gap-2 border-t border-line bg-card px-4 py-3">
                <svg
                  className="h-3.5 w-3.5 shrink-0 text-faint"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M2.5 8h11m0 0L10 4.5M13.5 8L10 11.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <p className="t-micro text-center text-muted-2">
                  Cards glide automatically · Touch, hold or hover any card to pause and read
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
