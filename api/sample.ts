import {
  createPipelineSample,
  parsePipelineRequest,
  PipelineError,
} from "../src/server/pipeline/index.js";
import { persistSampleRun } from "../src/server/samplePersistence.js";

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  setHeader(name: string, value: string | string[]): void;
  status(code: number): ApiResponse;
  end(body: string): void;
}

export const maxDuration = 60;

function sendJson(res: ApiResponse, statusCode: number, body: unknown): void {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.status(statusCode).end(JSON.stringify(body));
}

function parseRequestBody(body: unknown): unknown {
  let parsed = body;
  if (typeof body === "string") {
    if (!body.trim()) throw new PipelineError("Invalid request body", 400);
    try {
      parsed = JSON.parse(body);
    } catch {
      throw new PipelineError("Invalid request body", 400);
    }
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    Array.isArray(parsed) ||
    Object.keys(parsed).length === 0
  ) {
    throw new PipelineError("Invalid request body", 400);
  }
  return parsed;
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  try {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      sendJson(res, 405, { error: "Method not allowed. Use POST." });
      return;
    }

    const request = parsePipelineRequest(parseRequestBody(req.body));
    const result = await createPipelineSample(request);
    const saved = await persistSampleRun(request, result);
    sendJson(res, 200, saved);
  } catch (error) {
    if (!(error instanceof PipelineError)) {
      console.error("Sample pipeline failed.", error);
    }

    const statusCode = error instanceof PipelineError ? error.statusCode : 500;
    const message =
      error instanceof PipelineError
        ? error.message
        : "The sample pipeline could not complete this request.";
    sendJson(res, statusCode, { error: message });
  }
}
