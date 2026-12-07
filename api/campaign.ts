import {
  readSupabaseRows,
  verifySupabaseUser,
  writeSupabaseRows,
} from "../src/server/supabaseRest.js";

interface ApiRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  setHeader(name: string, value: string): void;
  status(code: number): ApiResponse;
  json(body: unknown): void;
}

function getBearerToken(req: ApiRequest): string | undefined {
  const header = req.headers?.authorization;
  const value = Array.isArray(header) ? header[0] : header;
  return value?.match(/^Bearer\s+(.+)$/i)?.[1];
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
  const sampleRunId = typeof body.sampleRunId === "string" ? body.sampleRunId : "";
  const budget = Number(body.budgetGhs);
  const accessToken = getBearerToken(req);
  if (
    !accessToken ||
    !/^[0-9a-f-]{36}$/i.test(sampleRunId) ||
    !Number.isFinite(budget) ||
    budget < 150 ||
    budget > 2000
  ) {
    res.status(400).json({ error: "Sign in and choose a valid sample budget." });
    return;
  }

  try {
    const user = await verifySupabaseUser(accessToken);
    const sampleQuery = new URLSearchParams({
      select: "id",
      id: `eq.${sampleRunId}`,
      claimed_by_user_id: `eq.${user.id}`,
    });
    const sampleRuns = await readSupabaseRows("sample_runs", sampleQuery);
    if (!sampleRuns.length) {
      res.status(403).json({ error: "Link this sample to your account before continuing." });
      return;
    }

    const estimatedLeads = Math.round(budget / 5);
    const replies = Math.round(estimatedLeads * 0.27);
    const meetings = Math.round(replies * 0.3);
    const sampleBudgetResponse = await writeSupabaseRows(
      "sample_runs",
      new URLSearchParams({
        id: `eq.${sampleRunId}`,
        claimed_by_user_id: `eq.${user.id}`,
      }),
      "PATCH",
      [{ selected_budget_ghs: budget, estimated_leads_count: estimatedLeads }]
    );
    if (!sampleBudgetResponse.ok) throw new Error("Supabase could not save the selected budget.");

    const engine = (process.env.OUTREACH_ENGINE || "").trim().toLowerCase() === "explee"
      ? "explee"
      : "treg";
    const campaignResponse = await writeSupabaseRows(
      "outreach_campaigns",
      new URLSearchParams({ on_conflict: "user_id,sample_run_id" }),
      "POST",
      [
        {
          user_id: user.id,
          sample_run_id: sampleRunId,
          engine_mode: engine,
          status: "draft",
          budget_amount_ghs: budget,
          target_leads_count: estimatedLeads,
          expected_replies: replies,
          expected_meetings: meetings,
          delivery_channels: ["whatsapp_preview", "email"],
          updated_at: new Date().toISOString(),
        },
      ],
      "resolution=merge-duplicates,return=representation"
    );
    if (!campaignResponse.ok) throw new Error("Supabase could not create the campaign draft.");
    const campaigns: unknown = await campaignResponse.json();
    const campaign = Array.isArray(campaigns) && isRecord(campaigns[0]) ? campaigns[0] : undefined;
    res.status(200).json({
      campaignId: typeof campaign?.id === "string" ? campaign.id : undefined,
      status: "draft",
      budgetGhs: budget,
      estimatedLeads,
      replies,
      meetings,
    });
  } catch (error) {
    console.error("Campaign draft creation failed.", error);
    res.status(500).json({ error: "The campaign setup step could not be saved." });
  }
}
