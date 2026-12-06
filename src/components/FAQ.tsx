import { useState } from "react";
import { Reveal } from "./Reveal";
import { cn } from "../utils/cn";

const FAQS = [
  {
    q: "How fast will I see replies?",
    a: "Once we set up your offer and buyers, messages and follow-ups go out in steady batches so real people have time to read and reply.",
  },
  {
    q: "Does 350 buyers mean 350 paying customers?",
    a: "No. 350 buyers means 350 people or businesses we reach out to. About 95 reply, about 28 book a call, and your chat with them turns into paying customers.",
  },
  {
    q: "Is it just a robot sending messages?",
    a: "No. Smart AI helps find matches and draft messages fast, while real people help shape the setup and keep things clean and human.",
  },
  {
    q: "Do I need a website or a list of contacts?",
    a: 'No. You can share a website or click "I don\'t have a website" and tell us in simple words what you sell and who you want to reach.',
  },
  {
    q: "Can I check my setup before things go out?",
    a: "Yes. You can look over your offer details, target buyers, and message style before launching.",
  },
];

export function FAQ() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="relative w-full min-w-0 overflow-x-clip border-t border-line bg-canvas/65 py-7 sm:py-10 md:py-12">
      <div className="mx-auto w-full min-w-0 max-w-3xl px-4 sm:px-6 md:px-8">
        <Reveal className="mb-6 w-full min-w-0 text-center sm:mb-8">
          <h2 className="t-h2 mt-2.5 min-w-0 font-semibold text-ink">
            Questions, answered plainly.
          </h2>
          <p className="t-body mx-auto mt-3 min-w-0 max-w-xl text-muted">
            Short, clear answers before you get started.
          </p>
        </Reveal>

        <Reveal delay={1} className="w-full min-w-0">
          <div className="divide-y divide-line rounded-2xl border border-line bg-card">
            {FAQS.map((faq, i) => {
              const isOpen = open === i;
              return (
                <div key={faq.q} className="w-full min-w-0">
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="flex w-full min-w-0 items-start justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-canvas sm:items-center sm:gap-4 sm:px-6 sm:py-5"
                    aria-expanded={isOpen}
                  >
                    <span className="t-small min-w-0 font-medium leading-relaxed text-ink sm:text-base">
                      {faq.q}
                    </span>
                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-muted transition-all",
                        isOpen && "rotate-45 border-solid bg-solid text-white"
                      )}
                    >
                      <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M8 3v10m-5-5h10" strokeLinecap="round" />
                      </svg>
                    </span>
                  </button>
                  <div
                    className={cn(
                      "overflow-hidden px-4 transition-all sm:px-6",
                      isOpen ? "max-h-[420px] pb-5 sm:pb-6" : "max-h-0"
                    )}
                  >
                    <p className="t-small leading-relaxed text-muted">{faq.a}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
