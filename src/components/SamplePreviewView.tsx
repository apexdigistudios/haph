import { useMemo, useState } from "react";
import { NICHE_PREVIEWS, BRAND_CONFIG, type NicheId } from "../config/brand";
import { FREE_SAMPLE, computeVolumeMetrics } from "../config/volume";
import { DotPattern } from "./ui/dot-pattern";
import { Reveal } from "./Reveal";
import { WhatsAppIcon, MailIcon, WhatsAppEmailBadge } from "./icons/WhatsAppIcon";
import { TregPreviewSection } from "./TregPreviewSection";
import type { SavedSampleResult } from "../lib/sampleResults";

const FALLBACK_NICHE: NicheId = "wholesale";

/** Pick the example business whose id or name matches the share link. */
function findNiche(slug: string): { id: NicheId; custom: boolean } {
  const clean = slug.trim().toLowerCase();
  if (!clean) return { id: FALLBACK_NICHE, custom: false };

  const exact = (Object.keys(NICHE_PREVIEWS) as NicheId[]).find((id) => id === clean);
  if (exact) return { id: exact, custom: false };

  const byName = (Object.values(NICHE_PREVIEWS) as (typeof NICHE_PREVIEWS)[NicheId][]).find(
    (example) =>
      example.businessName.toLowerCase() === clean ||
      example.sampleUrl.toLowerCase().includes(clean) ||
      example.label.toLowerCase() === clean
  );
  if (byName) return { id: byName.id, custom: false };

  return { id: FALLBACK_NICHE, custom: true };
}

interface SamplePreviewViewProps {
  slug: string;
  onBack: () => void;
  result?: SavedSampleResult | null;
}

/**
 * Read-only sample summary opened from a WhatsApp share link.
 * No login, no dashboard, no export — just the sample a business was sent.
 */
export function SamplePreviewView({ slug, onBack, result }: SamplePreviewViewProps) {
  const { id, custom } = useMemo(() => findNiche(slug), [slug]);
  const example = NICHE_PREVIEWS[id];
  const [buyers, setBuyers] = useState(70);
  const [copied, setCopied] = useState(false);
  const metrics = computeVolumeMetrics(buyers);

  if (result) {
    const company = result.data.company_enrichment;
    return (
      <section className="relative w-full min-w-0 bg-white px-4 pb-10 pt-24 sm:px-6 sm:pb-14 sm:pt-28 md:px-8">
        <div className="mx-auto w-full min-w-0 max-w-6xl">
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
          <p className="t-micro font-semibold uppercase tracking-[0.16em] text-muted-2">
            {FREE_SAMPLE.eyebrow} · full sample results
          </p>
          <h1 className="t-h2 mt-2 font-semibold text-ink">
            Sample results for {company.name}
          </h1>
          <p className="t-body mt-2.5 max-w-2xl leading-relaxed text-muted">
            Full updates and booked calls are also sent to WhatsApp and email, without requiring a full client dashboard.
          </p>
        </div>
        <TregPreviewSection
          data={result.data}
          loading={false}
          onReset={onBack}
          selectedVolume={result.selectedVolume}
        />
      </section>
    );
  }

  const businessName = example.businessName;
  const businessSummary = custom
    ? "Your business details, as shared in your sample request."
    : example.offerSummary;

  async function copyLink() {
    try {
      const link = window.location.href;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      setCopied(false);
    }
  }

  return (
    <section
      id="sample-preview"
      aria-label="Sample preview"
      className="relative w-full min-w-0 bg-white px-4 pb-10 pt-24 sm:px-6 sm:pb-14 sm:pt-28 md:px-8"
    >
      <DotPattern
        width={22}
        height={22}
        cx={1.2}
        cy={1.2}
        cr={1.25}
        className="fill-[var(--dot)] opacity-70 [mask-image:radial-gradient(120%_90%_at_50%_20%,#000_40%,rgba(0,0,0,0.12)_100%)]"
      />

      <div className="relative mx-auto w-full min-w-0 max-w-4xl">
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

        <Reveal className="mb-5 w-full min-w-0">
          <p className="t-micro font-semibold uppercase tracking-[0.16em] text-muted-2">
            {FREE_SAMPLE.eyebrow} · read-only sample view
          </p>
          <h1 className="t-h2 mt-2 font-semibold text-ink">
            Sample preview for {businessName}
          </h1>
          <p className="t-body mt-2.5 max-w-2xl leading-relaxed text-muted">{businessSummary}</p>
          <div className="mt-3">
            <WhatsAppEmailBadge
              label="New booked calls & sample results sent straight to your WhatsApp & Email"
              className="text-left"
            />
          </div>

          <div className="mt-3 inline-flex flex-wrap items-center gap-2 text-[12px] font-medium text-muted-2">
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5">
              {NICHE_PREVIEWS[id].label}
            </span>
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5">
              Sample id: {slug || "general"}
            </span>
          </div>
        </Reveal>

        {/* Sample buyer matches */}
        <Reveal delay={1} className="w-full min-w-0">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="text-[15px] font-semibold tracking-tight text-ink">
              Sample buyer matches
            </h2>
            <p className="t-small mt-1 text-muted">
              Real people + smart AI pick the businesses and decision-makers most likely to buy from you.
            </p>

            <div className="mt-4 grid w-full min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-3">
              {example.matches.map((match) => (
                <div key={match.category} className="min-w-0 rounded-xl border border-slate-200 bg-white p-3">
                  <span className="text-[22px] font-extrabold leading-none text-ink tabular-nums">
                    {match.score}%
                  </span>
                  <p className="mt-1 text-[13px] font-semibold leading-snug text-ink">
                    {match.category}
                  </p>
                  <p className="t-micro mt-1 text-muted-2">{match.region}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        {/* Sample message angle */}
        <Reveal delay={2} className="mt-4 w-full min-w-0">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="text-[15px] font-semibold tracking-tight text-ink">Sample message angle</h2>
            <p className="t-small mt-1 text-muted">
              Short, friendly and personal — never a stiff template.
            </p>

            <div className="mt-3 rounded-xl border border-slate-200 bg-canvas p-3.5">
              <p className="text-[13px] font-semibold text-ink">Subject: {example.sampleEmail.subject}</p>
              <p className="t-small mt-2 leading-relaxed text-muted">{example.sampleEmail.body}</p>
              <div className="mt-3 flex items-center gap-2 border-t border-line pt-2.5 text-[12px] font-medium text-muted">
                <span>To {example.sampleEmail.toName}</span>
                <span aria-hidden="true">·</span>
                <span>{example.sampleEmail.toRole}</span>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 text-[12px] font-medium text-muted">
              <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-solid text-white">
                <svg className="h-2.5 w-2.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M3.5 8.5l3 3 6-6.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              {example.sampleReply.calendarNote}
            </div>
          </div>
        </Reveal>

        {/* Estimated replies & meetings */}
        <Reveal delay={3} className="mt-4 w-full min-w-0">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold tracking-tight text-ink">Estimated replies &amp; meetings</h2>
              <label className="inline-flex items-center gap-2 text-[12px] font-medium text-muted">
                Sample size
                <select
                  value={buyers}
                  onChange={(e) => setBuyers(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[12px] text-ink outline-none focus:border-solid"
                >
                  {[35, 70, 150, 300].map((v) => (
                    <option key={v} value={v}>
                      {v} buyers
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-3 grid w-full min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-3">
              {[
                { label: "Buyers Reached", value: metrics.buyers, note: "matching your offer" },
                { label: "Estimated Replies", value: metrics.replies, note: "warm responses (~27%)" },
                { label: "Estimated Meetings", value: metrics.meetings, note: "booked calls (~30% of replies)" },
              ].map((tile) => (
                <div key={tile.label} className="min-w-0 rounded-xl border border-slate-200 bg-white p-3.5">
                  <p className="text-[12px] font-medium text-muted">{tile.label}</p>
                  <p className="mt-1 text-xl font-extrabold leading-none tracking-tight text-ink tabular-nums sm:text-2xl">
                    ~{tile.value}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-muted-2">{tile.note}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        {/* WhatsApp-first delivery note + share */}
        <Reveal delay={4} className="mt-4 w-full min-w-0">
          <div className="rounded-2xl border border-solid bg-gradient-to-b from-sky-soft via-white to-white p-4 shadow-sm sm:p-5">
            <h2 className="text-[15px] font-semibold tracking-tight text-ink">How you get the full results</h2>
            <p className="t-small mt-1.5 leading-relaxed text-muted">
              Full sample breakdowns and new booked calls arrive directly on <strong className="font-semibold text-ink">WhatsApp and
              email</strong>, with a one-tap link back here so you can view this summary anytime — no full
              dashboard, no login and no data export needed.
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[12px] font-semibold text-ink">
                <WhatsAppIcon className="h-3.5 w-3.5" />
                WhatsApp
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[12px] font-semibold text-ink">
                <MailIcon className="h-3.5 w-3.5" />
                Email
              </span>
              <span className="text-[12px] font-medium text-muted">one-tap link back to this summary</span>
            </div>
            <ul className="mt-3 space-y-2 text-[13px] leading-snug text-ink">
              {[
                "Your sample summary and buyer matches go to your WhatsApp and email.",
                "The same message includes a one-tap link back to this read-only summary.",
                "New warm replies and booked calls are sent the same way as they happen.",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-solid text-white">
                    <svg className="h-2.5 w-2.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.6">
                      <path d="M3.5 8.5l3 3 6-6.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  {line}
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center justify-center rounded-full bg-solid px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-black"
              >
                {copied ? "Link copied ✓" : "Copy share link"}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Here is my Hafnyx sample preview: ${window.location.href}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold text-ink transition-colors hover:border-solid"
              >
                Share on WhatsApp
              </a>
              <button
                type="button"
                onClick={onBack}
                className="text-[13px] font-medium text-muted underline underline-offset-4 transition-colors hover:text-ink"
              >
                Request a fresh sample
              </button>
            </div>
          </div>
        </Reveal>

        <p className="t-micro mt-4 text-center leading-relaxed text-muted-2">
          Estimates are friendly planning numbers, not promises of sales. {BRAND_CONFIG.name} uses real people + smart AI.
        </p>
      </div>
    </section>
  );
}
