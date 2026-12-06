import { CASE_STUDIES, SAMPLE_CHIP_LABEL } from "../config/proof";
import { StatsBar } from "./StatsBar";
import { Reveal } from "./Reveal";
import { cn } from "../utils/cn";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((word) => /^[A-Za-z]/.test(word))
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

function SampleChip() {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full border border-dashed border-sky bg-card px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-2">
      {SAMPLE_CHIP_LABEL}
    </span>
  );
}

export function Proof() {
  return (
    <section id="results" className="relative w-full min-w-0 overflow-x-clip bg-transparent py-7 sm:py-10 md:py-12">
      {/* Results stats strip, repeated at the top of the Results / Sample Stories section */}
      <StatsBar />

      <div className="mx-auto w-full min-w-0 max-w-7xl px-4 sm:px-6 md:px-8">
        <Reveal className="mx-auto mb-8 w-full min-w-0 max-w-2xl text-center sm:mb-10">
          <h2 className="t-h2 mx-auto mt-2.5 min-w-0 font-semibold text-ink">
            What real conversations can look like.
          </h2>
          <p className="t-body mx-auto mt-3 min-w-0 text-muted">
            Sample stories showing how businesses use steady outreach to start more talks.
          </p>
        </Reveal>

        <div className="grid w-full min-w-0 grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-3">
          {CASE_STUDIES.map((cs, i) => (
            <Reveal
              key={`${cs.client}-${i}`}
              delay={((i % 3) + 1) as 1 | 2 | 3}
              className="flex h-full w-full min-w-0 flex-col rounded-2xl border border-line bg-card p-4 transition-all hover:border-sky hover:shadow-lg hover:shadow-[#DCE7F3]/50 sm:p-5"
            >
              <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
                <span className="shrink-0 rounded-full bg-sky/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink">
                  {cs.industry}
                </span>
                <SampleChip />
              </div>

              <h3 className="t-h3 mt-4 min-w-0 font-semibold text-ink">{cs.client}</h3>
              <p className="t-micro mt-0.5 text-muted-2">{cs.region}</p>

              <dl className="mt-5 grid w-full min-w-0 grid-cols-3 gap-2 rounded-xl border border-line bg-canvas p-3">
                {cs.metrics.map((m) => (
                  <div key={m.label} className="min-w-0 text-center">
                    <dd className="text-lg font-semibold leading-none tracking-tight text-ink tabular-nums sm:text-xl">
                      {m.value}
                    </dd>
                    <dt className="t-micro mt-1.5 leading-snug text-muted-2">{m.label}</dt>
                  </div>
                ))}
              </dl>

              <div className="mt-5 w-full min-w-0 flex-1 space-y-3">
                <p className="t-small leading-relaxed text-muted">
                  <span className="font-semibold text-ink">Before: </span>
                  {cs.challenge}
                </p>
                <p className="t-small leading-relaxed text-muted">
                  <span className="font-semibold text-ink">After: </span>
                  {cs.result}
                </p>
              </div>

              <figure className="mt-5 w-full min-w-0 border-t border-line-soft pt-4">
                <blockquote className="t-small italic leading-relaxed text-ink">
                  “{cs.quote}”
                </blockquote>
                <figcaption className="mt-3 flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky/80 text-[11px] font-bold leading-none text-ink"
                  >
                    {initials(cs.quoteBy.split(",")[0])}
                  </span>
                  <span className="min-w-0">
                    <span className="t-small block font-semibold leading-tight text-ink">
                      {cs.quoteBy.split(",")[0]}
                    </span>
                    <span className={cn("t-micro mt-0.5 block leading-tight text-muted-2")}>
                      {cs.quoteBy.split(",").slice(1).join(",").trim()}
                    </span>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
