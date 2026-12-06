import type { TregLookupResponse } from "./tregClient";

const SAMPLE_RESULT_PREFIX = "hafnyx_sample_result_";

export interface SavedSampleResult {
  data: TregLookupResponse;
  selectedVolume?: {
    buyers: number;
    replies: number;
    meetings: number;
  } | null;
}

export function saveSampleResult(result: SavedSampleResult): string {
  const id = `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  window.localStorage.setItem(`${SAMPLE_RESULT_PREFIX}${id}`, JSON.stringify(result));
  return id;
}

export function getSampleResult(id: string): SavedSampleResult | null {
  const stored = window.localStorage.getItem(`${SAMPLE_RESULT_PREFIX}${id}`);
  return stored ? (JSON.parse(stored) as SavedSampleResult) : null;
}
