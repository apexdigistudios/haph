import type { Session } from "@supabase/supabase-js";
import {
  CLAIMED_SAMPLE_TOKEN_KEY,
  PENDING_CAMPAIGN_KEY,
  SAMPLE_SESSION_TOKEN_KEY,
} from "./sampleResults";
import { getSupabaseClient } from "./supabaseClient";

async function linkSampleToAccount(session: Session): Promise<void> {
  const sampleSessionToken = window.localStorage.getItem(SAMPLE_SESSION_TOKEN_KEY);
  if (!sampleSessionToken) return;
  if (window.localStorage.getItem(CLAIMED_SAMPLE_TOKEN_KEY) === sampleSessionToken) {
    navigateToPendingCampaign();
    return;
  }

  const response = await fetch("/api/auth/claim-sample", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ sampleSessionToken }),
  });
  const payload: unknown = await response.json();
  const data =
    payload && typeof payload === "object" && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)
      : {};
  if (!response.ok) {
    const message = typeof data.error === "string" ? data.error : "Could not link the sample.";
    window.localStorage.setItem("hafnyx_auth_sync_error", message);
    throw new Error(message);
  }

  window.localStorage.setItem(CLAIMED_SAMPLE_TOKEN_KEY, sampleSessionToken);
  window.localStorage.removeItem("hafnyx_auth_sync_error");
  navigateToPendingCampaign();
}

function navigateToPendingCampaign(): void {
  const campaignId = window.localStorage.getItem(PENDING_CAMPAIGN_KEY);
  if (!campaignId) return;
  window.localStorage.removeItem(PENDING_CAMPAIGN_KEY);
  window.location.hash = `#/campaign/${encodeURIComponent(campaignId)}`;
}

export function startAuthSync(): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) return () => undefined;

  const sync = (session: Session | null) => {
    if (!session) return;
    window.setTimeout(() => {
      void linkSampleToAccount(session).catch((error) => {
        console.error("Could not link the sample to the signed-in account.", error);
      });
    }, 0);
  };

  const { data } = supabase.auth.onAuthStateChange((_event, session) => sync(session));
  void supabase.auth.getSession().then(({ data: sessionData, error }) => {
    if (error) {
      console.error("Could not restore the signed-in session.", error);
      return;
    }
    if (sessionData.session) {
      sync(sessionData.session);
    }
  });

  return () => data.subscription.unsubscribe();
}
