import { createPipelineSample, PipelineError } from "../src/server/pipeline";

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  setHeader(name: string, value: string | string[]): void;
  status(code: number): ApiResponse;
  json(body: unknown): void;
}

export const maxDuration = 60;

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const result = await createPipelineSample(req.body);
    return res.status(200).json(result);
  } catch (error) {
    if (!(error instanceof PipelineError)) {
      console.error("Sample pipeline failed.", error);
    }
    const statusCode = error instanceof PipelineError ? error.statusCode : 500;
    const message =
      error instanceof PipelineError
        ? error.message
        : "The sample pipeline could not complete this request.";
    return res.status(statusCode).json({ error: message });
  }
}
