// Central brand configuration — swap name, copy, niches, and links in one place.

/* ------------------------------------------------------------------ */
/* Niche examples (used by the 60-second walkthrough marquee)          */
/* ------------------------------------------------------------------ */

export interface NichePreviewExample {
  id: NicheId;
  label: string;
  sampleUrl: string;
  sampleDescription: string;
  businessName: string;
  offerSummary: string;
  buyingSignal: string;
  outreachAngle: string;
  matches: {
    category: string;
    score: number;
    region: string;
  }[];
  sampleEmail: {
    toName: string;
    toRole: string;
    subject: string;
    body: string;
  };
  sampleReply: {
    prospectReply: string;
    bookedSlot: string;
    calendarNote: string;
  };
}

export const BRAND_CONFIG = {
  name: "Hafnyx",
  tagline: "Tell us what you sell. We help you find buyers and book calls.",
  description:
    "Hafnyx uses real people + smart AI to help businesses in Ghana, the US, and the UK find buyers, send friendly outreach, and book calls.",
  /** Navbar + mobile menu CTA */
  primaryCta: "Get Started",
  /** Hero + bottom CTA button */
  heroCta: "Find My Buyers",
  // Regions served
  regions: ["Ghana", "the US", "the UK"],
  regionsList: ["Ghana", "United States", "United Kingdom"],
  // Niche presets
  niches: [
    { id: "agencies", label: "B2B Marketing, Creative & PR Agencies" },
    { id: "it", label: "IT Consulting, Cybersecurity & MSPs" },
    { id: "recruitment", label: "Recruitment, Staffing & Executive Search" },
    { id: "realestate", label: "Commercial Real Estate, Property & Logistics/Freight" },
    { id: "saas", label: "B2B SaaS Startups & Fractional Executives" },
    { id: "wholesale", label: "B2B Wholesale Distributors" },
  ],
  // Nav links (smooth-scroll sections on the single page)
  nav: [
    { label: "How it works", href: "#how-it-works" },
    { label: "Who we help", href: "#who-we-help" },
    { label: "Results", href: "#results" },
    { label: "Free Sample", href: "#pricing" },
  ],
  // Footer links (smooth-scroll sections on the single page)
  footer: {
    product: [
      { label: "How it works", href: "#how-it-works" },
      { label: "Who we help", href: "#who-we-help" },
      { label: "What you get", href: "#what-you-get" },
      { label: "The Math", href: "#how-it-works-out" },
      { label: "Pricing", href: "#pricing" },
      { label: "FAQ", href: "#faq" },
    ],
    company: [
      { label: "About", href: "#about" },
      { label: "Contact", href: "#contact" },
    ],
    legal: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
} as const;

export type NicheId = (typeof BRAND_CONFIG.niches)[number]["id"];

export const NICHE_PREVIEWS: Record<NicheId, NichePreviewExample> = {
  agencies: {
    id: "agencies",
    label: "B2B Marketing, Creative & PR Agencies",
    sampleUrl: "northstarcreative.example",
    sampleDescription:
      "We help B2B companies grow with paid media, brand creative, and public relations.",
    businessName: "Northstar Creative",
    offerSummary: "Paid media, brand creative, and PR for growing B2B companies",
    buyingSignal: "A new product launch or open marketing roles can mean the team needs campaign capacity.",
    outreachAngle: "Offer a focused creative or PR sprint that supports the launch without adding headcount.",
    matches: [
      { category: "B2B firms preparing a product launch", score: 98, region: "London · New York" },
      { category: "SaaS teams hiring marketing staff", score: 95, region: "Accra · London" },
      { category: "Growing firms expanding into new markets", score: 92, region: "Ghana · US · UK" },
    ],
    sampleEmail: {
      toName: "Claire Henderson",
      toRole: "Marketing Director · Oak & Loom Software",
      subject: "Creative support for your upcoming launch",
      body: "Hi Claire — I saw Oak & Loom is preparing a new product launch. We help B2B teams plan the creative and PR around launches without adding a full-time hire. Would a short chat be useful?",
    },
    sampleReply: {
      prospectReply: "Yes, can we talk Tuesday at 2pm?",
      bookedSlot: "Meeting booked · Tue 2:00 PM",
      calendarNote: "Hafnyx sent your calendar invite to Claire and added the call to your schedule.",
    },
  },
  it: {
    id: "it",
    label: "IT Consulting, Cybersecurity & MSPs",
    sampleUrl: "crestlineit.example",
    sampleDescription:
      "We provide managed IT, cybersecurity reviews, and cloud support for growing businesses.",
    businessName: "Crestline IT",
    offerSummary: "Managed IT, cybersecurity, and cloud support for small and mid-size firms",
    buyingSignal: "A new office, security certification deadline, or cyber-insurance renewal creates a timely need.",
    outreachAngle: "Lead with a practical risk review or managed-support plan tied to the buyer’s deadline.",
    matches: [
      { category: "Professional firms renewing cyber insurance", score: 98, region: "London · Chicago" },
      { category: "Mid-market teams opening new offices", score: 95, region: "Accra · Kumasi" },
      { category: "Businesses preparing for security audits", score: 92, region: "Ghana · US · UK" },
    ],
    sampleEmail: {
      toName: "David Mensah",
      toRole: "Managing Partner · Mensah & Cole Advisory",
      subject: "A quick security check before your renewal",
      body: "Hi David — many growing firms review their IT controls before cyber-insurance renewal. We help teams spot gaps and keep systems supported. Would a short security review be helpful?",
    },
    sampleReply: {
      prospectReply: "Yes, can we talk Tuesday at 2pm?",
      bookedSlot: "Meeting booked · Tue 2:00 PM",
      calendarNote: "Hafnyx sent your calendar invite to David and added the call to your schedule.",
    },
  },
  recruitment: {
    id: "recruitment",
    label: "Recruitment, Staffing & Executive Search",
    sampleUrl: "vervetalent.example",
    sampleDescription:
      "We place specialist technology and finance talent for growing teams.",
    businessName: "Verve Talent Partners",
    offerSummary: "Specialist recruitment and executive search for growing companies",
    buyingSignal: "Several long-open roles or a new contract win often means hiring needs are urgent.",
    outreachAngle: "Offer a shortlist for the hardest-to-fill role and explain how quickly candidates can be introduced.",
    matches: [
      { category: "Employers with multiple open specialist roles", score: 98, region: "New York · London" },
      { category: "Firms that just won new delivery contracts", score: 95, region: "Accra · Tema" },
      { category: "Teams growing finance or technology functions", score: 92, region: "Ghana · US · UK" },
    ],
    sampleEmail: {
      toName: "Hannah Brooks",
      toRole: "People Director · Northbridge Foods",
      subject: "Help with your open operations roles",
      body: "Hi Hannah — I noticed Northbridge is hiring across operations. We help growing teams find experienced people for hard-to-fill roles. Would it help if I shared a short candidate plan?",
    },
    sampleReply: {
      prospectReply: "Yes, can we talk Tuesday at 2pm?",
      bookedSlot: "Meeting booked · Tue 2:00 PM",
      calendarNote: "Hafnyx sent your calendar invite to Hannah and added the call to your schedule.",
    },
  },
  realestate: {
    id: "realestate",
    label: "Commercial Real Estate, Property & Logistics/Freight",
    sampleUrl: "harborproperty.example",
    sampleDescription:
      "We help businesses lease commercial space and coordinate regional freight and warehousing.",
    businessName: "Harbor Property & Freight",
    offerSummary: "Commercial property support, warehousing, and regional freight coordination",
    buyingSignal: "New locations, lease expirations, or rising shipment volumes prompt buyers to review options.",
    outreachAngle: "Connect a location or delivery need to a clear comparison of space, routes, and service levels.",
    matches: [
      { category: "Retailers opening new locations", score: 98, region: "Accra · Kumasi" },
      { category: "Businesses nearing a commercial lease renewal", score: 95, region: "London · Manchester" },
      { category: "Importers with growing freight volumes", score: 92, region: "Ghana · US · UK" },
    ],
    sampleEmail: {
      toName: "Kwame Addo",
      toRole: "Operations Director · Meridian Imports",
      subject: "Planning space for your growing shipments",
      body: "Hi Kwame — I saw Meridian is bringing in more stock this quarter. We help importers compare warehouse space and freight options before capacity gets tight. Open to a quick call?",
    },
    sampleReply: {
      prospectReply: "Yes, can we talk Tuesday at 2pm?",
      bookedSlot: "Meeting booked · Tue 2:00 PM",
      calendarNote: "Hafnyx sent your calendar invite to Kwame and added the call to your schedule.",
    },
  },
  saas: {
    id: "saas",
    label: "B2B SaaS Startups & Fractional Executives",
    sampleUrl: "launchlane.example",
    sampleDescription:
      "We provide fractional go-to-market leadership and revenue operations for B2B software startups.",
    businessName: "LaunchLane Advisory",
    offerSummary: "Fractional GTM leadership and RevOps for B2B SaaS startups",
    buyingSignal: "Fresh funding, first sales hires, or a new market launch can expose a leadership gap.",
    outreachAngle: "Offer a short working session to identify the next sales-process bottleneck before hiring full time.",
    matches: [
      { category: "SaaS startups hiring their first sales team", score: 98, region: "New York · London" },
      { category: "Recently funded software businesses", score: 95, region: "Accra · London" },
      { category: "Founders entering a new B2B market", score: 92, region: "Ghana · US · UK" },
    ],
    sampleEmail: {
      toName: "Jordan Lee",
      toRole: "Founder · Cedar Ridge Software",
      subject: "A steady sales process before your next hire",
      body: "Hi Jordan — I saw Cedar Ridge is building its sales team. We help B2B software founders set up a simple go-to-market plan and sales process before adding more hires. Would a short working session help?",
    },
    sampleReply: {
      prospectReply: "Yes, can we talk Tuesday at 2pm?",
      bookedSlot: "Meeting booked · Tue 2:00 PM",
      calendarNote: "Hafnyx sent your calendar invite to Jordan and added the call to your schedule.",
    },
  },
  wholesale: {
    id: "wholesale",
    label: "B2B Wholesale Distributors",
    sampleUrl: "accrawholesale.example",
    sampleDescription:
      "We distribute branded merchandise, bags, furnishings, and bulk commercial supplies.",
    businessName: "Accra Wholesale Supply",
    offerSummary: "Branded merchandise, bags, furnishings, and bulk commercial supplies",
    buyingSignal: "New branches, seasonal campaigns, or repeat purchase cycles point to an active supply need.",
    outreachAngle: "Lead with dependable availability, bulk pricing, and a simple reorder plan for their locations.",
    matches: [
      { category: "Retailers adding new branches", score: 98, region: "Accra · Kumasi" },
      { category: "Hospitality groups refreshing furnishings", score: 95, region: "London · Manchester" },
      { category: "Companies ordering branded event kits", score: 92, region: "Ghana · US · UK" },
    ],
    sampleEmail: {
      toName: "Sarah Boateng",
      toRole: "Procurement Manager · Summit Business Group",
      subject: "Bulk bags and supplies for your new locations",
      body: "Hi Sarah — I saw Summit is preparing to open new locations. We supply branded bags and everyday commercial goods in bulk, with dependable reorders. Would a short product list and price range be useful?",
    },
    sampleReply: {
      prospectReply: "Yes, can we talk Tuesday at 2pm?",
      bookedSlot: "Meeting booked · Tue 2:00 PM",
      calendarNote: "Hafnyx sent your calendar invite to Sarah and added the call to your schedule.",
    },
  },
};
