export type PipelineEngine = "treg" | "explee" | "mock";

export interface SampleLead {
  id: string;
  companyName: string;
  website?: string;
  location: string;
  decisionMaker: string;
  role: string;
  phoneNumber?: string;
  phoneType?: "decision-maker" | "business";
  contactHint: string;
  hookSignal: string;
  fitReason?: string;
  draftPitch: string;
  channel: "whatsapp-ready" | "email-ready";
}

export interface PipelineResult {
  engineUsed: PipelineEngine;
  status: "processing" | "completed" | "failed";
  workflowStep?: number;
  taskId?: string;
  sampleRunId?: string;
  sampleSessionToken?: string;
  warningMessage?: string;
  errorMessage?: string;
  businessSummary: string;
  icpSummary: string;
  estimatedMatches: number;
  estimatedReplies: number;
  estimatedMeetings: number;
  leads: SampleLead[];
  deliveryNote: string;
}

export interface PipelineRequest {
  domain?: string;
  businessDescription?: string;
  targetAudience?: string;
  location?: string;
  /** Accepted for older clients. */
  description?: string;
  niche?: string;
  country?: string;
  sampleSessionToken?: string;
}

export interface PipelineStatusContext {
  request: PipelineRequest;
  businessSummary: string;
  icpSummary: string;
  leads: SampleLead[];
  estimatedMatches: number;
  sampleRunId?: string;
}
