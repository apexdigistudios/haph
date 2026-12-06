import { DotGrid } from "./Clouds";
import { Reveal } from "./Reveal";

const FEATURES = [
  {
    title: "Up to 98% Fit Matching",
    body: "We look closely at what you sell so we go after buyers who actually match.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="12" cy="12" r="1.2" fill="currentColor" />
      </>
    ),
  },
  {
    title: "Messages That Sound Human",
    body: "Written to sound like a real, helpful person — never a stiff script.",
    icon: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <path d="M3 7.5l9 6 9-6" />
      </>
    ),
  },
  {
    title: "Polite Follow-Ups",
    body: "Most people don't reply to message one. Friendly follow-ups help catch busy buyers.",
    icon: (
      <>
        <path d="M21 12a9 9 0 11-2.64-6.36" />
        <path d="M21 3v6h-6" />
      </>
    ),
  },
  {
    title: "Clear Handoff to You",
    body: "When someone wants to talk, you see the warm reply and set up the call.",
    icon: (
      <>
        <rect x="3" y="4" width="18" height="17" rx="2.5" />
        <path d="M8 2.5v3M16 2.5v3M3 9.5h18M9.5 14.5l2 2 3.5-3.5" />
      </>
    ),
  },
];

const STATS = [
  { value: "Up to 98%", label: "Fit score based on what you sell" },
  { value: "4 Steps", label: "From finding buyers to booking calls" },
  { value: "0 Lists", label: "No buying old, messy contact sheets" },
];

export function DoneForYou() {
  return (
    <section id="done-for-you" className="relative w-full min-w-0 overflow-x-clip bg-transparent py-7 sm:py-10 md:py-12">
      <div className="mx-auto w-full min-w-0 max-w-7xl px-4 sm:px-6 md:px-8">
        {/* High-contrast dark card */}
        <Reveal className="relative w-full min-w-0 overflow-hidden rounded-2xl border border-white/5 bg-obsidian p-4 sm:p-5 md:p-10">
          <div className="absolute inset-0 opacity-40">
            <DotGrid color="#2a3340" />
          </div>
          <div
            className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[min(900px,150vw)] -translate-x-1/2 rounded-full opacity-20"
            style={{ background: "radial-gradient(ellipse at center, #C5D3E2 0%, transparent 60%)" }}
          />

          <div className="relative w-full min-w-0">
            <div className="w-full min-w-0 max-w-2xl">
              <div className="inline-flex min-w-0 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium leading-relaxed text-[#C5D3E2] backdrop-blur-sm sm:px-3.5 sm:text-xs">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                Everything done for you
              </div>
              <h2 className="t-h2 mt-4 min-w-0 font-semibold text-white sm:mt-5">
                A helpful team + smart AI <span className="text-[#C5D3E2]">in your corner.</span>
              </h2>
              <p className="t-body mt-4 min-w-0 text-faint sm:mt-5">
                You don't have to figure out every step alone. We help set up, reach out, and follow
                up.
              </p>
            </div>

            <div className="mt-6 grid w-full min-w-0 grid-cols-1 gap-3 sm:mt-12 sm:gap-4 md:grid-cols-2">
              {FEATURES.map((feat, i) => (
                <Reveal
                  key={feat.title}
                  delay={((i % 2) + 1) as 1 | 2}
                  className="group h-full w-full min-w-0 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-all hover:border-white/20 hover:bg-white/[0.06] sm:p-6"
                >
                  <div className="flex w-full min-w-0 items-start gap-3.5 sm:gap-4">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#C5D3E2] transition-colors group-hover:bg-card group-hover:text-[#0D1117]">
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {feat.icon}
                      </svg>
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="t-h3 font-semibold text-white">{feat.title}</h3>
                      <p className="t-small mt-1.5 leading-relaxed text-faint">{feat.body}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </Reveal>

        {/* 3 clean stats */}
        <div className="mt-6 grid w-full min-w-0 grid-cols-1 gap-3 sm:mt-9 sm:grid-cols-3 sm:gap-4 md:gap-5">
          {STATS.map((stat, i) => (
            <Reveal
              key={stat.value}
              delay={(i + 1) as 1 | 2 | 3}
              className="h-full w-full min-w-0 rounded-2xl border border-line bg-card p-5 transition-colors hover:border-sky-strong sm:p-5"
            >
              <p className="text-[1.45rem] font-bold leading-none tracking-tight text-ink tabular-nums sm:text-2xl md:text-[1.75rem]">
                {stat.value}
              </p>
              <p className="t-small mt-2.5 leading-relaxed text-muted">{stat.label}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
