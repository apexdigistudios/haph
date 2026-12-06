import type { ReactNode } from "react";
import { DotPattern } from "./ui/dot-pattern";
import { Reveal } from "./Reveal";

export interface LegalSection {
  title: string;
  body: string[];
  bullets?: string[];
}

interface LegalPageProps {
  eyebrow: string;
  title: string;
  intro: string;
  sections: LegalSection[];
  note: string;
  onBack: () => void;
  onNavigate: (path: string) => void;
}

/**
 * Clean, readable legal page shell (Terms / Privacy).
 * Solid white cards on the dotted light canvas, generous line-height for scanning.
 */
export function LegalPage({ eyebrow, title, intro, sections, note, onBack, onNavigate }: LegalPageProps) {
  return (
    <section className="relative w-full min-w-0 bg-white px-4 pb-10 pt-24 sm:px-6 sm:pb-14 sm:pt-28 md:px-8">
      <DotPattern
        width={22}
        height={22}
        cx={1.2}
        cy={1.2}
        cr={1.25}
        className="fill-[var(--dot)] opacity-60 [mask-image:radial-gradient(110%_80%_at_50%_15%,#000_40%,rgba(0,0,0,0.1)_100%)]"
      />

      <div className="relative mx-auto w-full min-w-0 max-w-3xl">
        <button
          type="button"
          onClick={onBack}
          className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-medium text-muted transition-colors hover:text-ink"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M13 8H3m3-3-3 3 3 3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back to home
        </button>

        <Reveal className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <p className="t-micro font-semibold uppercase tracking-[0.16em] text-muted-2">{eyebrow}</p>
          <h1 className="t-h2 mt-2 font-semibold text-ink">{title}</h1>
          <p className="t-body mt-2.5 leading-relaxed text-muted">{intro}</p>

          <div className="mt-6 space-y-5">
            {sections.map((section, index) => (
              <section key={section.title} className="w-full min-w-0 border-t border-line pt-5 first:border-0 first:pt-0">
                <h2 className="text-[15px] font-semibold tracking-tight text-ink">
                  {index + 1}. {section.title}
                </h2>
                {section.body.map((paragraph) => (
                  <p key={paragraph} className="t-small mt-2 leading-relaxed text-muted">
                    {paragraph}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="mt-2.5 space-y-2">
                    {section.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2 text-[13px] leading-snug text-muted">
                        <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-solid text-white">
                          <svg className="h-2.5 w-2.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.6">
                            <path d="M3.5 8.5l3 3 6-6.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                        {bullet}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <p className="t-micro mt-6 border-t border-line pt-4 leading-relaxed text-muted-2">{note}</p>
        </Reveal>

        <div className="mt-5 flex flex-wrap items-center gap-3 text-[13px]">
          <button
            type="button"
            onClick={() => onNavigate("/terms")}
            className="font-medium text-muted underline underline-offset-4 transition-colors hover:text-ink"
          >
            Terms of Service
          </button>
          <span aria-hidden="true" className="text-faint">·</span>
          <button
            type="button"
            onClick={() => onNavigate("/privacy")}
            className="font-medium text-muted underline underline-offset-4 transition-colors hover:text-ink"
          >
            Privacy Policy
          </button>
        </div>
      </div>
    </section>
  );
}

export function legalParagraphs(lines: string[]): ReactNode {
  return lines.join(" ");
}
