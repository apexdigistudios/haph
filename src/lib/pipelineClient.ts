import { createMockPipelineResult } from "./mockPipeline";
import type {
  PipelineRequest,
  PipelineResult,
  PipelineStatusContext,
} from "../server/pipeline/types";

class PipelineUnavailableError extends Error {}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new PipelineUnavailableError("The sample API is unavailable.");
  }

  let text: string;
  try {
    text = await response.text();
  } catch {
    throw new Error("The sample API response could not be read.");
  }

  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error("The sample API returned a non-JSON response.");
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("The sample API returned an invalid JSON response.");
  }

  const data = payload as T & { error?: unknown };
  if (!response.ok) {
    throw new Error(
      typeof data.error === "string" ? data.error : "The sample request could not be completed."
    );
  }
  return data;
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function performPipeline(
  request: PipelineRequest,
  onProgress?: (result: PipelineResult) => void
): Promise<PipelineResult> {
  try {
    const started = await postJson<PipelineResult>("/api/sample", request);
    onProgress?.(started);
    if (started.status === "completed") return started;
    if (!started.taskId) {
      throw new Error("The sample service did not return a task ID.");
    }

    const context: PipelineStatusContext = {
      request,
      businessSummary: started.businessSummary,
      icpSummary: started.icpSummary,
      leads: started.leads,
      estimatedMatches: started.estimatedMatches,
      sampleRunId: started.sampleRunId,
    };

    for (let attempt = 0; attempt < 60; attempt += 1) {
      await pause(2000);
      const result = await postJson<PipelineResult>(
        `/api/status/${encodeURIComponent(started.taskId)}`,
        context
      );
      onProgress?.(result);
      if (result.status === "completed") return result;
    }

    throw new Error("Your sample is taking longer than expected. Please try again shortly.");
  } catch (error) {
    if (process.env.NODE_ENV !== "production" && error instanceof PipelineUnavailableError) {
      return createMockPipelineResult(request);
    }
    throw error;
  }
}
