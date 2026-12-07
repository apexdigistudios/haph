import { saveSampleBudget } from "../../src/server/samplePersistence.js";

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  setHeader(name: string, value: string): void;
  status(code: number): ApiResponse;
  json(body: unknown): void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  const body = isRecord(req.body) ? req.body : {};
  const runId = typeof body.sampleRunId === "string" ? body.sampleRunId : "";
  const sessionToken = typeof body.sampleSessionToken === "string" ? body.sampleSessionToken : "";
  const budget = Number(body.budgetGhs);
  if (
    !/^[0-9a-f-]{36}$/i.test(runId) ||
    !/^[0-9a-f-]{36}$/i.test(sessionToken) ||
    !Number.isFinite(budget) ||
    budget < 150 ||
    budget > 2000
  ) {
    res.status(400).json({ error: "Choose a budget between GHS 150 and GHS 2,000." });
    return;
  }

  const leads = Math.round(budget / 5);
  try {
    await saveSampleBudget(runId, sessionToken, budget, leads);
    res.status(200).json({ saved: true, budgetGhs: budget, leads });
  } catch (error) {
    console.error("Sample budget save failed.", error);
    res.status(500).json({ error: "Your budget could not be saved. Please try again." });
  }
}
