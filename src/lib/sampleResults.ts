import type { PipelineResult } from "../server/pipeline/types";

const SAMPLE_RESULT_PREFIX = "hafnyx_pipeline_sample_";
export const SAMPLE_SESSION_TOKEN_KEY = "hafnyx_sample_session_token";
export const PENDING_CAMPAIGN_KEY = "hafnyx_pending_campaign";
export const CLAIMED_SAMPLE_TOKEN_KEY = "hafnyx_claimed_sample_token";

export interface SavedSampleResult {
  data: PipelineResult;
  sampleSessionToken?: string;
  selectedVolume?: {
    buyers: number;
    replies: number;
    meetings: number;
  } | null;
}

export function getSampleSessionToken(): string {
  const existing = window.localStorage.getItem(SAMPLE_SESSION_TOKEN_KEY);
  if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;

  const token = crypto.randomUUID();
  window.localStorage.setItem(SAMPLE_SESSION_TOKEN_KEY, token);
  return token;
}

export function saveSampleResult(result: SavedSampleResult, existingId?: string): string {
  const id = existingId || `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  window.localStorage.setItem(`${SAMPLE_RESULT_PREFIX}${id}`, JSON.stringify(result));
  return id;
}

export function getSampleResult(id: string): SavedSampleResult | null {
  const stored = window.localStorage.getItem(`${SAMPLE_RESULT_PREFIX}${id}`);
  return stored ? (JSON.parse(stored) as SavedSampleResult) : null;
}
