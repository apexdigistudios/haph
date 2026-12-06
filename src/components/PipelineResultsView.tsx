import { Reveal } from "./Reveal";
import Threads from "./Threads";
import { MailIcon, WhatsAppIcon, WhatsAppEmailBadge } from "./icons/WhatsAppIcon";
import { WorkflowProgress } from "./WorkflowProgress";
import type { PipelineResult } from "../server/pipeline/types";

interface PipelineResultsViewProps {
  result: PipelineResult;
  onBack: () => void;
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

export function PipelineResultsView({ result, onBack }: PipelineResultsViewProps) {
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

        <Reveal>
          <p className="t-micro font-semibold uppercase tracking-[0.16em] text-muted-2">Free sample · full results</p>
          <h1 className="t-h2 mt-2 font-semibold text-ink">Your sample pipeline</h1>
          <p className="t-body mt-2.5 max-w-3xl leading-relaxed text-muted">{result.businessSummary}</p>
          <p className="t-small mt-2 max-w-3xl leading-relaxed text-muted-2">
            Target profile: {result.icpSummary}
          </p>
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
      </div>
    </section>
  );
}
