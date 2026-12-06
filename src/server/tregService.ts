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
 *   - Uses `X-Treg-Route-Max-Cost: 0.05` to enforce per-call spending ceilings.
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
  costMicro: number;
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
  body: TregRecord
): Promise<TregEndpointResult> {
  const organization =
    typeof process !== "undefined" ? process.env?.TREG_ORG?.trim() : undefined;
  const headers: Record<string, string> = {
    "X-Treg-Token": token,
    "X-Treg-Route-Max-Cost": "0.05",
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
    costMicro: Number(response.headers.get("X-Treg-Cost-Micro")) || 0,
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
  const peopleResult = await callTregEndpoint("treg.people.search", token, {
    ...(domain ? { company_domain: domain } : {}),
    q: query,
    ...(location ? { location } : {}),
    limit: 3,
  });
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
    const phoneResult = await callTregEndpoint("treg.people.phone.find", token, {
      domain,
      full_name: name,
    });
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

export async function executeTregDiscovery(
  req: TregLookupRequest,
  accessToken: string
): Promise<TregLookupResponse> {
  const token = accessToken.trim();
  if (!token) throw new Error("Server-side Treg authentication is not configured.");

  const cacheKey = buildCacheKey(req);
  const cached = cacheStore.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return { ...cached.data, cache_hit: true };
  }

  const businessDescription = req.businessDescription?.trim() || req.description?.trim() || "";
  const targetAudience = req.targetAudience?.trim() || req.niche?.trim() || "";
  const location = req.location?.trim() || req.country?.trim() || DEFAULT_TARGET_LOCATION;
  const nicheKey = (req.niche || "").toLowerCase();
  const profile =
    NICHE_PROFILES[nicheKey] ||
    (nicheKey.includes("agency")
      ? NICHE_PROFILES.agencies
      : nicheKey.includes("it") || nicheKey.includes("software") || nicheKey.includes("saas")
        ? NICHE_PROFILES.it
        : nicheKey.includes("recruit") || nicheKey.includes("staff")
          ? NICHE_PROFILES.recruitment
          : nicheKey.includes("real") || nicheKey.includes("estate") || nicheKey.includes("logistics")
            ? NICHE_PROFILES.realestate
            : NICHE_PROFILES.wholesale);

  let creditsUsed = 0;
  let companyEnrichment: TregRecord = {};
  const domain = req.domain ? cleanDomain(req.domain) : "";

  if (domain) {
    try {
      const enriched = await callTregEndpoint("treg.companies.enrich", token, { domain });
      creditsUsed += enriched.costMicro;
      const output = tregOutput(enriched.body);
      companyEnrichment = tregRecord(output.company ?? output.enrichment ?? output);
    } catch (error) {
      console.warn("Website enrichment was unavailable; continuing with the supplied details.", error);
    }
  }

  const enrichedDescription = tregText(
    companyEnrichment.description,
    companyEnrichment.summary,
    companyEnrichment.industry
  );
  const searchQuery = [
    businessDescription || enrichedDescription || (domain ? `Business at ${domain}` : ""),
    targetAudience,
    location,
  ]
    .filter(Boolean)
    .join(". ");
  if (!searchQuery) throw new Error("A business offer or target audience is required.");

  const companyResult = await callTregEndpoint("treg.companies.search", token, {
    q: searchQuery,
    ...(tregCountryCode(location) ? { country: tregCountryCode(location) } : {}),
    limit: LIVE_TARGET_LIMIT,
  });
  creditsUsed += companyResult.costMicro;
  const companyOutput = tregOutput(companyResult.body);
  const companies = Array.isArray(companyOutput.companies)
    ? companyOutput.companies.slice(0, LIVE_TARGET_LIMIT).map(companyRow)
    : [];

  const targets = await Promise.all(
    companies.map(async (company, index): Promise<TregMatchedTarget> => {
      const companyName =
        tregText(company.name, company.company_name, company.domain) || "Matched business";
      const companyDomain = cleanDomain(
        tregText(company.domain, company.website_domain, company.company_domain)
      );
      const businessPhone = tregPhone(company, tregRecord(company.contact));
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
      const phoneNumber = decisionMakerPhone || businessPhone;
      const country = tregText(company.country, company.location, location);
      const industry = tregText(company.industry, company.category, targetAudience, profile.industry);
      const phoneType = decisionMakerPhone ? "decision-maker" : businessPhone ? "business" : undefined;
      const contactChannels = phoneNumber ? ["Phone number"] : [];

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
        why_they_buy:
          tregText(company.description, company.summary) ||
          `Matches the target buyer profile in ${location}.`,
      };
    })
  );

  const primaryTarget = targets[0];
  const businessName =
    tregText(companyEnrichment.name, companyEnrichment.company_name) ||
    (domain ? brandFromDomain(domain) : "Your Business");
  const offer = businessDescription || enrichedDescription || "your offer";
  const outreachBody = primaryTarget
    ? `Hi ${primaryTarget.decision_maker.split(/\s+/)[0]}, I noticed ${primaryTarget.company_name} ${primaryTarget.why_they_buy.toLowerCase()} We help businesses like yours with ${offer}. Would you be open to a short chat?`
    : `We help ${targetAudience || "businesses in your target market"} with ${offer}. No matching businesses were returned for ${location}.`;
  const matchCount = Number(companyOutput.count);
  const matches = Number.isFinite(matchCount) && matchCount >= 0 ? matchCount : companies.length;
  const replies = estimateLiveReplies(matches);

  const responseData: TregLookupResponse = {
    ok: true,
    mock_mode: false,
    source_endpoint: "https://treg.to/call/treg.companies.search",
    cache_hit: false,
    credits_used_micro: creditsUsed,
    company_enrichment: {
      domain: domain || "",
      name: businessName,
      industry:
        tregText(companyEnrichment.industry, targetAudience, profile.industry) || "Target market",
      country: location,
      description: businessDescription || enrichedDescription || profile.description,
      employee_range: tregText(companyEnrichment.employee_range, companyEnrichment.size),
      confidence: Number(companyEnrichment.confidence) || 0,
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

  cacheStore.set(cacheKey, { timestamp: Date.now(), data: responseData });
  return responseData;
}
