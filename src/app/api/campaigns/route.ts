import { NextResponse } from "next/server";
import { logSupabaseFailure, supabaseAdmin } from "@/lib/supabase";
import { inngest } from "@/inngest/client";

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

function storageUnavailable(error?: unknown): NextResponse {
  if (error) logSupabaseFailure("campaign creation", error);
  return jsonResponse(
    {
      error: "Campaign storage is temporarily unavailable. Please try again.",
      code: "CAMPAIGN_STORAGE_UNAVAILABLE",
    },
    503
  );
}

function nonPersistentSample(
  plainTextOffer: string,
  websiteUrl: string,
  targetRoles: string,
  regions: string[]
): NextResponse {
  console.warn(
    "[api/campaigns] Returning a non-persistent fallback preview because Supabase server credentials are not configured."
  );
  return jsonResponse({
    campaignId: null,
    status: "completed",
    businessSummary:
      plainTextOffer || `We reviewed the offer at ${websiteUrl}.`,
    icpSummary: `Decision makers at ${targetRoles || "your ideal buyers"} in ${regions.join(", ")}`,
    estimatedMatches: 0,
    estimatedReplies: 0,
    estimatedMeetings: 0,
    leads: [],
    deliveryNote:
      "No buyer search or outreach was run, and no emails or WhatsApp messages have been sent.",
    warningMessage:
      "Sample search is in preview mode because campaign storage is not configured. No buyer records were saved.",
  });
}

export async function POST(req: Request) {
  try {
    let body: Record<string, unknown>;
    try {
      const parsed: unknown = await req.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return jsonResponse(
          { error: "Request body must be a JSON object.", code: "INVALID_BODY" },
          400
        );
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return jsonResponse(
        { error: "Request body must contain valid JSON.", code: "INVALID_JSON" },
        400
      );
    }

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
      return jsonResponse(
        {
          error: "Provide either a website URL or a description of what you sell.",
          code: "OFFER_REQUIRED",
        },
        400
      );
    }

    if (!supabaseAdmin) {
      return nonPersistentSample(
        plainTextOffer,
        websiteUrl,
        targetRoles,
        regions
      );
    }

    let insertResult;
    try {
      insertResult = await supabaseAdmin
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
    } catch (error) {
      return storageUnavailable(error);
    }

    if (insertResult.error || !insertResult.data) {
      return storageUnavailable(
        insertResult.error || new Error("Campaign insert returned no row.")
      );
    }

    const campaign = insertResult.data;

    try {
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
    } catch (error) {
      console.error("[api/campaigns] Failed to enqueue buyer pipeline", error);
      try {
        const { error: updateError } = await supabaseAdmin
          .from("campaigns")
          .update({
            status: "FAILED",
            progress_message: "Unable to start the buyer search. Please try again.",
          })
          .eq("id", campaign.id);
        if (updateError) logSupabaseFailure("campaign failure update", updateError);
      } catch (updateError) {
        logSupabaseFailure("campaign failure update", updateError);
      }
      return jsonResponse(
        {
          error: "The buyer search could not be started. Please try again.",
          code: "CAMPAIGN_START_FAILED",
        },
        503
      );
    }

    return jsonResponse({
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
    console.error("[api/campaigns] Unexpected request failure", error);
    return jsonResponse(
      { error: "The campaign request could not be completed.", code: "INTERNAL_ERROR" },
      500
    );
  }
}
