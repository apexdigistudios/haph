
import { Reveal } from "./Reveal";

const STEPS = [
  {
    number: "01",
    title: "Understand What You Sell",
    body: "You give us your link or tell us in plain words what you sell, who buys it, and which places you care about.",
  },
  {
    number: "02",
    title: "Find Matching Buyers",
    body: "Smart AI searches and our team checks the fit so you reach real businesses and decision-makers who actually match your offer.",
  },
  {
    number: "03",
    title: "Friendly Messages & Follow-Ups",
    body: "We write short, normal messages that sound like a real person — plus polite follow-ups when busy people miss the first one.",
  },
  {
    number: "04",
    title: "Warm Replies & Call Booking",
    body: "When people write back interested, we help keep the chat moving and get the meeting on your calendar.",
  },
];

export function HowItWorks() {
  return (
    <>
      {/* Four-stage engine */}
      <section
        id="engine-steps"
        className="relative w-full min-w-0 overflow-x-clip bg-transparent py-7 sm:py-10 md:py-12"
      >
        <div className="mx-auto w-full min-w-0 max-w-7xl px-4 sm:px-6 md:px-8">
          <Reveal className="mb-7 w-full min-w-0 max-w-2xl sm:mb-9">
            <h2 className="t-h2 mt-2.5 min-w-0 font-semibold text-ink">
              Four simple steps. People + smart AI.
            </h2>
            <p className="t-body mt-3 min-w-0 text-muted">
              Not just cold software — real people and smart AI work together so you get real
              conversations without doing all the legwork.
            </p>
          </Reveal>

          <div className="grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4 lg:gap-4">
            {STEPS.map((step, i) => (
              <Reveal
                key={step.number}
                delay={(i + 1) as 1 | 2 | 3 | 4}
                className="group relative h-full w-full min-w-0 rounded-2xl border border-line bg-card p-4 transition-all hover:border-sky-strong hover:shadow-lg hover:shadow-[#BFD8F2]/50 sm:p-5"
              >
                {i < STEPS.length - 1 && (
                  <div className="absolute -right-3 top-14 hidden h-px w-5 bg-line lg:block" />
                )}
                <div className="flex w-full min-w-0 items-center justify-between gap-3">
                  <span className="shrink-0 font-mono text-sm font-semibold text-faint">
                    {step.number}
                  </span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-canvas text-muted transition-colors group-hover:border-solid group-hover:bg-solid group-hover:text-on-solid">
                    <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 8h10m-3-3 3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </div>
                <h3 className="t-h3 mt-5 min-w-0 font-semibold text-ink sm:mt-6">{step.title}</h3>
                <p className="t-small mt-2.5 min-w-0 text-muted">{step.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Mid-page crisp sky-blue banner with real photographic clouds */}
      <section className="relative w-full min-w-0 overflow-x-clip border-y border-line bg-sky-soft py-7 sm:py-10 md:py-12">

        <Reveal className="relative mx-auto w-full min-w-0 max-w-4xl px-4 text-center sm:px-6 md:px-8">
          <h2 className="t-h2 mx-auto mt-4 min-w-0 font-semibold text-ink sm:mt-5">
            No messy tools to learn. No robotic copy-paste blasts.
          </h2>
          <p className="t-body mx-auto mt-4 min-w-0 max-w-2xl font-medium text-ink-soft sm:mt-6">
            Real people + smart AI help find buyers, start friendly chats, and set up calls while
            you focus on your work.
          </p>
        </Reveal>
      </section>
    </>
  );
}
