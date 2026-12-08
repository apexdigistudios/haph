import { NextResponse } from "next/server";
import { saveSampleBudget } from "@/server/samplePersistence";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const runId = typeof body.sampleRunId === "string" ? body.sampleRunId : "";
    const sessionToken =
      typeof body.sampleSessionToken === "string"
        ? body.sampleSessionToken
        : "";
    const budget = Number(body.budgetGhs);

    if (
      !/^[0-9a-f-]{36}$/i.test(runId) ||
      !/^[0-9a-f-]{36}$/i.test(sessionToken) ||
      !Number.isFinite(budget) ||
      budget < 150 ||
      budget > 2000
    ) {
      return NextResponse.json(
        { error: "Choose a budget between GHS 150 and GHS 2,000." },
        { status: 400 }
      );
    }

    const leads = Math.round(budget / 5);
    await saveSampleBudget(runId, sessionToken, budget, leads);
    return NextResponse.json({
      saved: true,
      budgetGhs: budget,
      leads,
    });
  } catch (error) {
    console.error("Sample budget save failed.", error);
    return NextResponse.json(
      { error: "Your budget could not be saved. Please try again." },
      { status: 500 }
    );
  }
}
