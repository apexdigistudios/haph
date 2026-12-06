/* ------------------------------------------------------------------ */
/* The visitor's own answers — the single source of truth              */
/* ------------------------------------------------------------------ */

export type RegionKey = "ghana" | "us" | "uk";

export const REGION_ORDER: RegionKey[] = ["ghana", "us", "uk"];

export const REGION_LABEL: Record<RegionKey, string> = {
  ghana: "Ghana",
  us: "United States",
  uk: "United Kingdom",
};

export const REGION_SHORT: Record<RegionKey, string> = {
  ghana: "Ghana",
  us: "the US",
  uk: "the UK",
};

export interface BusinessAnswers {
  hasWebsite: boolean;
  /** Entered when hasWebsite — stored as a clean domain, never with a scheme */
  websiteUrl: string;
  /** Optional fallback link when there is no website */
  socialLink: string;
  /** "What does your business sell or do?" */
  whatYouSell: string;
  /** "Who is your ideal buyer?" */
  idealBuyer: string;
  /** "Where do you want customers?" */
  regions: RegionKey[];
  /** "Sender / Brand Name" — how outreach is identified */
  senderName: string;
}

export const EMPTY_ANSWERS: BusinessAnswers = {
  hasWebsite: true,
  websiteUrl: "",
  socialLink: "",
  whatYouSell: "",
  idealBuyer: "",
  regions: ["ghana", "us", "uk"],
  senderName: "",
};

export type AnswerErrors = Partial<Record<keyof BusinessAnswers, string>>;

/* ------------------------------------------------------------------ */
/* Domain hygiene — no scheme ever reaches the UI or the copy          */
/* ------------------------------------------------------------------ */

export function cleanDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#]/)[0]
    .replace(/:\d+$/, "")
    .replace(/\.$/, "");
}

export function isValidDomain(raw: string): boolean {
  const host = cleanDomain(raw);
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) && !/^(localhost|127\.|10\.|192\.168\.)/.test(host);
}

/** "https://www.propfident.online/pricing" → "Propfident" */
export function brandFromDomain(raw: string): string {
  const host = cleanDomain(raw);
  const tlds = new Set([
    "com", "net", "org", "io", "co", "uk", "us", "ai", "dev", "xyz", "info", "biz",
    "online", "site", "store", "shop", "tech", "gh", "ng", "za", "ca", "eu", "app",
  ]);
  const labels = host.split(".").filter(Boolean);
  while (labels.length > 1 && tlds.has(labels[labels.length - 1])) labels.pop();
  while (labels.length > 1 && ["www", "shop", "app", "my", "get", "go"].includes(labels[0])) labels.shift();
  const words = labels
    .join("-")
    .split(/[-_\d]+/)
    .filter((w) => w.length > 1 && !tlds.has(w));
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

/* ------------------------------------------------------------------ */
/* Parsing "Who is your ideal buyer?" into buyer types + job titles    */
/* ------------------------------------------------------------------ */

const ROLE_SIGNALS = [
  "founder", "co-founder", "cofounder", "ceo", "cfo", "coo", "cto", "cmo", "owner",
  "director", "head", "heads", "manager", "managers", "lead", "leads", "officer",
  "chief", "vp", "president", "partner", "partners", "buyer", "buyers", "procurement",
  "principal", "administrator", "coordinator", "supervisor", "recruiter", "chef",
];

function tidy(fragment: string): string {
  const cleaned = fragment
    .replace(/^[\s\-–—•*]+|[\s\-–—•*.]+$/g, "")
    .replace(/\s+/g, " ")
    .replace(/^(and|or|plus|also)\s+/i, "")
    .trim();
  if (!cleaned) return "";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * "Procurement Managers" → "Procurement Manager", "Heads of Trading Education" → "Head of
 * Trading Education", while "Events Director" stays intact. Only the head noun changes.
 */
export function singularTitle(role: string): string {
  const words = role.trim().split(/\s+/);
  if (words.length === 0 || !words[0]) return role;
  const ofIndex = words.findIndex((w, i) => i > 0 && w.toLowerCase() === "of");
  const target = ofIndex > 0 ? ofIndex - 1 : words.length - 1;
  const w = words[target];
  if (/^[A-Z0-9]{2,}s$/.test(w)) {
    words[target] = w.slice(0, -1); // "CEOs" → "CEO"
    return words.join(" ");
  }
  if (/^[A-Z0-9]{2,}$/.test(w) || w.length <= 3) return words.join(" ");
  let single = w;
  if (/ies$/i.test(w)) single = w.slice(0, -3) + "y";
  else if (/(ches|shes|sses|xes)$/i.test(w)) single = w.slice(0, -2);
  else if (/[^su]s$/i.test(w)) single = w.slice(0, -1);
  words[target] = single;
  return words.join(" ");
}

export interface ParsedBuyer {
  companyTypes: string[];
  roles: string[];
}

function splitList(fragment: string): string[] {
  return fragment
    .split(/[,;\n•]|\s+and\s+|\s*&\s*|\s+plus\s+/i)
    .map(tidy)
    .filter((f) => f.length > 2);
}

/**
 * People naturally write "company types — job titles". Split on that first so the
 * pairing stays correct; only fall back to keyword guessing when there is no divider.
 */
export function parseIdealBuyer(text: string): ParsedBuyer {
  const halves = text
    .split(/\s+[—–]\s+|\s+-\s+|:\s+/)
    .map((h) => h.trim())
    .filter(Boolean);

  if (halves.length >= 2) {
    const companyTypes = splitList(halves[0]);
    const roles = splitList(halves.slice(1).join(", "));
    if (companyTypes.length && roles.length) {
      return { companyTypes: companyTypes.slice(0, 4), roles: roles.slice(0, 4) };
    }
  }

  const companyTypes: string[] = [];
  const roles: string[] = [];
  for (const f of splitList(text)) {
    const lower = f.toLowerCase();
    const isRole = ROLE_SIGNALS.some((r) => new RegExp(`\\b${r}\\b`).test(lower));
    if (isRole) {
      if (!roles.includes(f)) roles.push(f);
    } else if (!companyTypes.includes(f)) {
      companyTypes.push(f);
    }
  }
  return { companyTypes: companyTypes.slice(0, 4), roles: roles.slice(0, 4) };
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

export function validateAnswers(a: BusinessAnswers): { ok: boolean; errors: AnswerErrors } {
  const errors: AnswerErrors = {};

  if (a.hasWebsite) {
    if (!a.websiteUrl.trim()) errors.websiteUrl = "Add your website address.";
    else if (!isValidDomain(a.websiteUrl)) errors.websiteUrl = "Try a full address like yourcompany.com";
  }

  if (a.whatYouSell.trim().length < 12) {
    errors.whatYouSell = "Tell us in a sentence what your business sells or does.";
  }
  if (a.idealBuyer.trim().length < 6) {
    errors.idealBuyer = "Name the kinds of companies or job titles you want to reach.";
  }
  if (a.regions.length === 0) {
    errors.regions = "Pick at least one country.";
  }
  if (!a.senderName.trim()) {
    errors.senderName = "Add the name your emails should come from.";
  }

  return { ok: Object.keys(errors).length === 0, errors };
}

export function regionSentence(regions: RegionKey[]): string {
  const names = REGION_ORDER.filter((r) => regions.includes(r)).map((r) => REGION_SHORT[r]);
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names[0]}, ${names[1]} and ${names[2]}`;
}

/** Stable fingerprint of the answers — used for caching and change detection. */
export function answersFingerprint(a: BusinessAnswers): string {
  return [
    a.hasWebsite ? "w" : "n",
    cleanDomain(a.websiteUrl),
    a.whatYouSell.trim().toLowerCase(),
    a.idealBuyer.trim().toLowerCase(),
    [...a.regions].sort().join(""),
    a.senderName.trim().toLowerCase(),
  ].join("|");
}

/* ------------------------------------------------------------------ */
/* Quick-start examples — fill every field with a believable answer    */
/* ------------------------------------------------------------------ */

export interface AnswerExample {
  id: string;
  label: string;
  answers: BusinessAnswers;
}

export const ANSWER_EXAMPLES: AnswerExample[] = [
  {
    id: "local",
    label: "Schools & Local Shops",
    answers: {
      hasWebsite: true,
      websiteUrl: "brightcampus.com.gh",
      socialLink: "",
      whatYouSell:
        "We supply schools, clinics and local shops with everyday essentials and reliable service, with quick delivery.",
      idealBuyer:
        "School administrators, clinic managers and shop owners — Head Teachers, Practice Managers and Owners",
      regions: ["ghana"],
      senderName: "BrightCampus Supplies",
    },
  },
  {
    id: "food",
    label: "Food, Hotels & Events",
    answers: {
      hasWebsite: true,
      websiteUrl: "savorycollective.com",
      socialLink: "",
      whatYouSell:
        "We provide catering, event supplies and venue support for offices, hotels and private events.",
      idealBuyer:
        "Event planners, hotel managers and office managers — Events Directors, F&B Managers and Office Managers",
      regions: ["ghana", "uk"],
      senderName: "Savory Collective",
    },
  },
  {
    id: "wholesale",
    label: "Bulk Goods & Packaging",
    answers: {
      hasWebsite: true,
      websiteUrl: "accrapackaging.com",
      socialLink: "",
      whatYouSell:
        "We make custom printed packaging and branded tote bags in bulk, with fast reorders.",
      idealBuyer:
        "Event planners, hotel groups and procurement teams — Events Directors, Procurement Managers and Office Managers",
      regions: ["ghana", "uk"],
      senderName: "Accra Packaging",
    },
  },
  {
    id: "agencies",
    label: "Marketing & Design Teams",
    answers: {
      hasWebsite: true,
      websiteUrl: "harborcreative.co",
      socialLink: "",
      whatYouSell:
        "We run ads, design brands and make short videos that help businesses get more customers.",
      idealBuyer:
        "Business owners and marketing leads at growing brands — Founders, Marketing Directors and Brand Managers",
      regions: ["uk", "us"],
      senderName: "Harbor Creative",
    },
  },
  {
    id: "it",
    label: "Tech & Computer Help",
    answers: {
      hasWebsite: true,
      websiteUrl: "crestline-it.co.uk",
      socialLink: "",
      whatYouSell:
        "We keep office computers, websites and backups running smoothly for small and mid-size teams.",
      idealBuyer:
        "Law firms, clinics and growing offices — Managing Partners, Operations Directors and Office Managers",
      regions: ["uk"],
      senderName: "Crestline IT",
    },
  },
  {
    id: "hiremove",
    label: "Hiring, Property & Delivery",
    answers: {
      hasWebsite: true,
      websiteUrl: "verve-talent.com",
      socialLink: "",
      whatYouSell:
        "We help companies hire staff, find office or warehouse space, and move goods reliably.",
      idealBuyer:
        "Growing companies and busy operations teams — Heads of People, Operations Directors and Founders",
      regions: ["us", "uk"],
      senderName: "Verve Talent",
    },
  },
];
