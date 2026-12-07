import { useEffect, useState } from "react";
import { Reveal } from "./Reveal";
import Threads from "./Threads";
import { MailIcon, WhatsAppIcon, WhatsAppEmailBadge } from "./icons/WhatsAppIcon";
import { WorkflowProgress } from "./WorkflowProgress";
import CountUp from "./CountUp";
import { PENDING_CAMPAIGN_KEY } from "../lib/sampleResults";
import { getSupabaseClient } from "../lib/supabaseClient";
import type { PipelineResult } from "../server/pipeline/types";

interface PipelineResultsViewProps {
  result: PipelineResult;
  onBack: () => void;
  sampleSlug: string;
}

const BUDGET_MIN = 150;
const BUDGET_MAX = 2000;
const BUDGET_RATE_PER_LEAD = 5;

function getStoredBudget(sampleRunId?: string): number {
  if (!sampleRunId) return 400;
  const stored = Number(window.localStorage.getItem(`hafnyx_selected_budget_${sampleRunId}`));
  return Number.isFinite(stored) && stored >= BUDGET_MIN && stored <= BUDGET_MAX ? stored : 400;
}

function apiError(payload: unknown): string | undefined {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return undefined;
  const error = (payload as Record<string, unknown>).error;
  return typeof error === "string" ? error : undefined;
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-[12px] font-medium text-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tracking-tight text-ink tabular-nums">
        {value.toLocaleString("en-US")}
      </p>
    </div>
  );
}

export function PipelineResultsView({ result, onBack, sampleSlug }: PipelineResultsViewProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [budget, setBudget] = useState(() => getStoredBudget(result.sampleRunId));
  const [budgetError, setBudgetError] = useState("");
  const [savingBudget, setSavingBudget] = useState(false);
  const [budgetSaved, setBudgetSaved] = useState(false);
  const estimatedLeads = Math.round(budget / BUDGET_RATE_PER_LEAD);
  const estimatedReplies = Math.round(estimatedLeads * 0.27);
  const estimatedMeetings = Math.round(estimatedReplies * 0.3);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("Could not check the sign-in status for sample details.", error);
        return;
      }
      setUnlocked(Boolean(data.session));
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUnlocked(Boolean(session));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const runId = result.sampleRunId;
    const sessionToken = result.sampleSessionToken;
    if (!runId || !sessionToken || result.status !== "completed") return;
    window.localStorage.setItem(`hafnyx_selected_budget_${runId}`, String(budget));
    const timer = window.setTimeout(async () => {
      setSavingBudget(true);
      setBudgetError("");
      setBudgetSaved(false);
      try {
        const response = await fetch("/api/sample/budget", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sampleRunId: runId,
            sampleSessionToken: sessionToken,
            budgetGhs: budget,
          }),
        });
        const payload: unknown = await response.json();
        if (!response.ok) throw new Error(apiError(payload) || "The budget could not be saved.");
        setBudgetSaved(true);
      } catch (error) {
        setBudgetSaved(false);
        setBudgetError(error instanceof Error ? error.message : "The budget could not be saved.");
      } finally {
        setSavingBudget(false);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [budget, result.sampleRunId, result.sampleSessionToken, result.status]);

  function continueToCampaign() {
    const runId = result.sampleRunId;
    if (!runId) return;
    window.localStorage.setItem(`hafnyx_selected_budget_${runId}`, String(budget));
    window.localStorage.setItem(PENDING_CAMPAIGN_KEY, runId);
    window.location.hash = unlocked
      ? `#/campaign/${encodeURIComponent(runId)}`
      : `#/auth/${encodeURIComponent(runId)}/${encodeURIComponent(sampleSlug)}`;
  }

  return (
    <section className="relative w-full min-w-0 overflow-hidden bg-white px-4 pb-12 pt-24 sm:px-6 sm:pb-16 sm:pt-28 md:px-8">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 overflow-hidden opacity-25" aria-hidden="true">
        <Threads
          color="#0284C7"
          accentColor="#38BDF8"
          lineCount={42}
          thickness={0.55}
          softness={1.2}
          amplitude={1.2}
          distance={0.5}
          waves={0.9}
          speed={0.35}
          split={0.04}
          fray={0.45}
          angle={20}
          taper={0.9}
          brightness={1.2}
          opacity={0.65}
        />
      </div>

      <div className="relative mx-auto w-full min-w-0 max-w-6xl">
        <button
          type="button"
          onClick={onBack}
          className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-medium text-muted transition-colors hover:text-ink"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M13 8H3m3-3-3 3 3 3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back to home
        </button>

        <Reveal className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="t-micro font-semibold uppercase tracking-[0.16em] text-muted-2">Free sample · full results</p>
              <h1 className="t-h2 mt-2 font-semibold text-ink">Your sample pipeline</h1>
              <h2 className="mt-4 text-[13px] font-semibold text-ink">What we learned about your business</h2>
              <p className="t-body mt-1.5 max-w-3xl leading-relaxed text-muted">{result.businessSummary}</p>
              <p className="t-small mt-3 max-w-3xl leading-relaxed text-muted-2">
                Buyers we are matching: {result.icpSummary}
              </p>
            </div>
            <button
              type="button"
              onClick={continueToCampaign}
              disabled={!result.sampleRunId || result.status === "processing"}
              className="shrink-0 rounded-full bg-solid px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
            >
              Launch full campaign with our team →
            </button>
          </div>
        </Reveal>

        {result.status === "processing" && (
          <div className="mt-5 rounded-2xl border border-sky bg-sky-soft p-4 text-[13px] font-medium text-ink">
            Your sample is still being prepared. New matches and contact details will appear here as they are found.
          </div>
        )}
        {result.status === "failed" && (
          <div
            className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13px] font-medium text-amber-950"
            role="alert"
          >
            {result.errorMessage || "The sample could not be completed. Any matches found so far are shown below."}
          </div>
        )}
        {result.warningMessage && (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-950" role="status">
            {result.warningMessage}
          </p>
        )}

        <Reveal delay={1} className="mt-6 grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">
          <Metric label="Estimated matches" value={result.estimatedMatches} />
          <Metric label="Estimated replies" value={result.estimatedReplies} />
          <Metric label="Estimated meetings" value={result.estimatedMeetings} />
        </Reveal>

        <div className="mt-5">
          <WorkflowProgress
            step={result.workflowStep ?? (result.status === "completed" ? 5 : 3)}
            leads={result.leads}
            matchCount={result.estimatedMatches}
            showLeads
            unlocked={unlocked}
          />
        </div>

        <div className="mt-7 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-ink">Sample leads</h2>
            <p className="t-small mt-1 text-muted">No outreach has been sent.</p>
          </div>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[12px] font-medium text-muted">
            {result.leads.length} shown
          </span>
        </div>

        <Reveal delay={2} className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="text-[15px] font-semibold text-ink">Delivery and messaging</h2>
          <p className="t-small mt-1.5 leading-relaxed text-muted">{result.deliveryNote}</p>
          <p className="t-small mt-2 leading-relaxed text-muted">
            Results and booked-call updates are designed to go straight to WhatsApp and email. Delivery automation is planned for a later phase; this preview does not send messages.
          </p>
          <WhatsAppEmailBadge
            label="WhatsApp and email delivery are coming in a later phase"
            className="mt-3"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] font-medium text-muted">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-ink">
              <WhatsAppIcon className="h-3.5 w-3.5" />
              WhatsApp
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-ink">
              <MailIcon className="h-3.5 w-3.5" />
              Email
            </span>
          </div>
        </Reveal>

        {result.status === "completed" && (
          <Reveal delay={3} className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-semibold text-ink">Choose a spend budget</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  Illustrative planning estimate only: GHS 5 per lead, not a quote or guarantee.
                </p>
              </div>
              <span className="rounded-full bg-sky-soft px-3 py-1 text-[12px] font-semibold text-ink">
                {savingBudget ? "Saving…" : budgetSaved ? "Budget saved with your sample" : "Choose a budget"}
              </span>
            </div>
            <label htmlFor="sample-budget" className="mt-5 flex items-center justify-between gap-3 text-[14px] font-semibold text-ink">
              <span>Budget</span>
              <span>GHS {budget.toLocaleString("en-GH")}</span>
            </label>
            <input
              id="sample-budget"
              type="range"
              min={BUDGET_MIN}
              max={BUDGET_MAX}
              step={50}
              value={budget}
              onChange={(event) => {
                setBudget(Number(event.target.value));
                setBudgetSaved(false);
              }}
              className="mt-3 w-full accent-sky-600"
            />
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[150, 400, 1000, 2000].map((preset) => (
                <button
                  type="button"
                  key={preset}
                  onClick={() => {
                    setBudget(preset);
                    setBudgetSaved(false);
                  }}
                  className={`rounded-lg border px-3 py-2 text-[12px] font-semibold ${budget === preset ? "border-solid bg-sky-soft text-ink" : "border-slate-200 bg-white text-muted"}`}
                >
                  GHS {preset.toLocaleString("en-GH")}
                </button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { label: "Leads to reach", value: estimatedLeads },
                { label: "Estimated replies", value: estimatedReplies },
                { label: "Estimated meetings", value: estimatedMeetings },
              ].map((metric) => (
                <div key={metric.label} className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-[12px] font-medium text-muted">{metric.label}</p>
                  <CountUp
                    to={metric.value}
                    duration={0.65}
                    trigger="load"
                    separator=","
                    className="mt-1 block text-2xl font-extrabold tabular-nums text-ink"
                  />
                </div>
              ))}
            </div>
            {budgetError && <p role="alert" className="mt-3 text-[12px] text-rose-700">{budgetError}</p>}
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 text-[12px] leading-relaxed text-muted">
                <WhatsAppIcon className="h-4 w-4" title="WhatsApp" />
                Results and booked-call updates are planned for WhatsApp and email.
              </p>
              <button
                type="button"
                onClick={continueToCampaign}
                disabled={!result.sampleRunId}
                className="rounded-full bg-solid px-5 py-3 text-[13px] font-semibold text-white transition-colors hover:bg-black disabled:opacity-50"
              >
                Continue &amp; launch with this budget →
              </button>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
