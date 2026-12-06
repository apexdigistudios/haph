import AnimatedList, { type AnimatedListEntry } from "./AnimatedList";
import BlurText from "./BlurText";
import CountUp from "./CountUp";
import { Step, default as Stepper } from "./Stepper";
import type { SampleLead } from "../server/pipeline/types";

interface WorkflowProgressProps {
  step: number;
  leads?: SampleLead[];
  matchCount?: number;
  showLeads?: boolean;
}

const WORKFLOW_STEPS = [
  "Understanding Offer & Target Buyers",
  "Finding Matching Businesses",
  "Locating Decision-Maker Phone Numbers",
  "Crafting Tailored Outreach Pitches",
];

function telephoneHref(value: string): string | undefined {
  if (!/^[+\d\s().-]{5,}$/.test(value)) return undefined;
  return `tel:${value.replace(/[^\d+]/g, "")}`;
}

function LeadPreview({ lead }: { lead: SampleLead }) {
  const phoneHref = lead.phoneNumber ? telephoneHref(lead.phoneNumber) : undefined;

  return (
    <article className="w-full min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="min-w-0">
        <h3 className="break-words text-[15px] font-semibold text-ink">{lead.companyName}</h3>
        <p className="mt-1 break-words text-[13px] leading-relaxed text-muted">
          {lead.decisionMaker} · {lead.role}
        </p>
        <p className="mt-1 text-[12px] leading-relaxed text-muted-2">{lead.location}</p>
      </div>

      <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-2">
          {lead.phoneType === "business" ? "Business phone" : "Decision-maker phone"}
        </p>
        {lead.phoneNumber ? (
          <div className="mt-1">
            {phoneHref ? (
              <a className="break-all text-[14px] font-semibold text-ink underline underline-offset-2" href={phoneHref}>
                {lead.phoneNumber}
              </a>
            ) : (
              <p className="break-all text-[14px] font-semibold text-ink">{lead.phoneNumber}</p>
            )}
            <p className="mt-1 text-[11px] leading-relaxed text-muted-2">
              Verify that the number belongs to this person before outreach.
            </p>
          </div>
        ) : (
          <p className="mt-1 text-[13px] text-muted">No phone number found</p>
        )}
      </div>

      <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-2">Tailored pitch</p>
        <p className="mt-1.5 whitespace-pre-line break-words text-[13px] leading-relaxed text-ink">
          {lead.draftPitch}
        </p>
      </div>
    </article>
  );
}

export function WorkflowProgress({
  step,
  leads = [],
  matchCount = 0,
  showLeads = false,
}: WorkflowProgressProps) {
  const currentStep = Math.max(1, Math.min(5, step));
  const phoneCount = leads.filter(
    (lead) => Boolean(lead.phoneNumber) && lead.phoneType !== "business"
  ).length;
  const status =
    currentStep > WORKFLOW_STEPS.length
      ? "Your sample is ready"
      : `Step ${currentStep} of ${WORKFLOW_STEPS.length}: ${WORKFLOW_STEPS[currentStep - 1]}`;
  const items: AnimatedListEntry[] = leads.map((lead) => ({
    id: lead.id,
    title: lead.companyName,
    description: `${lead.decisionMaker} · ${lead.role}`,
    meta: lead.phoneNumber || "Phone unavailable",
  }));

  return (
    <section
      aria-label="Sample workflow progress"
      className="w-full min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <BlurText
          text={status}
          trigger="load"
          animateBy="words"
          delay={35}
          stepDuration={0.3}
          className="text-[15px] font-semibold leading-relaxed text-ink sm:text-base"
        />
        <p className="text-[13px] leading-relaxed text-muted">
          No messages are sent during this preview. Phone matches are shown only when returned.
        </p>
      </div>

      <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(220px,0.9fr)]">
        <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
          <Stepper
            step={currentStep}
            orientation="vertical"
            theme="light"
            frame={false}
            showFooter={false}
            disableStepIndicators
            width="100%"
            completedContent={
              <p className="rounded-lg border border-slate-200 bg-white p-3 text-[13px] leading-relaxed text-muted">
                All four workflow steps are complete. Review the matching businesses and contact details below.
              </p>
            }
            className="!w-full"
          >
            <Step title="1. Understanding Offer & Target Buyers">
              <p className="rounded-lg border border-slate-200 bg-white p-3 text-[13px] leading-relaxed text-muted">
                Building a clear buyer profile from the information you shared.
              </p>
            </Step>
            <Step title="2. Finding Matching Businesses">
              <p className="rounded-lg border border-slate-200 bg-white p-3 text-[13px] leading-relaxed text-muted">
                Searching businesses in your target market.
              </p>
            </Step>
            <Step title="3. Locating Decision-Maker Phone Numbers">
              <p className="rounded-lg border border-slate-200 bg-white p-3 text-[13px] leading-relaxed text-muted">
                Looking for founders, owners, headmasters, directors, and managers first.
              </p>
            </Step>
            <Step title="4. Crafting Tailored Outreach Pitches">
              <p className="rounded-lg border border-slate-200 bg-white p-3 text-[13px] leading-relaxed text-muted">
                Preparing a short pitch for each available match.
              </p>
            </Step>
          </Stepper>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[12px] font-medium text-muted">Matching businesses</p>
            <div className="mt-1 flex items-baseline gap-2">
              <CountUp
                to={matchCount}
                duration={0.8}
                trigger="load"
                separator=","
                className="text-2xl font-extrabold leading-none text-ink"
              />
              <span className="text-[12px] text-muted-2">found</span>
            </div>
          </div>
          <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[12px] font-medium text-muted">Decision-maker phone numbers</p>
            <div className="mt-1 flex items-baseline gap-2">
              <CountUp
                to={phoneCount}
                duration={0.8}
                trigger="load"
                className="text-2xl font-extrabold leading-none text-ink"
              />
              <span className="text-[12px] text-muted-2">found</span>
            </div>
          </div>
        </div>
      </div>

      {showLeads && (
        <div className="mt-5 min-w-0 border-t border-slate-200 pt-4">
          <div className="mb-3">
            <h2 className="text-[15px] font-semibold text-ink">Decision-makers and tailored pitches</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              Review each result and verify phone ownership before contacting anyone.
            </p>
          </div>
          {items.length ? (
            <AnimatedList
              items={items}
              renderItem={(_item, index) => <LeadPreview lead={leads[index]} />}
              theme="light"
              frame={false}
              width="100%"
              maxHeight={560}
              animation="slide"
              stagger={0.08}
              showGradients={false}
              displayScrollbar={false}
              selectOnHover={false}
              enableArrowNavigation={false}
              className="!w-full"
            />
          ) : (
            <p className="rounded-xl border border-slate-200 bg-white p-4 text-[13px] leading-relaxed text-muted">
              No matching businesses are available for this request yet.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
