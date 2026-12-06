import { Reveal } from "./Reveal";

/**
 * The bottleneck: doing it all yourself vs. Hafnyx (people + smart AI).
 * Same row labels on both sides so it reads as a direct comparison.
 */
const ROWS = [
  {
    label: "Speed to Customers",
    old: "Waiting weeks or months hoping someone recommends you.",
    hafnyx: "350+ buyers contacted and your first warm replies hitting in just 3 days.",
  },
  {
    label: "Cost & Risk",
    old: "Burning thousands on ads or paying a salesperson who quits.",
    hafnyx: "Start with a free sample — then one flat price for the buyers you want to reach.",
  },
  {
    label: "Who Does The Grinding",
    old: "You staying up late hunting contacts and sending messages one by one.",
    hafnyx: "Real people + smart AI run the entire pipeline 24/7 while you close deals.",
  },
  {
    label: "Predictable Growth",
    old: "Feast one week, starving the next.",
    hafnyx: "A repeatable tap you turn up whenever you want more paying customers.",
  },
];

function XMark() {
  return (
    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface text-faint">
      <svg className="h-3 w-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4">
        <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function CheckMark() {
  return (
    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-solid text-white">
      <svg className="h-3 w-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4">
        <path d="M3.5 8.5l3 3 6-6.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Problem() {
  return (
    <section
      id="problem"
      className="relative w-full min-w-0 overflow-x-clip border-t border-line bg-canvas/65 py-7 sm:py-10 md:py-12"
    >
      <div className="mx-auto w-full min-w-0 max-w-7xl px-4 sm:px-6 md:px-8">
        <Reveal className="mx-auto mb-6 w-full min-w-0 max-w-3xl text-center sm:mb-8">
          <h2 className="t-h2 mx-auto mt-2.5 min-w-0 font-semibold text-ink">
            Why Most Businesses Stay Stuck Broke And Waiting On Referrals
          </h2>
          <p className="t-body mx-auto mt-3 min-w-0 max-w-2xl text-muted">
            Hope is not a sales plan. When referrals dry up or you get too busy to chase leads, your
            cash flow stops dead. Here is why smart owners plug into Hafnyx:
          </p>
        </Reveal>

        <div className="mx-auto grid w-full min-w-0 max-w-5xl grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2 lg:items-stretch">
          {/* Doing it all yourself */}
          <Reveal delay={1} direction="left" className="h-full w-full min-w-0">
            <div className="flex h-full w-full min-w-0 flex-col rounded-2xl border border-line bg-card p-4 sm:p-5">
              <p className="t-micro font-semibold uppercase tracking-[0.14em] text-faint">
                The Slow Old Way
              </p>
              <h3 className="t-h3 mt-2 min-w-0 font-semibold text-muted">
                Waiting, hoping and chasing
              </h3>
              <dl className="mt-6 w-full min-w-0 flex-1 space-y-4">
                {ROWS.map((row) => (
                  <div key={row.label} className="flex w-full min-w-0 items-start gap-3">
                    <XMark />
                    <div className="min-w-0">
                      <dt className="t-micro font-semibold text-faint">{row.label}</dt>
                      <dd className="t-small mt-0.5 leading-relaxed text-muted-2">{row.old}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>

          {/* Hafnyx (People + Smart AI) */}
          <Reveal delay={2} direction="right" className="h-full w-full min-w-0">
            <div className="flex h-full w-full min-w-0 flex-col rounded-2xl border border-solid bg-gradient-to-b from-sky-soft via-white to-white p-4 shadow-xl shadow-[#8FBCE6]/30 sm:p-5">
              <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
                <p className="t-micro font-semibold uppercase tracking-[0.14em] text-ink">
                  Hafnyx GTM Engine
                </p>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-solid px-3 py-1 text-[10px] font-semibold tracking-wide text-white sm:text-[11px]">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-strong" />
                  Done for you
                </span>
              </div>
              <h3 className="t-h3 mt-2 min-w-0 font-semibold text-ink">
                Plug into the pipeline
              </h3>
              <dl className="mt-6 w-full min-w-0 flex-1 space-y-4">
                {ROWS.map((row) => (
                  <div key={row.label} className="flex w-full min-w-0 items-start gap-3">
                    <CheckMark />
                    <div className="min-w-0">
                      <dt className="t-micro font-semibold text-muted-2">{row.label}</dt>
                      <dd className="t-small mt-0.5 font-medium leading-relaxed text-ink">{row.hafnyx}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
