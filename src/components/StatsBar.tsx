import { Reveal } from "./Reveal";

/** The three headline outcomes shown in the results strip under the hero. */
const STATS = [
  { value: "45+ / mo", label: "Qualified Meetings Booked" },
  { value: "$12.4M+", label: "Pipeline Revenue Generated" },
  { value: "18.4%", label: "Positive Reply Rate" },
];

/**
 * Results strip, sitting directly beneath the hero.
 * Solid white surface on the dotted canvas, crisp vertical dividers on desktop
 * and a clean stacked list on small phones (no squeezing).
 */
export function StatsBar() {
  return (
    <section
      aria-label="Results at a glance"
      className="relative w-full min-w-0 bg-transparent px-4 pb-2 pt-7 sm:px-6 sm:pt-10 md:px-8"
    >
      <Reveal className="mx-auto w-full min-w-0 max-w-7xl">
        {/* Clear Results eyebrow */}
        <div className="mb-2.5 flex w-full min-w-0 items-center gap-2.5 sm:mb-3">
          <span className="t-micro shrink-0 font-semibold uppercase tracking-[0.18em] text-ink">
            Results
          </span>
          <span className="h-px min-w-0 flex-1 bg-slate-200" />
          <span className="t-micro shrink-0 font-medium text-muted-2">
            across Ghana, the US &amp; the UK
          </span>
        </div>

        <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex w-full min-w-0 flex-col divide-y divide-slate-200 sm:flex-row sm:items-stretch sm:divide-x sm:divide-y-0">
            {/* Left label */}
            <p className="flex min-w-0 flex-col justify-center px-4 py-4 text-[13px] font-medium leading-snug text-muted sm:w-[42%] sm:max-w-[300px] sm:shrink-0 sm:px-5 sm:py-5">
              <span className="text-ink">Pipeline-as-a-Service across</span>
              <span className="mt-0.5 text-[13px] font-semibold text-ink">
                Ghana, the US &amp; the UK
              </span>
            </p>

            {/* 3 stat blocks */}
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className="flex min-w-0 flex-1 flex-row items-baseline justify-between gap-3 px-4 py-4 sm:flex-col sm:items-start sm:justify-center sm:gap-1.5 sm:px-5 sm:py-5"
              >
                <span className="shrink-0 text-[22px] font-extrabold leading-none tracking-tight text-ink tabular-nums sm:text-[26px]">
                  {stat.value}
                </span>
                <span className="min-w-0 text-right text-[12px] font-semibold leading-snug text-muted sm:text-left sm:text-[13px]">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
