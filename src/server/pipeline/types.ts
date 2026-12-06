export type PipelineEngine = "treg" | "explee" | "mock";

export interface SampleLead {
  id: string;
  companyName: string;
  website?: string;
  location: string;
  decisionMaker: string;
  role: string;
  contactHint: string;
  hookSignal: string;
  draftPitch: string;
  channel: "whatsapp-ready" | "email-ready";
}

export interface PipelineResult {
  engineUsed: PipelineEngine;
  status: "processing" | "completed";
  taskId?: string;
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
  description?: string;
  niche?: string;
  country?: string;
}

export interface PipelineStatusContext {
  request: PipelineRequest;
  businessSummary: string;
  icpSummary: string;
  leads: SampleLead[];
  estimatedMatches: number;
}
