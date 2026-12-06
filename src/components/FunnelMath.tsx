import { Reveal } from "./Reveal";

const FUNNEL_STEPS = [
  {
    step: "Step 1",
    value: "350+",
    label: "Targeted Buyers Reached",
    body: "Real business owners & decision-makers matched up to 98% to your offer.",
    highlight: false,
  },
  {
    step: "Step 2",
    value: "~95",
    label: "Warm Replies (~27%)",
    body: 'Real people raising their hand saying "Send me details" or "Let\'s talk."',
    highlight: false,
  },
  {
    step: "Step 3",
    value: "~28",
    label: "Booked Sales Calls",
    body: "Serious buyers locked onto your calendar in 7 days.",
    highlight: false,
  },
  {
    step: "Step 4",
    value: "~9–12",
    label: "New Paying Customers",
    body: "Even if you only close 1 out of 3 calls, one single sale easily pays for your whole campaign 5x over.",
    highlight: true,
  },
];

function Arrow() {
  return (
    <div className="flex w-full items-center justify-center lg:h-full lg:w-auto lg:justify-center" aria-hidden="true">
      <svg
        className="h-5 w-5 rotate-90 text-faint lg:rotate-0"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M3 8h10m-3-3 3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function FunnelMath() {
  return (
    <section
      id="how-it-works-out"
      className="relative w-full min-w-0 overflow-x-clip bg-transparent py-7 sm:py-10 md:py-12"
    >
      <div className="mx-auto w-full min-w-0 max-w-7xl px-4 sm:px-6 md:px-8">
        <Reveal className="mx-auto mb-6 w-full min-w-0 max-w-3xl text-center sm:mb-8">
          <h2 className="t-h2 mx-auto mt-2.5 min-w-0 font-semibold text-ink">
            Do The Math: What Happens When Your Engine Runs For Just 7 Days
          </h2>
          <p className="t-body mx-auto mt-3 min-w-0 max-w-2xl text-muted">
            Stop guessing where your next sale is coming from. Look at what a single 7-day sprint
            puts in front of you:
          </p>
        </Reveal>

        <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col items-stretch gap-3 lg:flex-row lg:items-center lg:gap-2">
          {FUNNEL_STEPS.map((item, i) => (
            <div key={item.step} className="flex min-w-0 flex-1 flex-col items-stretch gap-3 lg:flex-row lg:items-center lg:gap-2">
              <Reveal
                delay={(i + 1) as 1 | 2 | 3 | 4}
                className={
                  item.highlight
                    ? "h-full w-full min-w-0 rounded-2xl border border-sky-strong bg-gradient-to-b from-sky-soft to-sky/65 p-5 shadow-lg shadow-[#8FBCE6]/35 sm:p-6"
                    : "h-full w-full min-w-0 rounded-2xl border border-line bg-card p-5 transition-colors hover:border-sky-strong sm:p-6"
                }
              >
                <p className="t-micro font-semibold uppercase tracking-[0.14em] text-muted-2">
                  {item.step}
                </p>
                <p className="mt-2 text-[2rem] font-bold leading-none tracking-tight text-ink tabular-nums sm:text-4xl">
                  {item.value}
                </p>
                <p className="t-small mt-2.5 font-semibold leading-snug text-ink">{item.label}</p>
                <p className="t-micro mt-2 leading-relaxed text-muted-2">{item.body}</p>
              </Reveal>
              {i < FUNNEL_STEPS.length - 1 && <Arrow />}
            </div>
          ))}
        </div>

        <Reveal delay={3} className="mx-auto mt-6 w-full min-w-0 max-w-3xl sm:mt-10">
          <p className="t-small rounded-2xl border border-line bg-canvas px-5 py-4 text-center leading-relaxed text-muted-2">
            Numbers reflect typical 7-day Growth/Scale sprint benchmarks; exact replies, calls, and
            closed customers depend on your offer, pricing, and how fast you follow up.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
