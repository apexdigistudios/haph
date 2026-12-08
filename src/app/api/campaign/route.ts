import { NextResponse } from "next/server";
import {
  readSupabaseRows,
  verifySupabaseUser,
  writeSupabaseRows,
} from "@/server/supabaseRest";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const authorization = req.headers.get("authorization") || "";
  const accessToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  const body = (await req.json()) as Record<string, unknown>;
  const sampleRunId =
    typeof body.sampleRunId === "string" ? body.sampleRunId : "";
  const budget = Number(body.budgetGhs);

  if (
    !accessToken ||
    !/^[0-9a-f-]{36}$/i.test(sampleRunId) ||
    !Number.isFinite(budget) ||
    budget < 150 ||
    budget > 2000
  ) {
    return NextResponse.json(
      { error: "Sign in and choose a valid sample budget." },
      { status: 400 }
    );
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
      return NextResponse.json(
        { error: "Link this sample to your account before continuing." },
        { status: 403 }
      );
    }

    const estimatedLeads = Math.round(budget / 5);
    await writeSupabaseRows(
      "sample_runs",
      new URLSearchParams({
        id: `eq.${sampleRunId}`,
        claimed_by_user_id: `eq.${user.id}`,
      }),
      "PATCH",
      [{ selected_budget_ghs: budget, estimated_leads_count: estimatedLeads }]
    );

    const campaignResponse = await writeSupabaseRows(
      "outreach_campaigns",
      new URLSearchParams({ on_conflict: "user_id,sample_run_id" }),
      "POST",
      [
        {
          user_id: user.id,
          sample_run_id: sampleRunId,
          engine_mode:
            process.env.OUTREACH_ENGINE?.trim().toLowerCase() === "explee"
              ? "explee"
              : "treg",
          status: "draft",
          budget_amount_ghs: budget,
          target_leads_count: estimatedLeads,
          expected_replies: Math.round(estimatedLeads * 0.27),
          expected_meetings: Math.round(estimatedLeads * 0.27 * 0.3),
          delivery_channels: ["whatsapp_preview", "email"],
          updated_at: new Date().toISOString(),
        },
      ],
      "resolution=merge-duplicates,return=representation"
    );
    if (!campaignResponse.ok) {
      throw new Error("Supabase could not create the campaign draft.");
    }
    const campaigns = (await campaignResponse.json()) as unknown;
    const first =
      Array.isArray(campaigns) &&
      campaigns[0] &&
      typeof campaigns[0] === "object"
        ? (campaigns[0] as Record<string, unknown>)
        : undefined;
    return NextResponse.json({
      campaignId:
        typeof first?.id === "string" ? first.id : undefined,
      status: "draft",
      budgetGhs: budget,
      estimatedLeads,
      replies: Math.round(estimatedLeads * 0.27),
      meetings: Math.round(estimatedLeads * 0.27 * 0.3),
    });
  } catch (error) {
    console.error("Campaign draft creation failed.", error);
    return NextResponse.json(
      { error: "The campaign setup step could not be saved." },
      { status: 500 }
    );
  }
}
