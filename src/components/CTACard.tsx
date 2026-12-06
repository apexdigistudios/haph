import { useRef, useState, type FormEvent } from "react";
import { cleanDomain, isValidDomain } from "../lib/businessAnswers";
import { CloudWisps } from "./Clouds";
import { Reveal } from "./Reveal";
import type { HeroSubmission } from "./Hero";
import { WhatsAppEmailBadge } from "./icons/WhatsAppIcon";
import { cn } from "../utils/cn";

interface CTACardProps {
  onSubmit: (submission: HeroSubmission) => void;
  loading?: boolean;
}

export function CTACard({ onSubmit, loading = false }: CTACardProps) {
  const [mode, setMode] = useState<"website" | "description">("website");
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const raw = value.trim();

    if (mode === "website") {
      if (!raw) {
        setError("Add your website address to get started.");
        inputRef.current?.focus();
        return;
      }
      if (!isValidDomain(raw)) {
        setError("Try a full address like yourcompany.com");
        inputRef.current?.focus();
        return;
      }
      onSubmit({ mode: "website", value: cleanDomain(raw) });
      return;
    }

    if (raw.length < 8) {
      setError("A few words about what you sell is plenty.");
      inputRef.current?.focus();
      return;
    }
    onSubmit({ mode: "description", value: raw });
  }

  return (
    <section
      id="bottom-cta"
      className="relative w-full min-w-0 overflow-x-clip bg-transparent px-4 pb-16 sm:px-6 sm:pb-20 md:px-8 md:pb-24"
    >
      <Reveal className="relative mx-auto w-full min-w-0 max-w-5xl overflow-hidden rounded-2xl border border-sky-strong p-5 shadow-xl shadow-[#7AAEE0]/25 sm:p-6 md:p-8">
        <CloudWisps className="bottom-0 left-0 h-24 sm:h-28" opacity={0.6} tone="white" />

        <div className="relative w-full min-w-0 text-center">
          <div className="inline-flex min-w-0 items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold leading-relaxed text-ink shadow-sm sm:px-3.5">
            Real people + smart AI
          </div>
          <h2 className="t-h2 mx-auto mt-4 min-w-0 font-semibold text-ink sm:mt-5">
            Your Competitors Are Already After Your Customers. Move First.
          </h2>
          <p className="t-body mx-auto mt-3 min-w-0 max-w-xl font-medium text-ink-soft sm:mt-4">
            Drop your website or tell us what you sell in 30 seconds — and let our team + smart AI
            start filling your calendar this week.
          </p>

          <div className="mt-3.5 flex justify-center">
            <WhatsAppEmailBadge
              label="New booked calls & sample results sent straight to your WhatsApp & Email"
              className="text-left"
            />
          </div>

          <form onSubmit={handleSubmit} className="mx-auto mt-5 w-full min-w-0 max-w-xl sm:mt-8">
            <div
              className={cn(
                "flex w-full min-w-0 flex-col items-stretch gap-2 rounded-2xl border bg-card p-2 shadow-lg shadow-[#7AAEE0]/25 transition-all sm:flex-row sm:items-center sm:gap-0 sm:rounded-full sm:p-1.5",
                error ? "border-red-300" : "border-sky-strong focus-within:border-solid"
              )}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2 px-2 sm:gap-2.5 sm:pl-4">
                {mode === "website" ? (
                  <svg
                    className="h-4 w-4 shrink-0 text-muted-2"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <circle cx="8" cy="8" r="6.5" />
                    <path d="M1.5 8h13M8 1.5c2 2 3 4 3 6.5s-1 4.5-3 6.5M8 1.5c-2 2-3 4-3 6.5s1 4.5 3 6.5" />
                  </svg>
                ) : (
                  <svg
                    className="h-4 w-4 shrink-0 text-muted-2"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="M2.5 4.5h11M2.5 8h8M2.5 11.5h5" strokeLinecap="round" />
                  </svg>
                )}
                <input
                  ref={inputRef}
                  type="text"
                  inputMode={mode === "website" ? "url" : "text"}
                  value={value}
                  onChange={(e) => {
                    setValue(e.target.value);
                    setError(null);
                  }}
                  placeholder={
                    mode === "website"
                      ? "Drop your website (like yourcompany.com)..."
                      : "Tell us in a few words what you sell..."
                  }
                  aria-label={mode === "website" ? "Drop your website" : "Tell us what you sell"}
                  className="h-10 w-full min-w-0 bg-transparent text-[14px] leading-relaxed text-ink placeholder:text-faint focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="shrink-0 rounded-xl bg-solid px-4 py-2.5 text-[13px] font-semibold leading-none text-white transition-all hover:bg-black hover:shadow-lg hover:shadow-black/10 sm:rounded-full sm:px-6 disabled:opacity-75"
              >
                <span className="inline-flex items-center justify-center gap-1.5">
                  {loading ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Finding buyers...
                    </>
                  ) : (
                    <>
                      Get My Customers Now
                      <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 8h10m-3-3 3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </>
                  )}
                </span>
              </button>
            </div>

            {error && (
              <p className="mt-2.5 text-center text-xs font-medium text-red-700" role="alert">
                {error}
              </p>
            )}

            <div className="mt-3 flex justify-center px-1">
              <button
                type="button"
                onClick={() => {
                  setMode((prev) => (prev === "website" ? "description" : "website"));
                  setValue("");
                  setError(null);
                  window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 60);
                }}
                className="inline-flex max-w-full items-center gap-1.5 text-center text-[11px] font-semibold leading-relaxed text-ink-soft underline decoration-muted underline-offset-4 transition-colors hover:text-ink hover:decoration-ink sm:text-xs"
              >
                {mode === "website"
                  ? "I don't have a website — let me tell you what I do instead"
                  : "I have a website — let me drop my link instead"}
              </button>
            </div>
          </form>

          <p className="t-micro mt-5 px-2 font-medium leading-relaxed text-ink-soft">
            Real people + smart AI · Flat packages · Serving Ghana, the US &amp; the UK
          </p>
        </div>
      </Reveal>
    </section>
  );
}
