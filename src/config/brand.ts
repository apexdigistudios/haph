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
    { id: "local", label: "Schools & Local Shops" },
    { id: "food", label: "Food, Hotels & Events" },
    { id: "wholesale", label: "Bulk Goods & Packaging" },
    { id: "agencies", label: "Marketing & Design Teams" },
    { id: "it", label: "Tech & Computer Help" },
    { id: "hiremove", label: "Hiring, Property & Delivery" },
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
  wholesale: {
    id: "wholesale",
    label: "Bulk Goods & Packaging",
    sampleUrl: "accrapackaging.com",
    sampleDescription:
      "We make custom printed packaging and branded tote bags in bulk, with fast reorders.",
    businessName: "Accra Packaging",
    offerSummary: "Custom printed packaging, branded tote bags & bulk supplies",
    matches: [
      { category: "Corporate Event Planners", score: 98, region: "Accra · London · New York" },
      { category: "Hotel & Hospitality Groups", score: 94, region: "Ghana & UK" },
      { category: "Commercial Procurement Teams", score: 91, region: "US & UK" },
    ],
    sampleEmail: {
      toName: "Sarah Boateng",
      toRole: "Events Director · Summit Corporate Events",
      subject: "Quick idea for your upcoming conference kits",
      body: "Hi Sarah — I saw you're planning three corporate summits this quarter. We make custom-branded bags and welcome kits in bulk, with a 10-day turnaround. Want me to send a few samples and prices?",
    },
    sampleReply: {
      prospectReply: "Yes, can we talk Tuesday at 2pm?",
      bookedSlot: "Meeting booked · Tue 2:00 PM",
      calendarNote: "Hafnyx sent your calendar invite to Sarah and added the call to your schedule.",
    },
  },
  local: {
    id: "local",
    label: "Schools & Local Shops",
    sampleUrl: "brightcampus.com.gh",
    sampleDescription:
      "We supply schools, clinics and local shops with everyday essentials and reliable service.",
    businessName: "BrightCampus Supplies",
    offerSummary: "Everyday supplies & dependable service for schools, clinics and local shops",
    matches: [
      { category: "Private School Administrators", score: 98, region: "Accra · Kumasi" },
      { category: "Clinic & Practice Managers", score: 94, region: "Ghana & UK" },
      { category: "Coworking & Hotel Managers", score: 91, region: "US & UK" },
    ],
    sampleEmail: {
      toName: "Elizabeth Amankwah",
      toRole: "Head of School · Heritage International Academy",
      subject: "A simpler way to handle your campus supplies",
      body: "Hi Dr. Amankwah — we help schools like Heritage Academy get supplies and services without the usual back-and-forth. Could I send a short list of what we cover for campuses like yours?",
    },
    sampleReply: {
      prospectReply: "Yes, can we talk Tuesday at 2pm?",
      bookedSlot: "Meeting booked · Tue 2:00 PM",
      calendarNote: "Hafnyx sent your calendar invite to Dr. Amankwah and added the call to your schedule.",
    },
  },
  agencies: {
    id: "agencies",
    label: "Marketing & Design Teams",
    sampleUrl: "harborcreative.co",
    sampleDescription:
      "We run ads, design brands and make short videos that help businesses get more customers.",
    businessName: "Harbor Creative Studio",
    offerSummary: "Ads, branding & short videos that bring in more customers",
    matches: [
      { category: "Growing Consumer & Retail Brands", score: 98, region: "UK & US" },
      { category: "Multi-Location Clinics & Wellness Groups", score: 95, region: "US & Ghana" },
      { category: "Funded Software & Fintech Founders", score: 92, region: "Accra · London" },
    ],
    sampleEmail: {
      toName: "Claire Henderson",
      toRole: "Head of Marketing · Oak & Loom Home",
      subject: "Loved your new autumn collection launch",
      body: "Hi Claire — your new homeware line looks great. I noticed your product pages don't have short demo videos yet, which usually bumps online orders nicely. Open to a quick 15-minute chat next week?",
    },
    sampleReply: {
      prospectReply: "Yes, can we talk Tuesday at 2pm?",
      bookedSlot: "Meeting booked · Tue 2:00 PM",
      calendarNote: "Hafnyx sent your calendar invite to Claire and added the call to your schedule.",
    },
  },
  it: {
    id: "it",
    label: "Tech & Computer Help",
    sampleUrl: "crestline-it.co.uk",
    sampleDescription:
      "We keep office computers, websites and backups running smoothly for small and mid-size teams.",
    businessName: "Crestline IT Support",
    offerSummary: "Dependable computer, website & backup help for busy offices",
    matches: [
      { category: "Law & Accounting Firms (25–150 staff)", score: 98, region: "London & Manchester" },
      { category: "Private Healthcare & Dental Groups", score: 95, region: "UK & US" },
      { category: "Financial Services & Microfinance Offices", score: 91, region: "Accra & Lagos" },
    ],
    sampleEmail: {
      toName: "David Mensah",
      toRole: "Managing Partner · Mensah & Cole Advisory",
      subject: "Keeping your three offices covered on tech support",
      body: "Hi David — growing firms often hit a point where fixing computers one at a time slows everyone down. We keep offices like yours running for one flat fee. Worth a short call to see if we fit?",
    },
    sampleReply: {
      prospectReply: "Yes, can we talk Tuesday at 2pm?",
      bookedSlot: "Meeting booked · Tue 2:00 PM",
      calendarNote: "Hafnyx sent your calendar invite to David and added the call to your schedule.",
    },
  },
  hiremove: {
    id: "hiremove",
    label: "Hiring, Property & Delivery",
    sampleUrl: "verve-talent.com",
    sampleDescription:
      "We help companies hire staff, find office or warehouse space, and move goods reliably.",
    businessName: "Verve Talent Partners",
    offerSummary: "Staffing, commercial space & reliable delivery for growing teams",
    matches: [
      { category: "Companies Hiring Right Now", score: 98, region: "US & UK" },
      { category: "Offices & Warehouses Needing Space", score: 94, region: "Ghana & UK" },
      { category: "Businesses Shipping Goods Weekly", score: 91, region: "All three regions" },
    ],
    sampleEmail: {
      toName: "Hannah Brooks",
      toRole: "People Director · Northbridge Foods",
      subject: "Your open roles + warehouse space",
      body: "Hi Hannah — saw Northbridge is hiring and expanding space. We help teams like yours fill roles and sort logistics fast, usually inside 30 days. Worth a quick chat this week?",
    },
    sampleReply: {
      prospectReply: "Yes, can we talk Tuesday at 2pm?",
      bookedSlot: "Meeting booked · Tue 2:00 PM",
      calendarNote: "Hafnyx sent your calendar invite to Hannah and added the call to your schedule.",
    },
  },
  food: {
    id: "food",
    label: "Food, Hotels & Events",
    sampleUrl: "savorycollective.com",
    sampleDescription:
      "We provide catering, event supplies and venue support for offices, hotels and private events.",
    businessName: "Savory Collective",
    offerSummary: "Catering, venue planning & event supplies for gatherings of every size",
    matches: [
      { category: "Corporate Event Planners", score: 98, region: "Accra · London" },
      { category: "Hotels & Venues", score: 94, region: "Ghana & UK" },
      { category: "Offices Ordering Weekly Catering", score: 91, region: "US & UK" },
    ],
    sampleEmail: {
      toName: "Claire Henderson",
      toRole: "Office Manager · Harbour Point Coworking",
      subject: "Lunch your members will talk about",
      body: "Hi Claire — we cater office lunches and event spreads that get great reviews, with delivery always on time. Could I send a sample menu for your next members' event?",
    },
    sampleReply: {
      prospectReply: "Yes, can we talk Tuesday at 2pm?",
      bookedSlot: "Meeting booked · Tue 2:00 PM",
      calendarNote: "Hafnyx sent your calendar invite to Claire and added the call to your schedule.",
    },
  },
};
