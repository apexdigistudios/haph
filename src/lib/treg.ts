import crypto from "node:crypto";
import { logSupabaseFailure, supabaseAdmin } from "./supabase";

const TREG_BASE_URL = "https://treg.to";

export async function callTreg(
  toolSlug: string,
  payload: Record<string, unknown>,
  campaignId: string
): Promise<Record<string, unknown> | null> {
  const hash = crypto
    .createHash("sha256")
    .update(`${toolSlug}:${JSON.stringify(payload)}`)
    .digest("hex");

  if (supabaseAdmin) {
    try {
      const { data: cached, error } = await supabaseAdmin
        .from("treg_usage_logs")
        .select("raw_response")
        .eq("request_hash", hash)
        .maybeSingle();

      if (error) logSupabaseFailure("Treg cache read", error);
      if (cached?.raw_response && typeof cached.raw_response === "object") {
        return cached.raw_response as Record<string, unknown>;
      }
    } catch (error) {
      logSupabaseFailure("Treg cache read", error);
    }
  }

  const token = process.env.TREG_API_TOKEN?.trim() || process.env.TREG_TOKEN?.trim();
  if (!token) {
    console.warn(`[Treg] Missing TREG_API_TOKEN/TREG_TOKEN for ${toolSlug}`);
    return null;
  }

  const response = await fetch(`${TREG_BASE_URL}/call/${toolSlug}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Treg-Token": token,
      "X-Treg-Route-Max-Cost": "0.25",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error(`[Treg Error] ${toolSlug} (${response.status}): ${errText}`);
    return null;
  }

  const data = (await response.json()) as Record<string, unknown>;
  if (supabaseAdmin) {
    try {
      const { error } = await supabaseAdmin.from("treg_usage_logs").insert({
        campaign_id: campaignId,
        tool_endpoint: toolSlug,
        request_hash: hash,
        raw_response: data,
      });
      if (error) logSupabaseFailure("Treg cache write", error);
    } catch (error) {
      logSupabaseFailure("Treg cache write", error);
    }
  }

  return data;
}
