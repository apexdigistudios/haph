import { useState } from "react";
import { Reveal } from "./Reveal";
import {
  saveLeadInquiry,
  type TregLookupResponse,
} from "../lib/tregClient";


import type { SelectedVolume } from "./FreeSample";

interface TregPreviewSectionProps {
  data: TregLookupResponse | null;
  loading: boolean;
  onReset: () => void;
  selectedVolume?: SelectedVolume | null;
}

export function TregPreviewSection({
  data,
  loading,
  onReset,
  selectedVolume,
}: TregPreviewSectionProps) {
  const [workEmail, setWorkEmail] = useState("");
  const [phoneOrWhatsApp, setPhoneOrWhatsApp] = useState("");
  const [inquirySubmitted, setInquirySubmitted] = useState(false);
  const [inquiryError, setInquiryError] = useState<string | null>(null);

  if (!loading && !data) {
    return null;
  }

  function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!workEmail.trim() || !workEmail.includes("@")) {
      setInquiryError("Please enter a valid work email address.");
      return;
    }

    saveLeadInquiry({
      work_email: workEmail.trim(),
      domain: data?.company_enrichment?.domain,
      phone_or_whatsapp: phoneOrWhatsApp.trim() || undefined,
      niche: data?.company_enrichment?.industry,
      target_region: data?.company_enrichment?.country,
      notes: selectedVolume
        ? `Selected sample: ~${selectedVolume.buyers} buyers · ~${selectedVolume.replies} replies · ~${selectedVolume.meetings} meetings`
        : "Submitted via single-page live pipeline preview",
      source: "landing_treg_preview",
    });

    setInquiryError(null);
    setInquirySubmitted(true);
  }

  return (
    <section id="preview-results" className="relative w-full min-w-0 bg-canvas py-7 sm:py-10 md:py-12 border-b border-line">
      <div className="mx-auto w-full min-w-0 max-w-6xl px-4 sm:px-6 md:px-8">
        <Reveal className="mb-8 flex w-full min-w-0 flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Verified Buyer Preview
            </span>
            <h2 className="t-h2 mt-2 font-semibold text-ink">
              {loading ? "Finding your buyers..." : `Tailored Pipeline for ${data?.company_enrichment?.name || "Your Business"}`}
            </h2>
          </div>

          <button
            type="button"
            onClick={onReset}
            className="text-xs font-semibold text-muted underline decoration-faint underline-offset-4 hover:text-ink"
          >
            ← Test another domain or description
          </button>
        </Reveal>

        {loading ? (
          <div className="w-full min-w-0 rounded-2xl border border-sky bg-card p-8 sm:p-14 text-center shadow-xl shadow-[#C5D3E2]/30">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky text-ink">
              <svg className="h-6 w-6 animate-spin text-ink" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" strokeOpacity="0.2" />
                <path d="M12 2a10 10 0 0110 10" strokeLinecap="round" />
              </svg>
            </div>
            <h3 className="t-h3 mt-5 font-semibold text-ink">Analyzing Your B2B Audience</h3>
            <p className="t-small mt-2 text-muted max-w-md mx-auto">
              Searching our verified buyer database and checking real decision-makers across Ghana, the US, and the UK...
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2 text-[11px] text-muted-2">
              <span className="rounded-full bg-surface px-3 py-1">Searching real companies</span>
              <span className="rounded-full bg-surface px-3 py-1">Verifying decision-makers</span>
              <span className="rounded-full bg-surface px-3 py-1">Drafting your sample message</span>
            </div>
          </div>
        ) : data ? (
          <div className="space-y-6">
            {/* Top Status & Enrichment Card */}
            <div className="rounded-2xl border border-line bg-card p-4 sm:p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-soft pb-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-solid text-sm font-bold text-white">
                    {data.company_enrichment.name.charAt(0)}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-ink">{data.company_enrichment.name}</h3>
                    <p className="text-xs text-muted-2">
                      {data.company_enrichment.domain} · {data.company_enrichment.industry}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-surface px-3 py-1 text-muted font-medium border border-line">
                    {data.company_enrichment.country}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-800 font-semibold border border-emerald-200">
                    Confidence: {data.company_enrichment.confidence}%
                  </span>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-muted">
                <strong className="text-ink">Detected Offer Focus:</strong> {data.company_enrichment.description}
              </p>
            </div>

            {/* Matched Decision-Makers Grid */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-2">
                  Verified Decision-Maker Matches (Sample)
                </h3>
                <span className="text-xs text-muted-2">
                  Showing top {data.matched_targets.length} matches
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                {data.matched_targets.map((target) => (
                  <div
                    key={target.id}
                    className="flex flex-col justify-between rounded-2xl border border-line bg-card p-4 transition-all hover:border-sky hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-ink">{target.decision_maker}</p>
                          <p className="text-xs font-medium text-muted">{target.title}</p>
                        </div>
                        <span className="rounded-full bg-solid px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                          {target.fit_score}% Fit
                        </span>
                      </div>

                      <div className="mt-2 text-xs text-muted-2">
                        <span className="font-semibold text-ink">{target.company_name}</span> · {target.country}
                      </div>

                      <p className="mt-2.5 rounded-lg bg-canvas p-2.5 text-xs text-muted border border-line leading-relaxed">
                        <span className="font-semibold text-ink">Why they buy: </span>
                        {target.why_they_buy}
                      </p>
                    </div>

                    <div className="mt-3 border-t border-line-soft pt-2.5 flex flex-wrap gap-1">
                      {target.contact_channels.map((ch) => (
                        <span key={ch} className="rounded bg-surface px-2 py-0.5 text-[10px] font-medium text-muted">
                          {ch}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Outreach Draft & Funnel Clarity Grid */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Outreach Email Draft */}
              <div className="rounded-2xl border border-line bg-card p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-line-soft pb-3">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-2">
                      First-Touch Custom Email Draft
                    </h4>
                    <p className="text-sm font-semibold text-ink mt-1">{data.outreach_preview.subject}</p>
                  </div>
                  <span className="rounded bg-sky px-2.5 py-1 text-[11px] font-bold text-ink">
                    PaaS Generated
                  </span>
                </div>

                <div className="whitespace-pre-line text-xs sm:text-sm text-muted leading-relaxed bg-canvas p-4 rounded-xl border border-line">
                  {data.outreach_preview.body}
                </div>

                <p className="text-[11px] text-muted-2 italic">
                  ↳ {data.outreach_preview.follow_up_snippet}
                </p>
              </div>

              {/* Funnel Reality Breakdown */}
              <div className="rounded-2xl border border-solid bg-obsidian p-4 sm:p-5 text-white space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#C5D3E2]">
                    Expected Pipeline Funnel Math
                  </h4>
                  <span className="text-[11px] font-mono text-emerald-400">Zero List Busywork</span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <p className="text-2xl font-bold text-white tabular-nums">{data.funnel_breakdown.leads_found}+</p>
                    <p className="text-[11px] text-faint mt-1">Verified Decision-Makers</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <p className="text-2xl font-bold text-white tabular-nums">{data.funnel_breakdown.replies_rate}</p>
                    <p className="text-[11px] text-faint mt-1">Warm Reply Rate (~220)</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <p className="text-2xl font-bold text-white tabular-nums">{data.funnel_breakdown.booked_meetings}+</p>
                    <p className="text-[11px] text-faint mt-1">Sales Calls on Calendar</p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                    <p className="text-2xl font-bold text-emerald-400 tabular-nums">{data.funnel_breakdown.paying_customers}</p>
                    <p className="text-[11px] text-emerald-300 mt-1">New Paying Customers</p>
                  </div>
                </div>

                <p className="text-xs text-faint leading-relaxed">
                  {data.funnel_breakdown.funnel_clarity_note}
                </p>
              </div>
            </div>

            {/* Embedded 1-Click Inquiry / Strategy Call Form (Self-Contained On Page) */}
            <div className="rounded-2xl border border-sky bg-gradient-to-br from-surface via-white to-white p-4 sm:p-5 shadow-md">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-solid px-3 py-1 text-xs font-semibold text-white">
                    Step 2 · Claim Your Pipeline
                  </span>
                  {selectedVolume && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-sky-strong bg-sky-soft px-3 py-1 text-xs font-semibold text-ink tabular-nums">
                      Chosen sample: ~{selectedVolume.buyers} buyers · ~{selectedVolume.replies} replies · ~
                      {selectedVolume.meetings} meetings
                    </span>
                  )}
                </div>
                <h3 className="t-h3 mt-2 font-semibold text-ink">
                  Want Hafnyx to launch this pipeline for {data.company_enrichment.name}?
                </h3>
                <p className="t-small mt-1.5 text-muted">
                  Enter your work email below to receive your verified 50-prospect sample dataset and schedule a
                  20-minute strategy call with our outbound leads team.
                </p>
              </div>

              {inquirySubmitted ? (
                <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
                  <div className="flex items-center gap-2">
                    <svg className="h-5 w-5 text-emerald-600" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M3.5 8.5l3 3 6-6.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="font-bold text-sm">Strategy Brief &amp; 50-Prospect Sample Queued!</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-emerald-800">
                    We've saved your inquiry for <strong className="font-semibold">{workEmail}</strong>. Our pipeline engineers will review
                    your domain ({data.company_enrichment.domain}) and deliver your initial 50 verified decision-makers with personalized
                    email angles within 24 hours.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleInquirySubmit} className="mt-5 space-y-3 max-w-xl">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="email"
                      required
                      placeholder="Your work email (you@company.com)"
                      value={workEmail}
                      onChange={(e) => setWorkEmail(e.target.value)}
                      className="h-11 rounded-xl border border-sky bg-card px-3.5 text-xs text-ink placeholder:text-faint focus:border-solid focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Phone or WhatsApp (optional)"
                      value={phoneOrWhatsApp}
                      onChange={(e) => setPhoneOrWhatsApp(e.target.value)}
                      className="h-11 rounded-xl border border-sky bg-card px-3.5 text-xs text-ink placeholder:text-faint focus:border-solid focus:outline-none"
                    />
                  </div>

                  {inquiryError && (
                    <p className="text-xs font-semibold text-red-600">{inquiryError}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="submit"
                      className="h-11 rounded-full bg-solid px-6 text-xs font-semibold text-white transition-all hover:bg-black hover:shadow-lg"
                    >
                      Book Pipeline Strategy Call &amp; Get 50 Leads →
                    </button>
                    <span className="text-[11px] text-muted-2">
                      No credit card required · $0 testing preview
                    </span>
                  </div>
                </form>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
