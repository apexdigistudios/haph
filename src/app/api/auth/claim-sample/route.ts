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
  const token =
    typeof body.sampleSessionToken === "string"
      ? body.sampleSessionToken
      : "";

  if (
    !accessToken ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      token
    )
  ) {
    return NextResponse.json(
      { error: "A valid signed-in session and sample token are required." },
      { status: 400 }
    );
  }

  try {
    const user = await verifySupabaseUser(accessToken);
    const runs = await readSupabaseRows(
      "sample_runs",
      new URLSearchParams({ select: "id,claimed_by_user_id", session_token: `eq.${token}` })
    );
    if (!runs.length) {
      return NextResponse.json(
        { error: "No sample run is available to link to this account." },
        { status: 404 }
      );
    }
    if (
      runs.some(
        (run) =>
          run.claimed_by_user_id &&
          run.claimed_by_user_id !== user.id
      )
    ) {
      return NextResponse.json(
        { error: "This sample has already been linked to another account." },
        { status: 409 }
      );
    }

    await writeSupabaseRows(
      "sample_runs",
      new URLSearchParams({
        session_token: `eq.${token}`,
        or: `(claimed_by_user_id.is.null,claimed_by_user_id.eq.${user.id})`,
      }),
      "PATCH",
      [{ claimed_by_user_id: user.id, claimed_at: new Date().toISOString() }]
    );

    await writeSupabaseRows(
      "onboarding_profiles",
      new URLSearchParams({ sample_session_token: `eq.${token}` }),
      "PATCH",
      [{ user_id: user.id, updated_at: new Date().toISOString() }]
    );

    if (user.email) {
      await writeSupabaseRows(
        "profiles",
        new URLSearchParams({ on_conflict: "id" }),
        "POST",
        [{ id: user.id, email: user.email, updated_at: new Date().toISOString() }],
        "resolution=merge-duplicates,return=minimal"
      );
    }

    return NextResponse.json({ claimed: true });
  } catch (error) {
    console.error("Sample-to-account linking failed.", error);
    return NextResponse.json(
      { error: "Your sample could not be linked. Please try again." },
      { status: 500 }
    );
  }
}
