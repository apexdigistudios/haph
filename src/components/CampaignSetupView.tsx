import { useEffect, useState } from "react";
import { MailIcon, WhatsAppIcon } from "./icons/WhatsAppIcon";
import { getSupabaseClient } from "../lib/supabaseClient";
import { SAMPLE_SESSION_TOKEN_KEY } from "../lib/sampleResults";

interface CampaignSetupViewProps {
  sampleRunId: string;
  onBack: () => void;
}

function parseMessage(value: unknown): string | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const error = (value as Record<string, unknown>).error;
  return typeof error === "string" ? error : undefined;
}

export function CampaignSetupView({ sampleRunId, onBack }: CampaignSetupViewProps) {
  const [budget, setBudget] = useState(400);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sessionToken, setSessionToken] = useState("");

  useEffect(() => {
    const savedBudget = Number(window.localStorage.getItem(`hafnyx_selected_budget_${sampleRunId}`));
    if (Number.isFinite(savedBudget) && savedBudget >= 150 && savedBudget <= 2000) {
      setBudget(savedBudget);
    }
    const supabase = getSupabaseClient();
    if (!supabase) return;
    void supabase.auth.getSession().then(async ({ data, error: sessionError }) => {
      if (sessionError) {
        setError("Your sign-in session could not be restored.");
        return;
      }
      if (!data.session) {
        window.localStorage.setItem("hafnyx_pending_campaign", sampleRunId);
        window.location.hash = `#/auth/${encodeURIComponent(sampleRunId)}/${encodeURIComponent(sampleRunId)}`;
        return;
      }
      const sampleSessionToken = window.localStorage.getItem(SAMPLE_SESSION_TOKEN_KEY);
      if (sampleSessionToken) {
        const claimResponse = await fetch("/api/auth/claim-sample", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${data.session.access_token}`,
          },
          body: JSON.stringify({ sampleSessionToken }),
        });
        const claimPayload: unknown = await claimResponse.json();
        if (!claimResponse.ok) {
          setError(parseMessage(claimPayload) || "Your sample could not be linked to this account.");
          return;
        }
      }
      setSessionToken(data.session.access_token);
    }).catch((sessionError: unknown) => {
      console.error("Could not complete the sample account link.", sessionError);
      setError("Your sample could not be linked. Please try again.");
    });
  }, [sampleRunId]);

  const leads = Math.round(budget / 5);
  const replies = Math.round(leads * 0.27);
  const meetings = Math.round(replies * 0.3);

  async function saveCampaign() {
    if (!sessionToken) {
      setError("Please sign in again to continue.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/campaign", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ sampleRunId, budgetGhs: budget }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) throw new Error(parseMessage(payload) || "Campaign setup could not be saved.");
      setMessage("Your campaign setup is saved as a draft. Our team can review the scope with you before launch.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Campaign setup could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="min-h-[70vh] bg-white px-4 pb-14 pt-24 sm:px-6 sm:pt-28">
      <div className="mx-auto max-w-3xl">
        <button
          type="button"
          onClick={onBack}
          className="mb-5 text-[13px] font-medium text-muted underline underline-offset-4"
        >
          Back to home
        </button>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-2">Campaign setup</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Choose your starting budget</h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            This planning estimate uses a mock rate of GHS 5 per lead. It is illustrative, not a quote or promise.
          </p>
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
            <label htmlFor="campaign-budget" className="flex items-center justify-between gap-3 text-[14px] font-semibold text-ink">
              <span>Budget</span>
              <span>GHS {budget.toLocaleString("en-GH")}</span>
            </label>
            <input
              id="campaign-budget"
              type="range"
              min={150}
              max={2000}
              step={50}
              value={budget}
              onChange={(event) => {
                const nextBudget = Number(event.target.value);
                setBudget(nextBudget);
                window.localStorage.setItem(`hafnyx_selected_budget_${sampleRunId}`, String(nextBudget));
              }}
              className="mt-4 w-full accent-sky-600"
            />
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[150, 400, 1000, 2000].map((preset) => (
                <button
                  type="button"
                  key={preset}
                  onClick={() => {
                    setBudget(preset);
                    window.localStorage.setItem(`hafnyx_selected_budget_${sampleRunId}`, String(preset));
                  }}
                  className={`rounded-lg border px-3 py-2 text-[12px] font-semibold ${budget === preset ? "border-solid bg-sky-soft text-ink" : "border-slate-200 bg-white text-muted"}`}
                >
                  GHS {preset.toLocaleString("en-GH")}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ["Estimated leads", leads],
              ["Estimated replies", replies],
              ["Estimated meetings", meetings],
            ].map(([label, count]) => (
              <div key={label} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-[12px] text-muted">{label}</p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-ink">{count}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 flex flex-wrap items-center gap-2 text-[13px] text-muted">
            Updates and booked-call details are planned for WhatsApp and email:
            <WhatsAppIcon className="h-4 w-4" title="WhatsApp" />
            <MailIcon className="h-4 w-4" />
          </p>
          <button
            type="button"
            onClick={saveCampaign}
            disabled={busy || !sessionToken}
            className="mt-6 w-full rounded-full bg-solid px-5 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-black disabled:opacity-60 sm:w-auto"
          >
            {busy ? "Saving setup…" : "Save campaign setup"}
          </button>
          {message && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-[13px] text-emerald-900">{message}</p>}
          {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-[13px] text-rose-900">{error}</p>}
        </div>
      </div>
    </section>
  );
}
