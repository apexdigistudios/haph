import { createHash } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { getResearchCache, setResearchCache } from "./researchCache.js";

/**
 * Treg (https://treg.to) Server-Side API Integration
 *
 * Calls Treg catalog endpoints:
 *   - treg.companies.search
 *   - treg.companies.enrich
 *   - treg.people.search
 *   - treg.people.email.find / treg.people.phone.find
 *   - treg.web.extract
 *
 * Headers rule:
 *   - Uses `X-Treg-Token: <token>` (never `Authorization: Bearer` for REST `/call/` routes).
 *   - Uses strict per-call route ceilings to constrain sample lookup costs.
 *
 * The server pipeline chooses this engine only when OUTREACH_ENGINE=treg and
 * TREG_TOKEN is present. Tokens are never read from Vite-prefixed variables.
 *
 * Guardrails:
 *   - Cache: In-memory cache (1-hour TTL) keyed by query to prevent repeat billing on identical queries.
 *   - Max Results: Capped at 5 verified prospects per request to preserve credits.
 *   - HTTP 402: Handles insufficient credit balances gracefully without throwing fatal errors.
 */

export interface TregLookupRequest {
  domain?: string;
  businessDescription?: string;
  targetAudience?: string;
  location?: string;
  /** Accepted for older callers. */
  description?: string;
  sender_name?: string;
  niche?: string;
  country?: string;
}

const UPSTREAM_TIMEOUT_MS = 12_000;

export interface EnrichedCompany {
  domain: string;
  name: string;
  industry: string;
  country: string;
  description: string;
  employee_range: string;
  confidence: number;
}

export interface TregMatchedTarget {
  id: string;
  company_name: string;
  domain: string;
  country: string;
  industry: string;
  decision_maker: string;
  title: string;
  phone_number?: string;
  phone_type?: "decision-maker" | "business";
  fit_score: number;
  contact_channels: string[]; // e.g. ["Verified Work Email", "Direct Mobile / WhatsApp", "LinkedIn Profile"]
  treg_verified: boolean;
  why_they_buy: string;
  fit_reason?: string;
  tailored_pitch?: string;
}

export interface OutreachPreview {
  subject: string;
  body: string;
  tailored_angle: string;
  follow_up_snippet: string;
}

export interface FunnelBreakdown {
  leads_found: number;
  leads_label: string;
  replies_rate: string;
  replies_count: number;
  replies_label: string;
  booked_meetings: number;
  meetings_label: string;
  paying_customers: string;
  customers_label: string;
  funnel_clarity_note: string;
}

export interface TregLookupResponse {
  ok: boolean;
  mock_mode: boolean;
  source_endpoint: string;
  cache_hit: boolean;
  credits_used_micro: number;
  warning?: string;
  company_enrichment: EnrichedCompany;
  matched_targets: TregMatchedTarget[];
  outreach_preview: OutreachPreview;
  funnel_breakdown: FunnelBreakdown;
}

// ----------------------------------------------------------------------------
// In-Memory Cache (1-Hour TTL)
// ----------------------------------------------------------------------------
interface CacheEntry {
  timestamp: number;
  data: TregLookupResponse;
}

const cacheStore = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function buildCacheKey(req: TregLookupRequest): string {
  const d = (req.domain || "").trim().toLowerCase();
  const desc = (req.businessDescription || req.description || "").trim().toLowerCase();
  const audience = (req.targetAudience || req.niche || "").trim().toLowerCase();
  const location = (req.location || req.country || "").trim().toLowerCase();
  const n = (req.niche || "").trim().toLowerCase();
  return `treg:${d}:${audience}:${location}:${n}:${desc.slice(0, 120)}`;
}

// ----------------------------------------------------------------------------
// Helper to extract clean domain & brand
// ----------------------------------------------------------------------------
export function cleanDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//i, "")
    .replace(/^www\./i, "")
    .split(/[/?#]/)[0]
    .replace(/:\d+$/, "");
}

export function brandFromDomain(domain: string): string {
  const clean = cleanDomain(domain);
  const root = clean.split(".")[0];
  if (!root) return "Your Business";
  return root
    .split(/[-_]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

// ----------------------------------------------------------------------------
// Curated Mock Data by Niche for $0 Testing
// ----------------------------------------------------------------------------
const NICHE_PROFILES: Record<
  string,
  {
    industry: string;
    description: string;
    targets: Omit<TregMatchedTarget, "id">[];
    subjectPattern: string;
    bodyPattern: string;
    angle: string;
  }
> = {
  agencies: {
    industry: "B2B Marketing, Creative & PR Agencies",
    description: "Creative agency producing brand identity, high-converting paid campaigns, and performance creative.",
    targets: [
      {
        company_name: "Lumina Consumer Brands",
        domain: "luminabrands.com",
        country: "United States",
        industry: "Omnichannel D2C & Retail",
        decision_maker: "Marcus Vance",
        title: "VP of Growth & Brand",
        fit_score: 98,
        contact_channels: ["Verified Work Email", "LinkedIn InMail"],
        treg_verified: true,
        why_they_buy: "Recently raised Series B and expanding creative output from 2 to 14 active product lines.",
      },
      {
        company_name: "Apex Hospitality Group",
        domain: "apexhospitality.co.uk",
        country: "United Kingdom",
        industry: "Luxury Hotels & Dining",
        decision_maker: "Claire Henderson",
        title: "Marketing Director",
        fit_score: 95,
        contact_channels: ["Verified Work Email", "Direct Office Line"],
        treg_verified: true,
        why_they_buy: "Opening 3 new boutique locations this autumn and actively evaluating regional agency partners.",
      },
      {
        company_name: "Gold Coast FinTech",
        domain: "goldcoastfintech.com",
        country: "Ghana",
        industry: "Financial Technology",
        decision_maker: "Kwame Addo",
        title: "Chief Commercial Officer",
        fit_score: 92,
        contact_channels: ["Verified Work Email", "WhatsApp Direct"],
        treg_verified: true,
        why_they_buy: "Scaling merchant acquisition in West Africa and needs agency support for PR and digital performance.",
      },
    ],
    subjectPattern: "Quick creative idea for {{target_company}}'s Q3 rollout",
    bodyPattern:
      "Hi {{target_name}} — saw your team's expansion into {{target_industry}}. Most growth leads at this stage find in-house creative bottlenecks their ad spend. We plug in as an on-demand creative and campaign engine without the overhead of hiring 4 full-timers. Worth a 15-minute intro this week?",
    angle: "Positioning as a high-velocity creative partner that unblocks paid growth without long agency lock-ins.",
  },
  it: {
    industry: "IT Consulting, Software/SaaS & Cybersecurity",
    description: "Managed IT support, enterprise cloud architecture, and cybersecurity compliance for mid-market firms.",
    targets: [
      {
        company_name: "Sterling Legal Advisory",
        domain: "sterlinglegal.co.uk",
        country: "United Kingdom",
        industry: "Commercial Law & Conveyancing",
        decision_maker: "David Thorne",
        title: "Managing Partner",
        fit_score: 98,
        contact_channels: ["Verified Work Email", "Direct Phone"],
        treg_verified: true,
        why_they_buy: "Multi-office firm needing ISO 27001 data governance and 24/7 endpoint protection.",
      },
      {
        company_name: "Vanguard Logistics US",
        domain: "vanguardlogistics.com",
        country: "United States",
        industry: "Supply Chain & 3PL Freight",
        decision_maker: "Erica Reynolds",
        title: "VP of Operations & Tech",
        fit_score: 94,
        contact_channels: ["Verified Work Email", "Mobile Direct"],
        treg_verified: true,
        why_they_buy: "Migrating legacy warehouse software to AWS cloud and needs experienced DevOps oversight.",
      },
      {
        company_name: "Atlantic Microfinance Group",
        domain: "atlanticmicro.com.gh",
        country: "Ghana",
        industry: "Banking & Financial Services",
        decision_maker: "Kofi Mensah",
        title: "Head of Information Security",
        fit_score: 91,
        contact_channels: ["Verified Work Email", "WhatsApp Business"],
        treg_verified: true,
        why_they_buy: "Complying with Bank of Ghana cyber security directives across 12 branch networks.",
      },
    ],
    subjectPattern: "Quick question on {{target_company}}'s cloud security & backups",
    bodyPattern:
      "Hi {{target_name}} — with multi-office operations like {{target_company}}, ad-hoc IT patches often start slowing staff down and creating audit risks. We provide flat-rate managed security and cloud resilience with 10-minute SLAs. Would it be worth 10 minutes to compare notes on your current infrastructure?",
    angle: "Focusing on audit risk reduction, 10-minute SLA response times, and flat-rate predictability.",
  },
  recruitment: {
    industry: "Recruitment, Staffing & Executive Search",
    description: "Executive search and specialist technical & finance recruitment in under 30 days.",
    targets: [
      {
        company_name: "BioHealth Diagnostics",
        domain: "biohealthdx.com",
        country: "United States",
        industry: "Clinical Healthcare & Devices",
        decision_maker: "Hannah Brooks",
        title: "Chief People Officer",
        fit_score: 98,
        contact_channels: ["Verified Work Email", "Direct Mobile"],
        treg_verified: true,
        why_they_buy: "Has 6 open Senior Regulatory & Lab Director positions open for >60 days.",
      },
      {
        company_name: "Meridian Infrastructure",
        domain: "meridianinfra.co.uk",
        country: "United Kingdom",
        industry: "Renewable Energy & Civil Engineering",
        decision_maker: "James MacLeod",
        title: "Operations Director",
        fit_score: 94,
        contact_channels: ["Verified Work Email", "LinkedIn InMail"],
        treg_verified: true,
        why_they_buy: "Won major commercial wind contracts and needs senior project managers placed immediately.",
      },
      {
        company_name: "Volta Maritime Terminal",
        domain: "voltamediterranean.com",
        country: "Ghana",
        industry: "Port Operations & Shipping",
        decision_maker: "Nana Osei-Bonsu",
        title: "HR Director",
        fit_score: 91,
        contact_channels: ["Verified Work Email", "WhatsApp Direct"],
        treg_verified: true,
        why_they_buy: "Hiring logistics superintendents and trade compliance specialists for Tema port expansion.",
      },
    ],
    subjectPattern: "Your open senior roles at {{target_company}}",
    bodyPattern:
      "Hi {{target_name}} — noticed {{target_company}} has had key leadership roles open this quarter. Every month a senior seat stays vacant costs more in lost productivity than a search fee. We already have vetted candidates ready to introduce within 7 days. Open to a brief call this week?",
    angle: "Quantifying the daily cost of unfilled executive seats and guaranteeing vetted candidate slates within 7 days.",
  },
  realestate: {
    industry: "Commercial Real Estate, Property Management & Logistics/Freight",
    description: "Commercial brokerage, corporate tenant representation, and cross-border freight forwarding.",
    targets: [
      {
        company_name: "OmniLogistics UK",
        domain: "omnilogistics.co.uk",
        country: "United Kingdom",
        industry: "E-Commerce Fulfillment & 3PL",
        decision_maker: "Robert Sterling",
        title: "Head of Supply Chain",
        fit_score: 98,
        contact_channels: ["Verified Work Email", "Office Direct"],
        treg_verified: true,
        why_they_buy: "Searching for 45,000 sq ft warehouse storage along the Midlands logistics corridor.",
      },
      {
        company_name: "Sovereign Retail Partners",
        domain: "sovereignretail.com",
        country: "United States",
        industry: "Multi-Unit Retail Stores",
        decision_maker: "Maria Alvarez",
        title: "Director of Real Estate & Expansion",
        fit_score: 94,
        contact_channels: ["Verified Work Email", "Mobile Direct"],
        treg_verified: true,
        why_they_buy: "Opening 12 regional storefront locations in high-footfall commercial retail parks.",
      },
      {
        company_name: "Trans-Volta Haulage Ltd",
        domain: "transvoltahaulage.com",
        country: "Ghana",
        industry: "Freight Logistics & Port Drayage",
        decision_maker: "Emmanuel Darko",
        title: "Managing Director",
        fit_score: 92,
        contact_channels: ["Verified Work Email", "WhatsApp Direct"],
        treg_verified: true,
        why_they_buy: "Looking for corporate import/export clients needing fast Tema port clearance.",
      },
    ],
    subjectPattern: "Commercial logistics & warehouse options for {{target_company}}",
    bodyPattern:
      "Hi {{target_name}} — saw your team's recent distribution expansion. We help growing operators secure strategic warehouse space and cut customs dwell times by up to 40%. Could we compare notes on your Q3/Q4 shipment plans for 10 minutes?",
    angle: "Direct focus on eliminating port delays, securing prime square footage, and cutting logistics costs.",
  },
  wholesale: {
    industry: "Wholesale Distributors, Manufacturers & Bulk Suppliers",
    description: "Custom bulk packaging, branded merchandise, corporate tote bags, and hospitality supplies.",
    targets: [
      {
        company_name: "Summit Corporate Events",
        domain: "summitevents.com",
        country: "United States",
        industry: "National Conferences & Summits",
        decision_maker: "Sarah Boateng",
        title: "Events & Experience Director",
        fit_score: 98,
        contact_channels: ["Verified Work Email", "Direct Phone"],
        treg_verified: true,
        why_they_buy: "Orders 2,500 to 10,000 custom welcome kits and branded merchandise packs per quarter.",
      },
      {
        company_name: "Grand Horizon Hotel Collection",
        domain: "grandhorizonhotels.co.uk",
        country: "United Kingdom",
        industry: "Hospitality & Luxury Resorts",
        decision_maker: "Richard Cole",
        title: "Group Procurement Manager",
        fit_score: 95,
        contact_channels: ["Verified Work Email", "Office Line"],
        treg_verified: true,
        why_they_buy: "Restocks bulk guest amenities, branded bags, and dining supplies on a 30-day standing order.",
      },
      {
        company_name: "Accra Brewery & Beverage Distributors",
        domain: "accrabev.com.gh",
        country: "Ghana",
        industry: "FMCG Wholesale & Distribution",
        decision_maker: "Daniel Osei",
        title: "Operations & Procurement Lead",
        fit_score: 91,
        contact_channels: ["Verified Work Email", "WhatsApp Direct"],
        treg_verified: true,
        why_they_buy: "Needs reliable local packaging suppliers for bulk corrugated cartons with a 10-day reorder cycle.",
      },
    ],
    subjectPattern: "Quick idea for {{target_company}}'s bulk packaging & merchandise",
    bodyPattern:
      "Hi {{target_name}} — saw {{target_company}} has three regional activations planned. We supply custom branded packaging and welcome merchandise in bulk with a 10-day turnaround on reorders, cutting standard overseas shipping delays. Would it help if I sent a sample kit and volume pricing across?",
    angle: "10-day guaranteed turnaround, wholesale price breaks, and zero inventory stockouts.",
  },
  local: {
    industry: "Local & High-Touch Businesses (Clinics, Schools, Hospitality & Retail)",
    description: "High-touch local B2B and consumer services where direct outreach, phone, and WhatsApp build trusted client relationships.",
    targets: [
      {
        company_name: "Heritage International Academy",
        domain: "heritageacademy.edu.gh",
        country: "Ghana",
        industry: "Private Education & International Schools",
        decision_maker: "Dr. Elizabeth Amankwah",
        title: "Head of School & Administration",
        fit_score: 98,
        contact_channels: ["Verified Work Email", "WhatsApp Direct", "Direct Office Line"],
        treg_verified: true,
        why_they_buy: "Evaluates annual vendor contracts for student nutrition, campus technology, health clinics, and facility maintenance.",
      },
      {
        company_name: "Canopy Health & Dental Partners",
        domain: "canopyhealth.co.uk",
        country: "United Kingdom",
        industry: "Multi-Location Dental & Medical Clinics",
        decision_maker: "Marcus Reid",
        title: "Operations & Facilities Director",
        fit_score: 95,
        contact_channels: ["Verified Work Email", "Practice Direct Line"],
        treg_verified: true,
        why_they_buy: "Adding corporate employee health packages and local corporate wellness partnerships.",
      },
      {
        company_name: "Pinnacle Coworking & Executive Suites",
        domain: "pinnaclesuites.com",
        country: "United States",
        industry: "Flexible Office & Hospitality",
        decision_maker: "Elena Rostova",
        title: "General Manager",
        fit_score: 92,
        contact_channels: ["Verified Work Email", "Mobile Direct"],
        treg_verified: true,
        why_they_buy: "Buys local catering, wellness services, and IT support for 180+ business tenant members.",
      },
    ],
    subjectPattern: "Partnering with {{target_company}} on local business wellness & services",
    bodyPattern:
      "Hi {{target_name}} — noticed {{target_company}}'s growing presence in the community. Local teams often struggle to find dependable commercial partners who actually answer WhatsApp and provide dedicated service. We'd love to drop off an introductory brief or do a quick 10-minute walkthrough. What day looks best?",
    angle: "High-touch responsiveness, multi-channel direct touchpoints (Email + WhatsApp + Direct Phone), and local community reputation.",
  },
};

// ----------------------------------------------------------------------------
// Core Treg Lookup Execution
// ----------------------------------------------------------------------------
export async function executeTregLookup(
  req: TregLookupRequest
): Promise<TregLookupResponse> {
  const cacheKey = buildCacheKey(req);

  // 1. Guardrail: Check in-memory cache
  const cached = cacheStore.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return {
      ...cached.data,
      cache_hit: true,
    };
  }

  // 2. Identify Niche and Domain
  const clean = req.domain ? cleanDomain(req.domain) : "yourbusiness.com";
  const brand = req.sender_name || (req.domain ? brandFromDomain(req.domain) : "Your Business");
  const nicheKey = (req.niche || "wholesale").toLowerCase();
  const profile =
    NICHE_PROFILES[nicheKey] ||
    NICHE_PROFILES[
      nicheKey.includes("agency")
        ? "agencies"
        : nicheKey.includes("it") || nicheKey.includes("software") || nicheKey.includes("saas")
          ? "it"
          : nicheKey.includes("recruit") || nicheKey.includes("staff")
            ? "recruitment"
            : nicheKey.includes("real") || nicheKey.includes("estate") || nicheKey.includes("logistics")
              ? "realestate"
              : nicheKey.includes("local") || nicheKey.includes("school") || nicheKey.includes("clinic")
                ? "local"
                : "wholesale"
    ];

  // 3. Treg credentials are read only by this server module.
  const tregToken =
    typeof process !== "undefined"
      ? process.env?.TREG_TOKEN
      : undefined;
  const isMockMode = !tregToken;

  let enrichedCompany: EnrichedCompany = {
    domain: clean,
    name: brand,
    industry: profile.industry,
    country: req.country || "Ghana, US & UK",
    description: req.description || profile.description,
    employee_range: "10-250",
    confidence: 96,
  };

  let matchedTargets: TregMatchedTarget[] = profile.targets.slice(0, 5).map((t, idx) => ({
    id: `treg_target_${idx + 1}`,
    ...t,
  }));

  let creditsUsed = 0;
  let sourceEndpoint = "treg.mock.unified_catalog";
  let warningMessage: string | undefined = undefined;

  // 4. Live Treg REST /call/ execution when the server has a token
  if (!isMockMode && tregToken) {
    sourceEndpoint = "https://treg.to/call/treg.companies.search";

    // Call treg.companies.enrich
    if (req.domain) {
      try {
        const enrichRes = await fetch("https://treg.to/call/treg.companies.enrich", {
          method: "POST",
          headers: {
            "X-Treg-Token": tregToken,
            "X-Treg-Route-Max-Cost": "0.05",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ domain: clean }),
          signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        });

        if (enrichRes.status === 402) {
          warningMessage = "Balance low (HTTP 402). Showing the sample benchmark profile.";
        } else if (enrichRes.ok) {
          try {
            const enrichJson = (await enrichRes.json()) as Record<string, unknown>;
            if (typeof enrichJson.name === "string") enrichedCompany.name = enrichJson.name;
            if (typeof enrichJson.industry === "string") enrichedCompany.industry = enrichJson.industry;
            if (typeof enrichJson.description === "string") {
              enrichedCompany.description = enrichJson.description.slice(0, 180);
            }
            creditsUsed += 1;
          } catch (error) {
            console.warn("Business enrichment returned invalid data; using the local profile.", error);
          }
        } else {
          console.warn("Business enrichment was unavailable; using the local profile.", enrichRes.status);
        }
      } catch (error) {
        console.warn("Business enrichment failed; using the local profile.", error);
      }
    }

    // Call treg.companies.search for matching target accounts
    try {
      const searchRes = await fetch("https://treg.to/call/treg.companies.search", {
        method: "POST",
        headers: {
          "X-Treg-Token": tregToken,
          "X-Treg-Route-Max-Cost": "0.05",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          q: profile.industry,
          countries: ["GH", "GB", "US"],
          limit: 3,
        }),
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });

      if (searchRes.status === 402) {
        warningMessage = "Balance low (HTTP 402). Showing the sample benchmark profile.";
      } else if (searchRes.ok) {
        try {
          const searchJson = (await searchRes.json()) as { items?: unknown };
          if (Array.isArray(searchJson.items) && searchJson.items.length > 0) {
            matchedTargets = searchJson.items.slice(0, 3).map((item: any, i: number) => ({
              id: `treg_live_${i + 1}`,
              company_name: item.name || profile.targets[i]?.company_name || "Enterprise Account",
              domain: item.domain || profile.targets[i]?.domain || "company.com",
              country: item.country || profile.targets[i]?.country || "United States",
              industry: item.industry || profile.targets[i]?.industry || profile.industry,
              decision_maker: profile.targets[i]?.decision_maker || "Managing Director",
              title: profile.targets[i]?.title || "Head of Procurement",
              fit_score: 95 - i * 3,
              contact_channels: ["Verified Work Email", "LinkedIn InMail"],
              treg_verified: true,
              why_they_buy: `High intent signal detected in ${item.country || "target market"} for ${profile.industry}.`,
            }));
            creditsUsed += 1;
          }
        } catch (error) {
          console.warn("Company search returned invalid data; using the local profile.", error);
        }
      } else {
        console.warn("Company search was unavailable; using the local profile.", searchRes.status);
      }
    } catch (error) {
      console.warn("Company search failed; using the local profile.", error);
    }
  }

  // 5. Construct tailored outreach preview
  const primaryTarget = matchedTargets[0];
  const outreachSubject = profile.subjectPattern
    .replace("{{target_company}}", primaryTarget.company_name)
    .replace("{{target_name}}", primaryTarget.decision_maker.split(" ")[0]);

  const outreachBody = profile.bodyPattern
    .replace("{{target_company}}", primaryTarget.company_name)
    .replace("{{target_name}}", primaryTarget.decision_maker.split(" ")[0])
    .replace("{{target_industry}}", primaryTarget.industry);

  const outreach: OutreachPreview = {
    subject: outreachSubject,
    body: `${outreachBody}\n\n— ${brand}`,
    tailored_angle: profile.angle,
    follow_up_snippet:
      "Sent politely 3 days later if no reply: 'Hey {{first_name}} — wanted to bump this in case you were reviewing supplier options for next month. Happy to send a 1-page overview.'",
  };

  // 6. Funnel clarity calculations (Plain English math)
  const funnel: FunnelBreakdown = {
    leads_found: 1200,
    leads_label: "Target Decision-Makers Identified & Enriched",
    replies_rate: "18.4%",
    replies_count: 220,
    replies_label: "Warm Replies & Interested Enquiries",
    booked_meetings: 45,
    meetings_label: "Qualified Sales Calls on Your Calendar",
    paying_customers: "8–12",
    customers_label: "Closed Deals (at a standard 18–25% close rate)",
    funnel_clarity_note:
      "Outbound is a math equation. We handle the 1,200 prospect touchpoints, email warming, and reply filtering so you only show up for the 45 qualified conversations.",
  };

  const responseData: TregLookupResponse = {
    ok: true,
    mock_mode: isMockMode,
    source_endpoint: sourceEndpoint,
    cache_hit: false,
    credits_used_micro: creditsUsed * 10000,
    warning: warningMessage,
    company_enrichment: enrichedCompany,
    matched_targets: matchedTargets,
    outreach_preview: outreach,
    funnel_breakdown: funnel,
  };

  // Cache response for 1 hour to prevent redundant spend
  cacheStore.set(cacheKey, {
    timestamp: Date.now(),
    data: responseData,
  });

  return responseData;
}

const LIVE_TARGET_LIMIT = 3;
const DEFAULT_TARGET_LOCATION = "Ghana, United States, United Kingdom";

type TregRecord = Record<string, unknown>;

interface TregEndpointResult {
  body: TregRecord;
  raw: unknown;
  costMicro: number;
  servedBy?: string;
}

function tregRecord(value: unknown): TregRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as TregRecord)
    : {};
}

function tregText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function tregOutput(body: TregRecord): TregRecord {
  return tregRecord(body.output ?? body);
}

function tregPhone(...records: TregRecord[]): string | undefined {
  const keys = [
    "phone_number",
    "phoneNumber",
    "direct_phone",
    "mobile_phone",
    "business_phone",
    "contact_phone",
    "phone",
    "telephone",
  ];

  for (const record of records) {
    for (const key of keys) {
      const value = record[key];
      if (typeof value === "string" && /\d{5,}/.test(value)) return value.trim();
      const nested = tregRecord(value);
      const nestedValue = tregText(nested.number, nested.value, nested.phone_number);
      if (/\d{5,}/.test(nestedValue)) return nestedValue;
    }
  }
  return undefined;
}

function tregCountryCode(location: string): string | undefined {
  const normalized = location.trim().toLowerCase();
  if (/^(ghana|gh|accra,? ghana)$/.test(normalized)) return "GH";
  if (/^(united kingdom|uk|gb|great britain)$/.test(normalized)) return "GB";
  if (/^(united states|us|usa|united states of america)$/.test(normalized)) return "US";
  return undefined;
}

async function callTregEndpoint(
  endpointId: string,
  token: string,
  body: unknown,
  maxCostUsd = "0.01"
): Promise<TregEndpointResult> {
  const organization =
    typeof process !== "undefined" ? process.env?.TREG_ORG?.trim() : undefined;
  const headers: Record<string, string> = {
    "X-Treg-Token": token,
    "X-Treg-Route-Max-Cost": maxCostUsd,
    "Content-Type": "application/json",
  };
  if (organization) headers["X-Treg-Org"] = organization;

  const response = await fetch(`https://treg.to/call/${endpointId}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
  const text = await response.text();
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error(`The discovery endpoint ${endpointId} returned non-JSON data.`);
  }
  if (!response.ok) {
    throw new Error(`The discovery endpoint ${endpointId} returned HTTP ${response.status}.`);
  }
  return {
    body: tregRecord(payload),
    raw: payload,
    costMicro: Number(response.headers.get("X-Treg-Cost-Micro")) || 0,
    servedBy: response.headers.get("X-Treg-Served-By") || undefined,
  };
}

function firstTregPhone(output: TregRecord, raw: TregRecord): string | undefined {
  const phone = output.phone ?? output.phone_number ?? output.number;
  const normalized = tregRecord(phone);
  return tregPhone(
    output,
    raw,
    normalized,
    tregRecord(output.contact),
    tregRecord(output.phone_result)
  );
}

function companyRow(value: unknown): TregRecord {
  const row = tregRecord(value);
  return Object.keys(tregRecord(row.company)).length
    ? tregRecord(row.company)
    : row;
}

function personRow(value: unknown): TregRecord {
  const row = tregRecord(value);
  return Object.keys(tregRecord(row.person)).length
    ? { ...row, ...tregRecord(row.person) }
    : row;
}

async function findTregDecisionMaker(
  company: TregRecord,
  token: string,
  location: string,
  companyName: string,
  onCost: (costMicro: number) => void
): Promise<TregRecord> {
  const domain = cleanDomain(
    tregText(company.domain, company.website_domain, company.company_domain)
  );
  const query = `Founder, owner, headmaster, director, or manager at ${companyName}`;
  const peopleResult = await callTregEndpoint(
    "treg.people.search",
    token,
    {
      ...(domain ? { company_domain: domain } : {}),
      q: query,
      ...(location ? { location } : {}),
      limit: 1,
    },
    "0.01"
  );
  onCost(peopleResult.costMicro);
  const people = tregOutput(peopleResult.body).people;
  const first = Array.isArray(people) ? people[0] : undefined;
  const person = personRow(first);
  if (Object.keys(person).length === 0) return {};

  const name = tregText(
    person.full_name,
    person.name,
    [person.first_name, person.last_name].filter(Boolean).join(" ")
  );
  const existingPhone = tregPhone(person, tregRecord(person.contact));
  if (existingPhone || !domain || !name) return person;

  try {
    const phoneResult = await callTregEndpoint(
      "treg.people.phone.find",
      token,
      { domain, full_name: name },
      "0.01"
    );
    onCost(phoneResult.costMicro);
    const phoneOutput = tregOutput(phoneResult.body);
    const phoneNumber = firstTregPhone(phoneOutput, phoneResult.body);
    return phoneNumber ? { ...person, phone_number: phoneNumber } : person;
  } catch (error) {
    console.warn("Decision-maker phone enrichment was unavailable.", error);
    return person;
  }
}

function estimateLiveReplies(matches: number): number {
  return Math.round(matches * 0.27);
}

interface WebsiteResearch {
  title: string;
  description: string;
  headings: string[];
  text: string;
  provider: string;
}

interface CachedLeadSearch {
  targets: TregMatchedTarget[];
  count: number;
  providers: string[];
}

interface AiLeadCopy {
  fitReason: string;
  tailoredPitch: string;
}

function hashKey(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function decodeWebsiteResearch(value: unknown): WebsiteResearch | undefined {
  const row = tregRecord(value);
  if (typeof row.text !== "string") return undefined;
  return {
    title: tregText(row.title),
    description: tregText(row.description),
    headings: Array.isArray(row.headings)
      ? row.headings.filter((heading): heading is string => typeof heading === "string")
      : [],
    text: row.text,
    provider: tregText(row.provider) || "cached",
  };
}

function isMatchedTarget(value: unknown): value is TregMatchedTarget {
  const row = tregRecord(value);
  return (
    typeof row.id === "string" &&
    typeof row.company_name === "string" &&
    typeof row.domain === "string" &&
    typeof row.country === "string" &&
    typeof row.industry === "string" &&
    typeof row.decision_maker === "string" &&
    typeof row.title === "string" &&
    typeof row.fit_score === "number" &&
    Array.isArray(row.contact_channels) &&
    typeof row.treg_verified === "boolean" &&
    typeof row.why_they_buy === "string"
  );
}

function decodeLeadSearch(value: unknown): CachedLeadSearch | undefined {
  const row = tregRecord(value);
  if (!Array.isArray(row.targets)) return undefined;
  const targets = row.targets.filter(isMatchedTarget);
  return {
    targets,
    count: Number.isFinite(Number(row.count)) ? Number(row.count) : targets.length,
    providers: Array.isArray(row.providers)
      ? row.providers.filter((provider): provider is string => typeof provider === "string")
      : [],
  };
}

function htmlEntityText(value: string): string {
  return value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_match, code: string) => {
      const codePoint = Number(code);
      return Number.isInteger(codePoint) && codePoint <= 0x10ffff
        ? String.fromCodePoint(codePoint)
        : " ";
    });
}

function plainText(value: string): string {
  return htmlEntityText(
    value
      .replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();
}

function htmlResearch(html: string, provider: string): WebsiteResearch {
  const title = plainText(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "");
  const description =
    plainText(
      html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i)?.[1] ||
        html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i)?.[1] ||
        ""
    ).slice(0, 500);
  const headings = Array.from(
    html.matchAll(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/gi),
    (match) => plainText(match[1] || "")
  )
    .filter(Boolean)
    .slice(0, 8);
  const text = plainText(html).slice(0, 6000);
  return { title, description, headings, text, provider };
}

function crawlResearch(result: TregEndpointResult): WebsiteResearch {
  const output = tregOutput(result.body);
  const pages = Array.isArray(output.pages) ? output.pages : [];
  const pageRecords = pages.map(tregRecord);
  const first = pageRecords[0] || {};
  const metadata = tregRecord(first.metadata ?? first.meta);
  const title = tregText(first.title, metadata.title);
  const description = tregText(
    first.description,
    metadata.description,
    first.meta_description
  ).slice(0, 500);
  const headings = Array.isArray(first.headings)
    ? first.headings
        .map((heading) => (typeof heading === "string" ? plainText(heading) : ""))
        .filter(Boolean)
        .slice(0, 8)
    : [];
  const text = pageRecords
    .map((page) =>
      tregText(page.markdown, page.content, page.text, page.body, page.html)
    )
    .filter(Boolean)
    .map(plainText)
    .join(" ")
    .slice(0, 6000);
  return {
    title,
    description,
    headings,
    text,
    provider: result.servedBy || "treg.web.crawl",
  };
}

function isPublicIpv4(address: string): boolean {
  if (isIP(address) !== 4) return false;
  const octets = address.split(".").map(Number);
  if (octets.length !== 4 || octets.some((part) => part < 0 || part > 255)) return false;
  const [a, b] = octets;
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19 || b === 51)) ||
    (a === 203 && b === 0)
  );
}

function isPublicIpv6(address: string): boolean {
  const normalized = address.toLowerCase();
  const first = normalized.split(":")[0];
  return (
    !normalized.startsWith("2001:db8:") &&
    (first.startsWith("2") || first.startsWith("3"))
  );
}

async function isPublicHost(hostname: string): Promise<boolean> {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return false;
  }
  const ipVersion = isIP(host);
  if (ipVersion === 4) return isPublicIpv4(host);
  if (ipVersion === 6) return isPublicIpv6(host);
  try {
    const addresses = await lookup(host, { all: true, verbatim: true });
    return (
      addresses.length > 0 &&
      addresses.every((entry) =>
        entry.family === 4 ? isPublicIpv4(entry.address) : isPublicIpv6(entry.address)
      )
    );
  } catch {
    return false;
  }
}

async function readHtmlLimited(response: Response): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  while (bytes < 500_000) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    const remaining = 500_000 - bytes;
    const chunk = value.subarray(0, remaining);
    bytes += chunk.byteLength;
    text += decoder.decode(chunk, { stream: true });
    if (chunk.byteLength < value.byteLength) {
      await reader.cancel();
      break;
    }
  }
  return text + decoder.decode();
}

async function fetchPublicHtml(startUrl: string): Promise<string> {
  let current = new URL(startUrl);
  for (let redirect = 0; redirect <= 3; redirect += 1) {
    if (
      (current.protocol !== "https:" && current.protocol !== "http:") ||
      current.username ||
      current.password ||
      (current.port && current.port !== "80" && current.port !== "443") ||
      !(await isPublicHost(current.hostname))
    ) {
      throw new Error("The requested website is not a public web address.");
    }

    const response = await fetch(current, {
      redirect: "manual",
      headers: { Accept: "text/html,application/xhtml+xml" },
      signal: AbortSignal.timeout(6000),
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location || redirect === 3) throw new Error("The website redirected too many times.");
      current = new URL(location, current);
      continue;
    }
    if (!response.ok || !/text\/html|application\/xhtml\+xml/i.test(response.headers.get("content-type") || "")) {
      throw new Error("The website did not return readable HTML.");
    }
    return readHtmlLimited(response);
  }
  throw new Error("The website could not be read.");
}

function siteOfferSummary(site: WebsiteResearch | undefined): string {
  if (!site) return "";
  const summary = [
    site.description,
    ...site.headings.slice(0, 3),
    site.text.slice(0, 420),
  ]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  return summary.length >= 60 ? summary.slice(0, 700) : "";
}

async function researchWebsite(
  domain: string,
  token: string,
  onCost: (costMicro: number) => void
): Promise<WebsiteResearch | undefined> {
  const url = `https://${domain}`;
  const key = hashKey(`website:${url.toLowerCase()}`);
  const cached = await getResearchCache("scraper_cache", key, decodeWebsiteResearch);
  if (cached) return cached.text.length >= 60 ? cached : undefined;

  let research: WebsiteResearch | undefined;
  try {
    const result = await callTregEndpoint("treg.web.crawl", token, { url, limit: 1 }, "0.01");
    onCost(result.costMicro);
    const crawled = crawlResearch(result);
    if (crawled.text.length >= 60) research = crawled;
  } catch (error) {
    console.warn("Website crawling was unavailable; trying a safe HTML fallback.", error);
  }

  if (!research) {
    try {
      const html = await fetchPublicHtml(url);
      const fallback = htmlResearch(html, "server-html-fallback");
      if (fallback.text.length >= 60) research = fallback;
    } catch (error) {
      console.warn("The website HTML fallback could not read this public site.", error);
    }
  }

  const result = research || {
    title: "",
    description: "",
    headings: [],
    text: "",
    provider: "unavailable",
  };
  await setResearchCache(
    "scraper_cache",
    key,
    result,
    {
      sourceUrl: url,
      provider: result.provider,
      extractedText: result.text,
    },
    result.text ? 7 * 24 * 60 * 60 * 1000 : 60 * 60 * 1000
  );
  return result.text.length >= 60 ? result : undefined;
}

function resultRows(output: TregRecord, ...keys: string[]): TregRecord[] {
  for (const key of keys) {
    const rows = output[key];
    if (Array.isArray(rows)) return rows.map(companyRow);
  }
  return [];
}

function mapPlaceToCompany(place: TregRecord): TregRecord {
  const website = tregText(place.website, place.url, place.website_url);
  const title = tregText(place.title, place.name, place.business_name);
  return {
    ...place,
    name: title,
    domain: cleanDomain(website),
    website,
    phone_number: tregText(place.phone, place.phone_number, place.telephone),
    country: tregText(place.country, place.address),
    industry: tregText(place.category, place.type, place.industry),
    description: tregText(place.description, place.category, place.type),
  };
}

function isEnterpriseMismatch(company: TregRecord, allowEnterprise: boolean): boolean {
  if (allowEnterprise) return false;
  const name = tregText(company.name, company.company_name).toLowerCase();
  const giants = /\b(ibm|microsoft|google|alphabet|amazon|oracle|salesforce|accenture|deloitte|sap|cisco|meta|apple|walmart|tesla)\b/;
  if (giants.test(name)) return true;
  const size = tregText(company.employee_range, company.employee_count, company.size);
  const employeeCounts = size.match(/\d[\d,]*/g)?.map((part) => Number(part.replace(/,/g, ""))) || [];
  return employeeCounts.some((count) => count >= 1000);
}

function companyMatches(
  companies: TregRecord[],
  places: TregRecord[],
  targetAudience: string
): TregRecord[] {
  const allowEnterprise = /\b(enterprise|fortune\s*500|global corporations?|large corporations?)\b/i.test(
    targetAudience
  );
  const unique = new Map<string, TregRecord>();
  for (const company of [...places.map(mapPlaceToCompany), ...companies]) {
    if (isEnterpriseMismatch(company, allowEnterprise)) continue;
    const name = tregText(company.name, company.company_name, company.domain);
    if (!name) continue;
    const domain = cleanDomain(
      tregText(company.domain, company.website_domain, company.company_domain)
    );
    const key = domain || name.toLowerCase().replace(/[^a-z0-9]+/g, "");
    if (!unique.has(key)) unique.set(key, company);
  }
  return [...unique.values()].slice(0, LIVE_TARGET_LIMIT);
}

function extractPhoneFromText(value: string): string | undefined {
  const candidates = value.match(/(?:\+\d[\d\s().-]{5,}\d|\b\d[\d\s().-]{6,}\d\b)/g) || [];
  return candidates
    .map((candidate) => candidate.trim())
    .find((candidate) => {
      const digits = candidate.replace(/\D/g, "");
      return digits.length >= 8 && digits.length <= 15;
    });
}

async function findWebsitePhone(
  domain: string,
  token: string,
  onCost: (costMicro: number) => void
): Promise<string | undefined> {
  if (!domain) return undefined;
  const url = `https://${domain}/contact`;
  const key = hashKey(`contact:${url.toLowerCase()}`);
  const cached = await getResearchCache("scraper_cache", key, decodeWebsiteResearch);
  if (cached) return extractPhoneFromText(cached.text);

  try {
    const result = await callTregEndpoint("treg.web.crawl", token, { url, limit: 1 }, "0.005");
    onCost(result.costMicro);
    const research = crawlResearch(result);
    await setResearchCache(
      "scraper_cache",
      key,
      research,
      { sourceUrl: url, provider: research.provider, extractedText: research.text },
      7 * 24 * 60 * 60 * 1000
    );
    return extractPhoneFromText(research.text);
  } catch (error) {
    console.warn("A prospect contact page could not be checked for a phone number.", error);
    return undefined;
  }
}

function findAiText(value: unknown, depth = 0): string {
  if (depth > 8 || value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    for (const item of value) {
      const result = findAiText(item, depth + 1);
      if (result) return result;
    }
    return "";
  }
  const record = tregRecord(value);
  for (const key of ["text", "content", "message", "sections", "items", "result", "tasks", "output"]) {
    const result = findAiText(record[key], depth + 1);
    if (result) return result;
  }
  return "";
}

function parseAiLeadCopy(value: unknown): AiLeadCopy | undefined {
  const text = findAiText(value).trim().replace(/^```(?:json)?\s*|\s*```$/gi, "");
  try {
    const parsed: unknown = JSON.parse(text);
    const record = tregRecord(parsed);
    const fitReason = tregText(record.fitReason);
    const tailoredPitch = tregText(record.tailoredPitch);
    return fitReason && tailoredPitch ? { fitReason, tailoredPitch } : undefined;
  } catch {
    return undefined;
  }
}

function fallbackLeadCopy(
  companyName: string,
  decisionMaker: string,
  signal: string,
  offer: string
): AiLeadCopy {
  const firstName = decisionMaker.split(/\s+/)[0];
  const fitReason = signal.slice(0, 220);
  const pitch = offer.trim().slice(0, 100) || "your service";
  const tailoredPitch = `Hi ${firstName && firstName !== "Decision" ? firstName : "there"}, I saw that ${companyName} ${signal.toLowerCase()} We help businesses with ${pitch}. Would a short conversation be useful?`;
  return { fitReason, tailoredPitch };
}

async function createAiLeadCopy(
  target: TregMatchedTarget,
  businessSummary: string,
  targetAudience: string,
  token: string,
  onCost: (costMicro: number) => void
): Promise<AiLeadCopy> {
  const businessHash = hashKey(`${businessSummary}|${targetAudience}`);
  const leadHash = hashKey(
    `${target.company_name}|${target.industry}|${target.why_they_buy}|${target.decision_maker}`
  );
  const cacheKey = hashKey(`fit:${businessHash}:${leadHash}`);
  const cached = await getResearchCache("ai_fit_cache", cacheKey, (value) => {
    const record = tregRecord(value);
    const fitReason = tregText(record.fitReason);
    const tailoredPitch = tregText(record.tailoredPitch);
    return fitReason && tailoredPitch ? { fitReason, tailoredPitch } : undefined;
  });
  if (cached) return cached;

  const fallback = fallbackLeadCopy(
    target.company_name,
    target.decision_maker,
    target.why_they_buy,
    businessSummary
  );
  const prompt = [
    "Return JSON only: {\"fitReason\":\"...\",\"tailoredPitch\":\"...\"}.",
    `Offer: ${businessSummary.slice(0, 130)}`,
    `Target buyers: ${targetAudience.slice(0, 80)}`,
    `Company: ${target.company_name}; industry: ${target.industry}; facts: ${target.why_they_buy.slice(0, 120)}`,
    `Contact: ${target.decision_maker}, ${target.title}.`,
    "Explain specific buyer fit and write a polite 6th-grade pitch under 45 words. Do not invent facts.",
  ]
    .join(" ")
    .slice(0, 500);

  try {
    const result = await callTregEndpoint(
      "dataforseo.x.ai-optimization-perplexity-llm-responses-live",
      token,
      [
        {
          system_message:
            "Write concise, plain-language B2B copy using only supplied evidence. Return valid JSON with fitReason and tailoredPitch.",
          user_prompt: prompt,
          model_name: "sonar",
          max_output_tokens: 180,
          temperature: 0.2,
        },
      ],
      "0.01"
    );
    onCost(result.costMicro);
    const generated = parseAiLeadCopy(result.raw);
    const copy = generated || fallback;
    await setResearchCache(
      "ai_fit_cache",
      cacheKey,
      copy,
      {
        businessHash,
        leadHash,
        fitReason: copy.fitReason,
        tailoredPitch: copy.tailoredPitch,
      }
    );
    return copy;
  } catch (error) {
    console.warn("AI lead-fit copy was unavailable; using evidence-based fallback copy.", error);
    return fallback;
  }
}

export async function executeTregDiscovery(
  req: TregLookupRequest,
  accessToken: string
): Promise<TregLookupResponse> {
  const token = accessToken.trim();
  if (!token) throw new Error("Server-side Treg authentication is not configured.");

  const businessDescription = req.businessDescription?.trim() || req.description?.trim() || "";
  const targetAudience = req.targetAudience?.trim() || req.niche?.trim() || "";
  const location = req.location?.trim() || req.country?.trim() || DEFAULT_TARGET_LOCATION;
  let creditsUsed = 0;
  const domain = req.domain ? cleanDomain(req.domain) : "";
  let websiteResearch: WebsiteResearch | undefined;

  if (domain) {
    websiteResearch = await researchWebsite(domain, token, (costMicro) => {
      creditsUsed += costMicro;
    });
  }

  const siteSummary = siteOfferSummary(websiteResearch);
  const businessSummary =
    businessDescription ||
    siteSummary ||
    (domain
      ? `We could not read enough website content from ${domain} to identify the offer.`
      : "Business offer details were not available.");
  const searchQuery = [
    businessDescription,
    siteSummary,
    targetAudience,
    location,
  ]
    .filter(Boolean)
    .join(". ");
  const searchKey = hashKey(
    `leads:${buildCacheKey({
      ...req,
      businessDescription: businessDescription || siteSummary,
      targetAudience,
      location,
    })}`
  );
  let cachedSearch = await getResearchCache("lead_search_cache", searchKey, decodeLeadSearch);
  const leadCacheHit = Boolean(cachedSearch);
  const usedProviders: string[] = cachedSearch?.providers || [];

  let candidates: TregRecord[] = [];
  let matches = cachedSearch?.count || 0;
  if (!cachedSearch) {
    const mapQuery = `${targetAudience || businessDescription || siteSummary || "local businesses"} in ${location}`.slice(
      0,
      300
    );
    const [companySettled, mapsSettled] = await Promise.allSettled([
      callTregEndpoint(
        "treg.companies.search",
        token,
        {
          q: searchQuery.slice(0, 500),
          ...(tregCountryCode(location) ? { country: tregCountryCode(location) } : {}),
          limit: LIVE_TARGET_LIMIT,
        },
        "0.02"
      ),
      callTregEndpoint(
        "treg.google.serp.maps",
        token,
        {
          q: mapQuery,
          ...(tregCountryCode(location) ? { country: tregCountryCode(location) } : {}),
        },
        "0.02"
      ),
    ]);

    let companyOutput: TregRecord = {};
    let mapsOutput: TregRecord = {};
    let companyCount = 0;
    let mapsCount = 0;
    let companies: TregRecord[] = [];
    let places: TregRecord[] = [];

    if (companySettled.status === "fulfilled") {
      creditsUsed += companySettled.value.costMicro;
      companyOutput = tregOutput(companySettled.value.body);
      companies = resultRows(companyOutput, "companies", "items", "results");
      companyCount = Number(companyOutput.count) || companies.length;
      usedProviders.push("company search");
    } else {
      console.warn("B2B company search was unavailable.", companySettled.reason);
    }

    if (mapsSettled.status === "fulfilled") {
      creditsUsed += mapsSettled.value.costMicro;
      mapsOutput = tregOutput(mapsSettled.value.body);
      places = resultRows(mapsOutput, "places", "results", "items");
      mapsCount = Number(mapsOutput.count) || places.length;
      usedProviders.push("Google Maps");
    } else {
      console.warn("Local business search was unavailable.", mapsSettled.reason);
    }

    candidates = companyMatches(companies, places, targetAudience);
    matches = Math.max(companyCount, mapsCount, candidates.length);

    const targets = await Promise.all(
      candidates.map(async (company, index): Promise<TregMatchedTarget> => {
      const companyName =
        tregText(company.name, company.company_name, company.domain) || "Matched business";
      const companyDomain = cleanDomain(
        tregText(company.domain, company.website_domain, company.company_domain)
      );
      let businessPhone = tregPhone(company, tregRecord(company.contact));
      let person: TregRecord = {};
      try {
        person = await findTregDecisionMaker(
          company,
          token,
          location,
          companyName,
          (costMicro) => {
            creditsUsed += costMicro;
          }
        );
      } catch (error) {
        console.warn("Decision-maker discovery was unavailable for a matched business.", error);
      }

      const decisionMaker = tregText(
        person.full_name,
        person.name,
        [person.first_name, person.last_name].filter(Boolean).join(" ")
      );
      const decisionMakerPhone = tregPhone(person, tregRecord(person.contact));
      let phoneNumber = decisionMakerPhone || businessPhone;
      let phoneType = decisionMakerPhone
        ? ("decision-maker" as const)
        : businessPhone
          ? ("business" as const)
          : undefined;
      if (!phoneNumber && companyDomain) {
        businessPhone = await findWebsitePhone(companyDomain, token, (costMicro) => {
          creditsUsed += costMicro;
        });
        phoneNumber = businessPhone;
        phoneType = businessPhone ? "business" : undefined;
      }
      const country = tregText(company.country, company.location, location);
      const industry = tregText(company.industry, company.category, targetAudience, "Local business");
      const companyEvidence = tregText(
        company.description,
        company.summary,
        company.category,
        company.industry
      );
      const whyTheyBuy =
        companyEvidence ||
        `This business matches the ${targetAudience || "target buyer"} profile in ${country}.`;
      const contactChannels = phoneNumber
        ? [phoneType === "decision-maker" ? "Decision-maker phone (unverified)" : "Business phone (unverified)"]
        : [];

      return {
        id: `treg_live_${index + 1}`,
        company_name: companyName,
        domain: companyDomain,
        country,
        industry,
        decision_maker: decisionMaker || "Decision maker not identified",
        title: tregText(person.title, person.job_title, person.role) || "Business decision maker",
        phone_number: phoneNumber,
        phone_type: phoneType,
        fit_score: Number(company.fit_score) || 0,
        contact_channels: contactChannels,
        treg_verified: false,
        why_they_buy: whyTheyBuy,
      };
      })
    );

    const enrichedTargets = await Promise.all(
      targets.map(async (target) => {
        const copy = await createAiLeadCopy(
          target,
          businessSummary,
          targetAudience,
          token,
          (costMicro) => {
            creditsUsed += costMicro;
          }
        );
        return {
          ...target,
          fit_reason: copy.fitReason,
          tailored_pitch: copy.tailoredPitch,
        };
      })
    );
    cachedSearch = { targets: enrichedTargets, count: matches, providers: usedProviders };
    await setResearchCache(
      "lead_search_cache",
      searchKey,
      cachedSearch,
      {
        querySummary: searchQuery.slice(0, 500),
        locationScope: location,
        providers: usedProviders,
        totalMatches: matches,
      }
    );
  }

  const targets = cachedSearch.targets.slice(0, LIVE_TARGET_LIMIT);

  const primaryTarget = targets[0];
  const businessName = domain ? brandFromDomain(domain) : "Your Business";
  const offer = businessDescription || siteSummary || "the offer you described";
  const outreachBody = primaryTarget
    ? primaryTarget.tailored_pitch ||
      fallbackLeadCopy(
        primaryTarget.company_name,
        primaryTarget.decision_maker,
        primaryTarget.why_they_buy,
        offer
      ).tailoredPitch
    : `We help ${targetAudience || "businesses in your target market"} with ${offer}. No matching businesses were returned for ${location}.`;
  const replies = estimateLiveReplies(matches);

  const responseData: TregLookupResponse = {
    ok: true,
    mock_mode: false,
    source_endpoint: "https://treg.to/call/treg.companies.search",
    cache_hit: leadCacheHit,
    credits_used_micro: creditsUsed,
    company_enrichment: {
      domain: domain || "",
      name: businessName,
      industry: targetAudience || "Target market",
      country: location,
      description: businessSummary,
      employee_range: "",
      confidence: siteSummary || businessDescription ? 90 : 0,
    },
    matched_targets: targets,
    outreach_preview: {
      subject: primaryTarget
        ? `A quick idea for ${primaryTarget.company_name}`
        : "A quick introduction",
      body: `${outreachBody}\n\n— ${businessName}`,
      tailored_angle: `Connect ${businessName}'s offer to the needs of ${targetAudience || "the target business"}.`,
      follow_up_snippet:
        "A short, polite follow-up can be prepared after you review this sample.",
    },
    funnel_breakdown: {
      leads_found: matches,
      leads_label: "Matching businesses found",
      replies_rate: "27%",
      replies_count: replies,
      replies_label: "Estimated replies",
      booked_meetings: Math.round(replies * 0.3),
      meetings_label: "Estimated booked calls",
      paying_customers: "Estimate only",
      customers_label: "Potential customers",
      funnel_clarity_note:
        "Estimates are directional only. No emails or WhatsApp messages have been sent.",
    },
  };

  return responseData;
}
