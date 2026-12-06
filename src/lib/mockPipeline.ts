import type { PipelineRequest, PipelineResult, SampleLead } from "../server/pipeline/types";

const DEMO_LEADS: SampleLead[] = [
  {
    id: "demo-1",
    companyName: "Northstar Supply Co.",
    website: "https://northstarsupply.example",
    location: "Accra, Ghana",
    decisionMaker: "Ama Mensah",
    role: "Managing Director",
    contactHint: "Work email available after review",
    hookSignal: "The company serves regional business buyers and lists wholesale supply as a core service.",
    draftPitch: "Hi Ama, I saw Northstar Supply serves business buyers in the region. We help teams find more good-fit customers. Would a short chat be useful?",
    channel: "email-ready",
  },
  {
    id: "demo-2",
    companyName: "Cedar Ridge Group",
    website: "https://cedarridge.example",
    location: "London, United Kingdom",
    decisionMaker: "Jordan Lee",
    role: "Head of Operations",
    contactHint: "Work email available after review",
    hookSignal: "The company has several service locations, suggesting a need for reliable growth partners.",
    draftPitch: "Hi Jordan, I noticed Cedar Ridge supports teams across several locations. We help businesses reach the right buyers. Open to a quick conversation?",
    channel: "email-ready",
  },
  {
    id: "demo-3",
    companyName: "Harborview Partners",
    website: "https://harborview.example",
    location: "New York, United States",
    decisionMaker: "Taylor Brooks",
    role: "Founder",
    contactHint: "Work email available after review",
    hookSignal: "The company is active in a target market that matches the sample request.",
    draftPitch: "Hi Taylor, I saw Harborview works with growing businesses. We help teams start useful conversations with likely buyers. Would you like a short overview?",
    channel: "email-ready",
  },
];

export function createMockPipelineResult(request: PipelineRequest): PipelineResult {
  const businessSummary =
    request.businessDescription?.trim() ||
    request.description?.trim() ||
    (request.domain ? `A business at ${request.domain.trim()}.` : "A business seeking new customers.");
  const targetDescription =
    request.targetAudience?.trim() ||
    request.niche?.trim() ||
    "businesses that fit your offer";
  const location =
    request.location?.trim() ||
    request.country?.trim() ||
    "Ghana, United States, and United Kingdom";

  return {
    engineUsed: "mock",
    status: "completed",
    workflowStep: 5,
    businessSummary,
    icpSummary: `${targetDescription} in ${location}.`,
    estimatedMatches: 120,
    estimatedReplies: 32,
    estimatedMeetings: 10,
    leads: DEMO_LEADS,
    deliveryNote:
      "This is a demo preview. No emails or WhatsApp messages have been sent.",
  };
}
