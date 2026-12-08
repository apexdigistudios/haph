import { z } from "zod";

export const OfferProfileSchema = z.object({
  seller_summary: z
    .string()
    .describe("2-sentence summary of what the user sells and core business outcome."),
  target_buyer_persona: z
    .string()
    .describe("Exact type of company that buys this offer, NOT competitors."),
  search_queries: z
    .array(z.string())
    .min(3)
    .max(5)
    .describe("High-intent search queries to find prospective buyers in target regions."),
  decision_maker_titles: z.array(z.string()).min(3).max(6),
  disqualifiers: z
    .array(z.string())
    .describe("Company types to REJECT: competitors, blogs, directories, agencies offering the same service."),
});

export const FitEvaluationSchema = z.object({
  is_competitor_or_irrelevant: z.boolean(),
  fit_score: z.number().min(0).max(98),
  fit_reason: z.string().describe("1 concrete sentence explaining why this company needs the offer."),
  personalization_hook: z.string().describe("Specific detail from their site to reference in outreach."),
});

export const OutreachDraftSchema = z.object({
  subject: z.string().describe("Short, lowercase, non-salesy email subject line."),
  email_body: z.string().describe("Human-sounding plain-text email under 65 words."),
  whatsapp_body: z.string().describe("Natural 2-sentence WhatsApp message suitable for B2B outreach."),
});
