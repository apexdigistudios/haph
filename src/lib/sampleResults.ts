import type { PipelineResult } from "../server/pipeline/types";

const SAMPLE_RESULT_PREFIX = "hafnyx_pipeline_sample_";

export interface SavedSampleResult {
  data: PipelineResult;
  selectedVolume?: {
    buyers: number;
    replies: number;
    meetings: number;
  } | null;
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
