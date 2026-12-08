import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const [{ data: campaign, error: campaignError }, { data: leads }] =
    await Promise.all([
      supabaseAdmin.from("campaigns").select("*").eq("id", id).single(),
      supabaseAdmin
        .from("leads")
        .select("*")
        .eq("campaign_id", id)
        .order("fit_score", { ascending: false }),
    ]);

  if (campaignError || !campaign) {
    return NextResponse.json(
      { error: "Campaign not found" },
      { status: 404 }
    );
  }

  return NextResponse.json({ campaign, leads: leads || [] });
}
