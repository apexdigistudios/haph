import {
  getPipelineTaskStatus,
  parsePipelineRequest,
  PipelineError,
} from "../../src/server/pipeline/index.js";
import { persistSampleRun } from "../../src/server/samplePersistence.js";

interface ApiRequest {
  method?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  setHeader(name: string, value: string | string[]): void;
  status(code: number): ApiResponse;
  json(body: unknown): void;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  const taskId = req.query?.taskId;
  if (typeof taskId !== "string") {
    return res.status(400).json({ error: "Invalid sample task ID." });
  }

  try {
    const result = await getPipelineTaskStatus(taskId, req.body);
    const body =
      req.body && typeof req.body === "object" && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : {};
    const request = parsePipelineRequest(body.request);
    const sampleRunId = typeof body.sampleRunId === "string" ? body.sampleRunId : undefined;
    const saved = await persistSampleRun(request, result, sampleRunId);
    return res.status(200).json(saved);
  } catch (error) {
    if (!(error instanceof PipelineError)) {
      console.error("Sample task status lookup failed.", error);
    }
    const statusCode = error instanceof PipelineError ? error.statusCode : 500;
    const message =
      error instanceof PipelineError
        ? error.message
        : "The sample status could not be retrieved.";
    return res.status(statusCode).json({ error: message });
  }
}
