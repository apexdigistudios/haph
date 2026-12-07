import { createHash, randomUUID } from "node:crypto";
import type { PipelineRequest, PipelineResult } from "./pipeline/types.js";
import {
  getSupabaseServerConfig,
  readSupabaseRows,
  writeSupabaseRows,
} from "./supabaseRest.js";

const memorySampleRuns = new Map<string, { sessionToken: string; budgetGhs?: number; leads?: number }>();

function hash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function normalize(value: string | undefined): string {
  return (value || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function runPayload(
  request: PipelineRequest,
  result: PipelineResult,
  runId: string,
  fingerprint: string
): Record<string, unknown> {
  return {
    id: runId,
    session_token: request.sampleSessionToken,
    input_fingerprint: fingerprint,
    website_url: request.domain ? `https://${request.domain}` : null,
    business_summary: result.businessSummary,
    icp_summary: result.icpSummary,
    estimated_matches: result.estimatedMatches,
    estimated_replies: result.estimatedReplies,
    estimated_meetings: result.estimatedMeetings,
    sample_leads_json: result.leads,
  };
}

export async function persistSampleRun(
  request: PipelineRequest,
  result: PipelineResult,
  existingRunId?: string
): Promise<PipelineResult> {
  if (!request.sampleSessionToken) return result;

  const runId = existingRunId || result.sampleRunId || randomUUID();
  const fingerprint = hash(
    [
      normalize(request.domain),
      normalize(request.businessDescription || request.description),
      normalize(request.targetAudience || request.niche),
      normalize(request.location || request.country),
    ].join("|")
  );
  const config = getSupabaseServerConfig();
  memorySampleRuns.set(runId, { sessionToken: request.sampleSessionToken });
  if (!config) {
    return { ...result, sampleRunId: runId, sampleSessionToken: request.sampleSessionToken };
  }

  try {
    if (existingRunId || result.sampleRunId) {
      const query = new URLSearchParams({ id: `eq.${runId}` });
      const response = await writeSupabaseRows(
        "sample_runs",
        query,
        "PATCH",
        [runPayload(request, result, runId, fingerprint)]
      );
      if (!response.ok) throw new Error("Supabase rejected the sample run update.");
    } else {
      const response = await writeSupabaseRows(
        "sample_runs",
        new URLSearchParams(),
        "POST",
        [runPayload(request, result, runId, fingerprint)]
      );
      if (!response.ok) throw new Error("Supabase rejected the sample run insert.");
    }

    const onboarding = {
      sample_session_token: request.sampleSessionToken,
      client_request_id: `${request.sampleSessionToken}:${fingerprint}`,
      business_name: request.domain?.split(".")[0] || null,
      website_url: request.domain ? `https://${request.domain}` : null,
      has_website: Boolean(request.domain),
      what_you_sell: request.businessDescription || result.businessSummary,
      business_description: request.businessDescription || result.businessSummary,
      ideal_buyer: request.targetAudience || request.niche || "",
      target_icp_description: result.icpSummary,
      target_countries: (request.location || "").split(",").map((part) => part.trim()).filter(Boolean),
      updated_at: new Date().toISOString(),
    };
    const onboardingResponse = await writeSupabaseRows(
      "onboarding_profiles",
      new URLSearchParams({ on_conflict: "sample_session_token" }),
      "POST",
      [onboarding],
      "resolution=merge-duplicates,return=minimal"
    );
    if (!onboardingResponse.ok) throw new Error("Supabase rejected the onboarding profile update.");
  } catch (error) {
    console.error("Could not persist the sample run in Supabase.", error);
    return {
      ...result,
      sampleRunId: runId,
      sampleSessionToken: request.sampleSessionToken,
      warningMessage: "Your sample is ready, but could not be saved to your account yet.",
    };
  }

  return { ...result, sampleRunId: runId, sampleSessionToken: request.sampleSessionToken };
}

export async function saveSampleBudget(
  runId: string,
  sessionToken: string,
  budgetGhs: number,
  estimatedLeads: number
): Promise<void> {
  if (!getSupabaseServerConfig()) {
    const memoryRun = memorySampleRuns.get(runId);
    if (!memoryRun || memoryRun.sessionToken !== sessionToken) {
      throw new Error("The sample run was not found for this session.");
    }
    memorySampleRuns.set(runId, { ...memoryRun, budgetGhs, leads: estimatedLeads });
    return;
  }

  const query = new URLSearchParams({
    id: `eq.${runId}`,
    session_token: `eq.${sessionToken}`,
    select: "id",
  });
  const rows = await readSupabaseRows("sample_runs", query);
  if (!rows.length) throw new Error("The sample run was not found for this session.");

  const response = await writeSupabaseRows(
    "sample_runs",
    new URLSearchParams({ id: `eq.${runId}`, session_token: `eq.${sessionToken}` }),
    "PATCH",
    [{ selected_budget_ghs: budgetGhs, estimated_leads_count: estimatedLeads }]
  );
  if (!response.ok) throw new Error("Supabase could not save the selected budget.");
}
