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

  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new PipelineUnavailableError("The sample API did not return JSON.");
  }

  const payload = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error || "The sample request could not be completed.");
  }
  return payload;
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function performPipeline(request: PipelineRequest): Promise<PipelineResult> {
  try {
    const started = await postJson<PipelineResult>("/api/sample", request);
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
    };

    for (let attempt = 0; attempt < 60; attempt += 1) {
      await pause(2000);
      const result = await postJson<PipelineResult>(
        `/api/status/${encodeURIComponent(started.taskId)}`,
        context
      );
      if (result.status === "completed") return result;
    }

    throw new Error("Your sample is taking longer than expected. Please try again shortly.");
  } catch (error) {
    if (import.meta.env.DEV && error instanceof PipelineUnavailableError) {
      return createMockPipelineResult(request);
    }
    throw error;
  }
}
