/**
 * Sample stories for the Results section.
 * Every card is clearly marked "Sample Example · Illustrative Numbers" —
 * swap in real client stories when you have permission to share them.
 */

export const SAMPLE_CHIP_LABEL = "Sample Example · Illustrative Numbers";

export interface CaseStudy {
  client: string;
  industry: string;
  region: "Ghana" | "United States" | "United Kingdom";
  challenge: string;
  result: string;
  metrics: { label: string; value: string }[];
  quote: string;
  quoteBy: string;
}

export const CASE_STUDIES: CaseStudy[] = [
  {
    client: "BrightPath Creative",
    industry: "B2B Marketing, Creative & PR Agencies",
    region: "United Kingdom",
    challenge: "They mostly got work from referrals. When things got busy, finding new clients stopped.",
    result: "Steady chats every week with marketing leads at growing brands.",
    metrics: [
      { label: "Meetings each month", value: "18" },
      { label: "New pipeline", value: "$240K" },
      { label: "First meeting in", value: "3 wks" },
    ],
    quote: "It just works. Every week there are real calls waiting on my calendar.",
    quoteBy: "Sarah Whitfield, Managing Director",
  },
  {
    client: "Crestline IT",
    industry: "IT Consulting, Cybersecurity & MSPs",
    region: "United States",
    challenge: "Hiring a salesperson took months, and meetings were still up and down.",
    result: "Talks with office managers and operations leads — without a new hire.",
    metrics: [
      { label: "Meetings each month", value: "22" },
      { label: "New pipeline", value: "$410K" },
      { label: "Cost vs. a hire", value: "−80%" },
    ],
    quote: "We stopped chasing leads ourselves and started talking to the right people.",
    quoteBy: "Marcus Reid, Founder",
  },
  {
    client: "Accra Wholesale Supply",
    industry: "B2B Wholesale Distributors",
    region: "Ghana",
    challenge: "Wanted more repeat orders from business buyers but had no way to reach them.",
    result: "Chats with procurement teams at retailers and growing companies.",
    metrics: [
      { label: "Meetings each month", value: "14" },
      { label: "New pipeline", value: "$95K" },
      { label: "Reply rate", value: "13%" },
    ],
    quote: "Now I talk to buyers I had been trying to reach for years.",
    quoteBy: "Amara Osei, Head of Sales",
  },
];
