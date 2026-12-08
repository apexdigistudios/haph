import { NextResponse } from "next/server";
import { logSupabaseFailure, supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";

function jsonResponse(
  body: Record<string, unknown>,
  status = 200
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!supabaseAdmin) {
      return jsonResponse(
        {
          error: "Campaign storage is temporarily unavailable. Please try again.",
          code: "CAMPAIGN_STORAGE_UNAVAILABLE",
        },
        503
      );
    }

    const [campaignResult, leadsResult] = await Promise.all([
      supabaseAdmin.from("campaigns").select("*").eq("id", id).maybeSingle(),
      supabaseAdmin
        .from("leads")
        .select("*")
        .eq("campaign_id", id)
        .order("fit_score", { ascending: false }),
    ]);

    if (campaignResult.error || leadsResult.error) {
      logSupabaseFailure(
        "campaign status lookup",
        campaignResult.error || leadsResult.error
      );
      return jsonResponse(
        {
          error: "Campaign status is temporarily unavailable. Please try again.",
          code: "CAMPAIGN_STORAGE_UNAVAILABLE",
        },
        503
      );
    }

    if (!campaignResult.data) {
      return jsonResponse(
        { error: "Campaign not found.", code: "CAMPAIGN_NOT_FOUND" },
        404
      );
    }

    return jsonResponse({
      campaign: campaignResult.data,
      leads: leadsResult.data || [],
    });
  } catch (error) {
    console.error("[api/campaigns/:id] Unexpected request failure", error);
    return jsonResponse(
      { error: "Campaign status could not be loaded.", code: "INTERNAL_ERROR" },
      500
    );
  }
}
