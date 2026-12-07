import { verifySupabaseUser, readSupabaseRows, writeSupabaseRows } from "../../src/server/supabaseRest.js";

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
  const token = typeof body.sampleSessionToken === "string" ? body.sampleSessionToken : "";
  const accessToken = getBearerToken(req);
  if (
    !accessToken ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)
  ) {
    res.status(400).json({ error: "A valid signed-in session and sample token are required." });
    return;
  }

  try {
    const user = await verifySupabaseUser(accessToken);
    const query = new URLSearchParams({
      select: "id,claimed_by_user_id",
      session_token: `eq.${token}`,
    });
    const runs = await readSupabaseRows("sample_runs", query);
    if (!runs.length) {
      res.status(404).json({ error: "No sample run is available to link to this account." });
      return;
    }
    if (runs.some((run) => run.claimed_by_user_id && run.claimed_by_user_id !== user.id)) {
      res.status(409).json({ error: "This sample has already been linked to another account." });
      return;
    }

    const claimQuery = new URLSearchParams({
      session_token: `eq.${token}`,
      or: `(claimed_by_user_id.is.null,claimed_by_user_id.eq.${user.id})`,
    });
    const claimResponse = await writeSupabaseRows("sample_runs", claimQuery, "PATCH", [
      { claimed_by_user_id: user.id, claimed_at: new Date().toISOString() },
    ]);
    if (!claimResponse.ok) throw new Error("Supabase could not link the sample run.");

    const onboardingQuery = new URLSearchParams({
      sample_session_token: `eq.${token}`,
    });
    const onboardingResponse = await writeSupabaseRows(
      "onboarding_profiles",
      onboardingQuery,
      "PATCH",
      [{ user_id: user.id, updated_at: new Date().toISOString() }]
    );
    if (!onboardingResponse.ok) throw new Error("Supabase could not link the onboarding profile.");

    if (user.email) {
      const profileResponse = await writeSupabaseRows(
        "profiles",
        new URLSearchParams({ on_conflict: "id" }),
        "POST",
        [{ id: user.id, email: user.email, updated_at: new Date().toISOString() }],
        "resolution=merge-duplicates,return=minimal"
      );
      if (!profileResponse.ok) throw new Error("Supabase could not sync the account profile.");
    }

    res.status(200).json({ claimed: true });
  } catch (error) {
    console.error("Sample-to-account linking failed.", error);
    res.status(500).json({ error: "Your sample could not be linked. Please try again." });
  }
}
