import type { PipelineResult, SampleLead } from "./campaignTypes";

interface CampaignRequest {
  websiteUrl?: string;
  plainTextOffer?: string;
  targetRoles?: string;
  niche?: string;
  sample_session_token?: string;
  regions: string[];
  tier: "FREE_SAMPLE" | "PAID_SPRINT";
}

interface CampaignLead {
  id: string;
  company_name: string;
  website: string;
  country?: string;
  contact_name?: string;
  job_title?: string;
  email?: string;
  phone?: string;
  linkedin_url?: string;
  fit_score?: number;
  fit_reason?: string;
  personalization_hook?: string;
  email_subject?: string;
  email_draft?: string;
  whatsapp_draft?: string;
}

interface CampaignResponse {
  campaign: {
    id: string;
    source_url?: string;
    plain_text_offer?: string;
    offer_summary?: string;
    target_roles?: string;
    target_regions?: string[];
    status?: string;
    progress_message?: string;
  };
  campaignId?: string;
  status?: string;
  businessSummary?: string;
  icpSummary?: string;
  estimatedMatches?: number;
  estimatedReplies?: number;
  estimatedMeetings?: number;
  deliveryNote?: string;
  leads: CampaignLead[];
}

async function readJson<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error?: unknown }).error)
        : "The buyer pipeline request failed.";
    throw new Error(message);
  }
  if (!payload || typeof payload !== "object") {
    throw new Error("The buyer pipeline returned an invalid response.");
  }
  return payload as T;
}

function mapLead(lead: CampaignLead): SampleLead {
  const tailoredPitch =
    lead.email_draft?.trim() ||
    lead.whatsapp_draft?.trim() ||
    "A tailored outreach pitch is being prepared.";
  return {
    id: lead.id,
    companyName: lead.company_name,
    website: lead.website,
    location: lead.country || "Target market",
    decisionMaker: lead.contact_name || "Decision Maker",
    role: lead.job_title || "Decision Maker",
    phoneNumber: lead.phone || undefined,
    phoneType: lead.phone ? "decision-maker" : undefined,
    contactHint: lead.email || lead.linkedin_url || "Contact details pending",
    hookSignal: lead.personalization_hook || "A specific buying signal is being verified.",
    fitReason: lead.fit_reason,
    draftPitch: tailoredPitch,
    channel: lead.email ? "email-ready" : "whatsapp-ready",
  };
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function performCampaignPipeline(
  request: CampaignRequest,
  onProgress?: (result: PipelineResult) => void
): Promise<PipelineResult> {
  const startResponse = await fetch("/api/campaigns", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  const started = await readJson<{
    campaignId: string;
    status: string;
    businessSummary?: string;
    icpSummary?: string;
  }>(startResponse);

  let latest: PipelineResult = {
    engineUsed: "treg",
    status: "processing",
    workflowStep: 1,
    sampleRunId: started.campaignId,
    businessSummary:
      started.businessSummary ||
      request.plainTextOffer ||
      `Analyzing ${request.websiteUrl || "your offer"}`,
    icpSummary:
      started.icpSummary ||
      `Decision makers at ${request.targetRoles || "your ideal buyers"} in ${request.regions.join(", ")}`,
    estimatedMatches: 0,
    estimatedReplies: 0,
    estimatedMeetings: 0,
    leads: [],
    deliveryNote: "No emails or WhatsApp messages have been sent.",
  };
  onProgress?.(latest);

  for (let attempt = 0; attempt < 60; attempt += 1) {
    await pause(attempt === 0 ? 500 : 2000);
    const statusResponse = await fetch(
      `/api/campaigns/${encodeURIComponent(started.campaignId)}`
    );
    const payload = await readJson<CampaignResponse>(statusResponse);
    const campaign = payload.campaign;
    const leads = (payload.leads || []).map(mapLead);
    const complete = campaign.status === "READY_FOR_REVIEW";

    latest = {
      engineUsed: "treg",
      status: complete ? "completed" : "processing",
      workflowStep: complete ? 5 : Math.min(4, 2 + leads.length),
      sampleRunId: campaign.id,
      businessSummary:
        campaign.offer_summary ||
        campaign.plain_text_offer ||
        request.plainTextOffer ||
        `Analyzing ${request.websiteUrl || "your offer"}`,
      icpSummary:
        campaign.target_roles ||
        `${request.targetRoles || "your ideal buyers"} in ${(campaign.target_regions || request.regions).join(", ")}`,
      estimatedMatches: leads.length,
      estimatedReplies: Math.round(leads.length * 0.27),
      estimatedMeetings: Math.round(leads.length * 0.27 * 0.3),
      leads,
      deliveryNote: "No emails or WhatsApp messages have been sent.",
    };
    onProgress?.(latest);
    if (complete) return latest;
  }

  throw new Error("The buyer pipeline is taking longer than expected. Please try again.");
}
