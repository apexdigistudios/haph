import { useRef, useState, type FormEvent } from "react";
import { BRAND_CONFIG } from "../config/brand";
import {
  ANSWER_EXAMPLES,
  REGION_LABEL,
  cleanDomain,
  isValidDomain,
} from "../lib/businessAnswers";
import Threads from "./Threads";
import { WhatsAppEmailBadge, WhatsAppIcon, MailIcon } from "./icons/WhatsAppIcon";
import type { SelectedVolume } from "./FreeSample";
import { cn } from "../utils/cn";
import { Reveal } from "./Reveal";

export interface HeroSubmission {
  mode: "website" | "description";
  value: string;
  businessDescription?: string;
  targetAudience?: string;
  location?: string;
  niche?: string;
}

export const DEFAULT_TARGET_LOCATION = "Ghana, United States, United Kingdom";

interface HeroProps {
  onSubmit: (submission: HeroSubmission) => void;
  loading?: boolean;
  selectedVolume?: SelectedVolume | null;
  onClearVolume?: () => void;
  requestError?: string | null;
}

/** Compact hero stats — short, punchy, easy to scan. */
const RESULTS_STRIP = [
  { value: "350+ Buyers", label: "Reached in 7 days" },
  { value: "~95 Replies", label: "Warm responses (~27%)" },
  { value: "~28 Calls", label: "Booked meetings (~8–12 clients est.)" },
];

/** Compact single-line pill — never a multi-field form on the landing page. */
export function Hero({ onSubmit, loading = false, selectedVolume, onClearVolume, requestError }: HeroProps) {
  const [mode, setMode] = useState<"website" | "description">("website");
  const [website, setWebsite] = useState("");
  const [description, setDescription] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [location, setLocation] = useState(DEFAULT_TARGET_LOCATION);
  const [error, setError] = useState<string | null>(null);
  const [activeExample, setActiveExample] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const value = mode === "website" ? website : description;

  function setValue(next: string) {
    if (mode === "website") setWebsite(next);
    else setDescription(next);
    setError(null);
  }

  function toggleMode() {
    setMode((prev) => (prev === "website" ? "description" : "website"));
    setError(null);
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 60);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const raw = value.trim();

    if (mode === "website") {
      if (!raw) {
        setError("Drop your website address to get started.");
        inputRef.current?.focus();
        return;
      }
      if (!isValidDomain(raw)) {
        setError("Try a full address like yourcompany.com");
        inputRef.current?.focus();
        return;
      }
      onSubmit({
        mode: "website",
        value: cleanDomain(raw),
        targetAudience: targetAudience.trim() || undefined,
        location: location.trim() || undefined,
        niche: activeExample || undefined,
      });
      return;
    }

    if (raw.length < 8) {
      setError("A few words about what you sell is plenty.");
      inputRef.current?.focus();
      return;
    }
    if (targetAudience.trim().length < 4) {
      setError("Tell us who you want to reach, such as school owners or clinic managers.");
      return;
    }
    onSubmit({
      mode: "description",
      value: raw,
      businessDescription: raw,
      targetAudience: targetAudience.trim(),
      location: location.trim() || undefined,
      niche: activeExample || undefined,
    });
  }

  function applyExample(id: string) {
    const example = ANSWER_EXAMPLES.find((x) => x.id === id);
    if (!example) return;
    setActiveExample(id);
    setError(null);
    if (mode === "website") {
      setWebsite(example.answers.websiteUrl);
    } else {
      setDescription(example.answers.whatYouSell);
    }
    setTargetAudience(example.answers.idealBuyer);
    setLocation(example.answers.regions.map((region) => REGION_LABEL[region]).join(", "));
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 40);
  }

  return (
    <section id="hero" className="relative w-full min-w-0 overflow-x-hidden">
      {/* ---------- Hero background: <Threads /> over a clean light wash ---------- */}
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 85% 70% at 50% 18%, rgba(2,132,199,0.10) 0%, rgba(248,250,252,0) 62%), linear-gradient(180deg, #ffffff 0%, #f4f8fc 58%, #f8fafc 100%)",
          }}
        />

        {/* Full-bleed WebGL2 Threads layer behind the hero content.
            pointer-events-none keeps every hero control clickable while the
            component still tracks the cursor globally for its wave motion. */}
        <div className="pointer-events-none absolute inset-0 opacity-95">
          <Threads
            color="#0284C7"
            accentColor="#38BDF8"
            lineCount={90}
            thickness={0.6}
            softness={1.3}
            amplitude={1.7}
            distance={0.4}
            waves={1.05}
            speed={0.6}
            split={0.04}
            fray={0.5}
            angle={25}
            taper={0.85}
            brightness={1.4}
            enableMouseInteraction={true}
            opacity={0.9}
            fade={0.38}
          />
        </div>
      </div>

      {/* Generous top breathing room so the sweeping thread curves show above the copy */}
      <div className="relative mx-auto w-full min-w-0 max-w-7xl px-4 pb-12 pt-28 sm:px-6 sm:pb-14 sm:pt-36 md:px-8 md:pb-16 lg:pt-44">
        <div className="grid w-full min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:items-center lg:gap-10">
          {/* ---------- LEFT: badge, headline, subheadline ---------- */}
          <Reveal className="w-full min-w-0 lg:col-span-6">
            <div className="flex justify-center lg:justify-start">
              <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold uppercase leading-snug tracking-[0.06em] text-ink shadow-sm sm:text-xs">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#38BDF8] opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0284C7]" />
                </span>
                <span className="min-w-0 text-center lg:text-left">
                  REAL PEOPLE + SMART AI · GHANA · US · UK
                </span>
              </div>
            </div>

            <h1 className="t-display mt-4 min-w-0 text-center font-semibold leading-[1.12] text-ink sm:mt-5 lg:text-left">
              Qualified B2B meetings booked on your calendar — automatically.
            </h1>

            <p className="t-body mx-auto mt-3 min-w-0 max-w-xl text-center font-medium text-ink-soft sm:mt-4 lg:mx-0 lg:text-left">
              Skip hiring sales reps and buying messy tools. Real people + smart AI find
              ready-to-buy customers and prepare tailored outreach. Results and booked-call
              updates are planned for WhatsApp and email once delivery is enabled.
            </p>

            {/* WhatsApp + email delivery badge */}
            <div className="mt-3.5 flex justify-center lg:justify-start">
              <WhatsAppEmailBadge
                label="WhatsApp and email delivery are coming in a later phase"
                className="text-left"
              />
            </div>
          </Reveal>

          {/* ---------- RIGHT: search bar, CTA, toggle, pills, micro-proof, results ---------- */}
          <Reveal delay={1} className="w-full min-w-0 lg:col-span-6">
            <form onSubmit={handleSubmit} id="cta" className="w-full min-w-0">
              {/* Selected sample volume when chosen from the slider */}
              {selectedVolume && (
                <div className="mb-3 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                  <span className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full border border-solid bg-solid px-3.5 py-1.5 text-[13px] font-semibold text-white shadow-sm">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#38BDF8]" />
                    <span className="min-w-0 tabular-nums">
                      Selected sample: ~{selectedVolume.buyers} buyers · ~{selectedVolume.replies} replies · ~
                      {selectedVolume.meetings} meetings
                    </span>
                    {onClearVolume && (
                      <button
                        type="button"
                        onClick={onClearVolume}
                        aria-label="Clear selected sample"
                        className="ml-0.5 rounded-full px-1 text-[#CBD5E1] hover:text-white"
                      >
                        ✕
                      </button>
                    )}
                  </span>
                </div>
              )}

              <div
                className={cn(
                  "flex w-full min-w-0 flex-col items-stretch gap-2 rounded-2xl border bg-white p-1.5 shadow-md shadow-[#0284C7]/20 transition-all sm:flex-row sm:items-center sm:gap-0 sm:rounded-full sm:p-1",
                  error ? "border-red-300" : "border-sky-strong focus-within:border-solid"
                )}
              >
                <div className="flex min-w-0 flex-1 items-center gap-2 px-2 sm:gap-2.5 sm:pl-5">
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
                    autoComplete={mode === "website" ? "url" : "off"}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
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
                        Filling your calendar...
                      </>
                    ) : (
                      <>
                        {BRAND_CONFIG.heroCta}
                        <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M3 8h10m-3-3 3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </>
                    )}
                  </span>
                </button>
              </div>

              {error && (
                <p
                  className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-[13px] font-medium text-red-700 lg:justify-start"
                  role="alert"
                >
                  <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <circle cx="8" cy="8" r="6.5" />
                    <path d="M8 4.5v4M8 11.5v.5" strokeLinecap="round" />
                  </svg>
                  {error}
                </p>
              )}
              {requestError && (
                <p className="mt-2.5 text-center text-[13px] font-medium text-red-700 lg:text-left" role="alert">
                  {requestError}
                </p>
              )}

              <div className="mt-3 grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="min-w-0">
                  <span className="mb-1 block text-[11px] font-semibold text-ink-soft">
                    Who do you want to reach?{mode === "website" ? " (optional)" : ""}
                  </span>
                  <input
                    type="text"
                    value={targetAudience}
                    onChange={(e) => {
                      setTargetAudience(e.target.value);
                      setError(null);
                    }}
                    placeholder="e.g. school owners and head teachers"
                    aria-label="Who do you want to reach?"
                    className="h-10 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-ink placeholder:text-faint focus:border-sky-strong focus:outline-none"
                  />
                </label>
                <label className="min-w-0">
                  <span className="mb-1 block text-[11px] font-semibold text-ink-soft">
                    Target location (optional)
                  </span>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Ghana, United States, United Kingdom"
                    aria-label="Target location"
                    className="h-10 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-ink placeholder:text-faint focus:border-sky-strong focus:outline-none"
                  />
                </label>
              </div>

              {/* Toggle directly underneath */}
              <div className="mt-3 flex justify-center px-1 sm:mt-3.5 lg:justify-start">
                <button
                  type="button"
                  onClick={toggleMode}
                  className="inline-flex max-w-full items-center gap-1.5 text-center text-[12px] font-semibold leading-relaxed text-ink-soft underline decoration-muted underline-offset-4 transition-colors hover:text-ink hover:decoration-ink sm:text-[13px] lg:text-left"
                >
                  {mode === "website"
                    ? "I don't have a website — let me tell you what I sell instead"
                    : "I have a website — let me drop my link instead"}
                </button>
              </div>

              {/* Quick-start niche pills */}
              <div className="mt-5 flex w-full min-w-0 flex-wrap justify-center gap-1.5 sm:mt-5 lg:justify-start">
                <span className="mr-1 w-full text-center text-[12px] font-semibold text-ink-soft sm:w-auto sm:self-center sm:text-[13px] lg:text-left">
                  Try an example:
                </span>
                {ANSWER_EXAMPLES.map((example) => (
                  <button
                    key={example.id}
                    type="button"
                    onClick={() => applyExample(example.id)}
                    className={cn(
                      "min-w-0 rounded-full border px-3 py-1.5 text-[13px] font-medium leading-relaxed transition-all sm:px-3.5",
                      activeExample === example.id
                        ? "border-solid bg-solid text-white shadow-sm"
                        : "border-slate-200 bg-white text-ink-soft hover:border-solid hover:text-ink"
                    )}
                  >
                    {example.label}
                  </button>
                ))}
              </div>

              {/* Micro-proof line */}
              <p className="mt-4 px-2 text-center text-[13px] font-semibold leading-relaxed text-ink-soft lg:text-left">
                Launch in 24 hours · Real people + smart AI · Zero cold lists to buy · Zero tech
                headaches
              </p>
            </form>

            {/* WhatsApp + email delivery line */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-medium text-ink">
                <WhatsAppIcon className="h-3.5 w-3.5" />
                WhatsApp
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-medium text-ink">
                <MailIcon className="h-3.5 w-3.5" />
                Email
              </span>
              <span className="text-[12px] font-medium text-muted">Delivery automation coming later</span>
            </div>

            {/* Hero 3-day & 7-day results strip */}
            <div className="mt-5 w-full min-w-0 sm:mt-8">
              <div className="grid w-full min-w-0 grid-cols-1 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-md sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-3 sm:py-4">
                {RESULTS_STRIP.map((stat) => (
                  <div key={stat.value} className="min-w-0 px-4 py-3.5 text-center sm:px-3 sm:py-0">
                    <span className="block text-[15px] font-extrabold leading-tight tracking-tight text-ink tabular-nums sm:text-lg">
                      {stat.value}
                    </span>
                    <span className="mt-1.5 block text-[13px] font-medium leading-snug text-muted">
                      {stat.label}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-2.5 px-2 text-center text-[12px] font-medium text-muted-2">
                Typical 7-day sprint benchmarks — not a promise of sales.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
