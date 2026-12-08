import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { inngest } from "@/inngest/client";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const websiteUrl = (
      typeof body.websiteUrl === "string"
        ? body.websiteUrl
        : typeof body.website === "string"
          ? body.website
          : typeof body.domain === "string"
            ? body.domain
            : ""
    ).trim();
    const plainTextOffer =
      (typeof body.plainTextOffer === "string"
        ? body.plainTextOffer
        : typeof body.businessDescription === "string"
          ? body.businessDescription
          : typeof body.description === "string"
            ? body.description
            : ""
      ).trim();
    const targetRoles =
      (typeof body.targetRoles === "string"
        ? body.targetRoles
        : typeof body.targetAudience === "string"
          ? body.targetAudience
          : ""
      ).trim();
    const niche =
      typeof body.niche === "string" ? body.niche.trim() : "";
    const location =
      typeof body.location === "string"
        ? body.location.trim()
        : typeof body.regions === "string"
          ? body.regions.trim()
          : "";
    const regions = Array.isArray(body.regions)
      ? body.regions.filter(
          (region): region is string => typeof region === "string"
        )
      : location
        ? location.split(/[,;]+/).map((region) => region.trim()).filter(Boolean)
        : ["Ghana", "United States", "United Kingdom"];
    const sampleSessionToken =
      typeof body.sample_session_token === "string"
        ? body.sample_session_token.trim()
        : typeof body.sampleSessionToken === "string"
          ? body.sampleSessionToken.trim()
          : null;
    const tier = body.tier === "PAID_SPRINT" ? "PAID_SPRINT" : "FREE_SAMPLE";

    if (!websiteUrl && !plainTextOffer) {
      return NextResponse.json(
        { error: "Provide either a website URL or a description of what you sell." },
        { status: 400 }
      );
    }

    const { data: campaign, error } = await supabaseAdmin
      .from("campaigns")
      .insert({
        source_url: websiteUrl || null,
        plain_text_offer: plainTextOffer || null,
        target_roles: targetRoles || null,
        target_regions: regions,
        niche: niche || null,
        sample_session_token: sampleSessionToken,
        tier,
        status: "PROCESSING",
      })
      .select()
      .single();

    if (error || !campaign) {
      return NextResponse.json(
        { error: error?.message || "Failed to create campaign" },
        { status: 500 }
      );
    }

    await inngest.send({
      name: "campaign/created",
      data: {
        campaignId: campaign.id,
        websiteUrl: websiteUrl || undefined,
        plainTextOffer: plainTextOffer || undefined,
        targetRoles: targetRoles || undefined,
        niche: niche || undefined,
        sampleSessionToken: sampleSessionToken || undefined,
        regions,
        tier,
      },
    });

    return NextResponse.json({
      campaignId: campaign.id,
      status: "PROCESSING",
      businessSummary:
        plainTextOffer || `Analyzing ${websiteUrl || "your offer"}`,
      icpSummary: `Decision makers at ${targetRoles || "your ideal buyers"} in ${regions.join(", ")}`,
      estimatedMatches: 0,
      estimatedReplies: 0,
      estimatedMeetings: 0,
      leads: [],
      deliveryNote: "No emails or WhatsApp messages have been sent.",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
