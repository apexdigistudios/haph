import { createMockPipelineResult } from "../../lib/mockPipeline.js";
import { BRAND_CONFIG } from "../../config/brand.js";
import { isIP } from "node:net";
import {
  cleanDomain,
  executeTregDiscovery,
  type TregLookupResponse,
} from "../tregService.js";
import type {
  PipelineRequest,
  PipelineResult,
  PipelineStatusContext,
  SampleLead,
} from "./types.js";

const EXPLEE_API = "https://api.explee.com/public/api/v1";
const UPSTREAM_TIMEOUT_MS = 12_000;
const DELIVERY_NOTE =
  "These are sample previews only. No emails or WhatsApp messages have been sent.";
const DEFAULT_TARGET_LOCATION = "Ghana, United States, United Kingdom";
const MAX_EXPLEE_CONTACTS = 5;

export class PipelineError extends Error {
  constructor(
    message: string,
    readonly statusCode: number
  ) {
    super(message);
    this.name = "PipelineError";
  }
}

function getEnvironment(name: string): string {
  return typeof process === "undefined" ? "" : (process.env[name] || "").trim();
}

function cleanText(value: unknown, field: string, limit: number): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") {
    throw new PipelineError(`Invalid ${field}.`, 400);
  }

  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  if (!cleaned) return undefined;
  if (cleaned.length > limit) {
    throw new PipelineError(`${field} is too long.`, 400);
  }
  return cleaned;
}

export function parsePipelineRequest(value: unknown): PipelineRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new PipelineError("A sample request is required.", 400);
  }

  const input = value as Record<string, unknown>;
  const rawDomain = cleanText(input.domain ?? input.websiteUrl, "website", 253);
  const domain = rawDomain ? cleanDomain(rawDomain) : undefined;
  if (
    domain &&
    (!domain.includes(".") ||
      !/^[a-z0-9.-]+$/i.test(domain) ||
      isIP(domain) !== 0 ||
      domain === "localhost" ||
      /\.(local|localhost|internal|test|invalid)$/i.test(domain))
  ) {
    throw new PipelineError("Enter a valid website address.", 400);
  }

  const businessDescription = cleanText(
    input.businessDescription ?? input.description,
    "business description",
    500
  );
  const niche = cleanText(input.niche, "target niche", 120);
  const targetAudience =
    cleanText(input.targetAudience, "target audience", 300) || niche;
  const location =
    cleanText(input.location ?? input.country, "target location", 120) ||
    DEFAULT_TARGET_LOCATION;
  const sampleSessionToken = cleanText(input.sampleSessionToken, "sample session", 64);
  if (
    sampleSessionToken &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      sampleSessionToken
    )
  ) {
    throw new PipelineError("Invalid sample session.", 400);
  }

  const request: PipelineRequest = {
    domain,
    businessDescription,
    targetAudience,
    location,
    niche,
    sampleSessionToken,
  };

  if (!request.domain && (!request.businessDescription || !request.targetAudience)) {
    throw new PipelineError(
      "Add a website, or describe your business and the buyers you want to reach.",
      400
    );
  }
  return request;
}

function businessSummary(request: PipelineRequest, fallbackDomain?: string): string {
  if (request.businessDescription) return request.businessDescription;
  const domain = request.domain || fallbackDomain;
  return domain
    ? `Reviewing the offer and services on ${domain}.`
    : "Reviewing the offer you described.";
}

function icpSummary(request: PipelineRequest): string {
  const buyers = request.targetAudience || nicheLabel(request.niche) || "businesses that fit your offer";
  const location = request.location || DEFAULT_TARGET_LOCATION;
  return `Decision makers at ${buyers} in ${location}.`;
}

function nicheLabel(niche?: string): string | undefined {
  if (!niche) return undefined;
  return BRAND_CONFIG.niches.find((item) => item.id === niche)?.label || niche;
}

function estimateReplies(matches: number): number {
  return Math.round(matches * 0.27);
}

function estimateMeetings(replies: number): number {
  return Math.round(replies * 0.3);
}

function makePitch(
  firstName: string,
  companyName: string,
  hookSignal: string,
  request: PipelineRequest
): string {
  const greeting = firstName ? `Hi ${firstName}` : "Hi there";
  const offer = (
    request.businessDescription ||
    nicheLabel(request.niche) ||
    (request.domain ? `the offer on ${request.domain}` : "the offer you described")
  ).slice(0, 100);
  return `${greeting}, I noticed ${companyName} ${hookSignal.toLowerCase()} We help businesses like yours with ${offer}. Would you be open to a short chat?`;
}

function mapTregResult(data: TregLookupResponse, request: PipelineRequest): PipelineResult {
  const leads: SampleLead[] = data.matched_targets.slice(0, MAX_EXPLEE_CONTACTS).map((target) => {
    const hookSignal =
      target.why_they_buy ||
      `Their industry matches ${request.targetAudience || nicheLabel(request.niche) || "your target market"}.`;
    const hasEmail = target.contact_channels.some((channel) => /email/i.test(channel));

    return {
      id: target.id,
      companyName: target.company_name,
      website: target.domain ? `https://${target.domain}` : undefined,
      location: target.country || request.location || DEFAULT_TARGET_LOCATION,
      decisionMaker: target.decision_maker || "Decision maker",
      role: target.title || "Decision maker",
      phoneNumber: target.phone_number,
      phoneType: target.phone_type,
      contactHint: target.phone_number
        ? "Phone number found; verify it belongs to this person before outreach."
        : hasEmail
          ? "Work email available after review"
          : "No phone number found",
      hookSignal,
      fitReason: target.fit_reason || hookSignal,
      draftPitch:
        target.tailored_pitch ||
        makePitch(
          target.decision_maker?.split(/\s+/)[0] || "",
          target.company_name,
          hookSignal,
          request
        ),
      channel: "email-ready",
    };
  });

  const matches = data.funnel_breakdown.leads_found || leads.length;
  const replies = data.funnel_breakdown.replies_count || estimateReplies(matches);

  return {
    engineUsed: "treg",
    status: "completed",
    workflowStep: 5,
    sampleSessionToken: request.sampleSessionToken,
    businessSummary: data.company_enrichment.description || businessSummary(request),
    icpSummary: icpSummary(request),
    estimatedMatches: matches,
    estimatedReplies: replies,
    estimatedMeetings: data.funnel_breakdown.booked_meetings || estimateMeetings(replies),
    leads,
    deliveryNote: DELIVERY_NOTE,
  };
}

interface ExpleeCompany {
  domain?: unknown;
  name?: unknown;
  url?: unknown;
  geo?: unknown;
  geo_city?: unknown;
  description?: unknown;
  description_website?: unknown;
  industry?: unknown;
  phone?: unknown;
  phone_number?: unknown;
  business_phone?: unknown;
}

interface ExpleeContact {
  first_name?: unknown;
  last_name?: unknown;
  title?: unknown;
  company_name?: unknown;
  company_domain?: unknown;
  email?: unknown;
  phone?: unknown;
  phone_number?: unknown;
  mobile_phone?: unknown;
}

interface ExpleeSearchResponse {
  companies?: unknown;
  meta?: { total?: unknown };
}

interface ExpleeTaskResponse {
  task_id?: unknown;
}

interface ExpleeTaskStatusResponse {
  contacts?: unknown;
  meta?: { status?: unknown; error?: unknown };
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function getString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function getPhoneNumber(...values: unknown[]): string | undefined {
  for (const value of values) {
    const phone = getString(value);
    if (/\d{5,}/.test(phone)) return phone;
  }
  return undefined;
}

function countryName(code: string): string {
  const names: Record<string, string> = {
    GH: "Ghana",
    GB: "United Kingdom",
    US: "United States",
  };
  return names[code.toUpperCase()] || code || "Location not provided";
}

function companyWebsite(company: ExpleeCompany): string | undefined {
  const url = getString(company.url);
  if (/^https?:\/\//i.test(url)) return url;

  const domain = getString(company.domain);
  return domain ? `https://${domain}` : undefined;
}

function companyLead(
  company: ExpleeCompany,
  index: number,
  request: PipelineRequest
): SampleLead {
  const name = getString(company.name) || getString(company.domain) || "Matched company";
  const hookSignal =
    getString(company.description_website) ||
    getString(company.description) ||
    `${name} matches the target profile for ${request.targetAudience || nicheLabel(request.niche) || "your offer"}; review its current site before outreach.`;
  const city = getString(company.geo_city);
  const country = countryName(getString(company.geo));
  const phoneNumber = getPhoneNumber(company.phone_number, company.phone, company.business_phone);

  return {
    id: `explee-company-${index + 1}`,
    companyName: name,
    website: companyWebsite(company),
    location: city ? `${city}, ${country}` : country,
    decisionMaker: "Decision-maker match in progress",
    role: "Decision maker",
    phoneNumber,
    phoneType: phoneNumber ? "business" : undefined,
    contactHint: phoneNumber ? "Business phone number found." : "Contact details are being checked",
    hookSignal: hookSignal.slice(0, 320),
    draftPitch: makePitch("", name, hookSignal, request),
    channel: "email-ready",
  };
}

function maskEmail(email: string): string {
  const [localPart, domain] = email.split("@");
  if (!localPart || !domain) return "Work email available after review";
  const visible = localPart.slice(0, 1);
  const maskLength = Math.min(Math.max(localPart.length - 1, 2), 5);
  return `${visible}${"•".repeat(maskLength)}@${domain}`;
}

async function expleeJson<T>(path: string, apiKey: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${EXPLEE_API}${path}`, {
      ...init,
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: {
        "X-API-Key": apiKey,
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });
  } catch {
    throw new PipelineError("The sample service is temporarily unavailable.", 502);
  }

  if (!response.ok) {
    const statusCode = response.status === 401 ? 503 : 502;
    throw new PipelineError("The sample service could not complete this request.", statusCode);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new PipelineError("The sample service returned an invalid response.", 502);
  }
}

function initialExpleeLeads(
  companies: unknown[],
  request: PipelineRequest
): SampleLead[] {
  return companies
    .slice(0, MAX_EXPLEE_CONTACTS)
    .map((company, index) => companyLead(asRecord(company) as ExpleeCompany, index, request));
}

function completedExpleePreview(
  summary: string,
  icp: string,
  estimatedMatches: number,
  leads: SampleLead[]
): PipelineResult | undefined {
  if (!leads.length) return undefined;
  const estimatedReplies = estimateReplies(estimatedMatches);

  return {
    engineUsed: "explee",
    status: "completed",
    workflowStep: 5,
    businessSummary: summary,
    icpSummary: icp,
    estimatedMatches,
    estimatedReplies,
    estimatedMeetings: estimateMeetings(estimatedReplies),
    leads,
    deliveryNote:
      "This sample uses the company details currently available. No emails or WhatsApp messages have been sent.",
  };
}

function resultFromExpleeContacts(
  context: PipelineStatusContext,
  taskId: string,
  response: ExpleeTaskStatusResponse
): PipelineResult {
  const meta = asRecord(response.meta);
  const status = getString(meta.status);
  if (status === "failed") {
    throw new PipelineError("The sample search could not be completed. Please try again.", 502);
  }
  if (status !== "completed") {
    return {
      engineUsed: "explee",
      status: "processing",
      workflowStep: 3,
      taskId,
      sampleRunId: context.sampleRunId,
      sampleSessionToken: context.request.sampleSessionToken,
      businessSummary: context.businessSummary,
      icpSummary: context.icpSummary,
      estimatedMatches: context.estimatedMatches,
      estimatedReplies: estimateReplies(context.estimatedMatches),
      estimatedMeetings: estimateMeetings(estimateReplies(context.estimatedMatches)),
      leads: context.leads,
      deliveryNote: "Your sample is still being prepared. No messages have been sent.",
    };
  }

  const companiesByDomain = new Map(
    context.leads
      .filter((lead) => lead.website)
      .map((lead) => [lead.website!.replace(/^https?:\/\//, "").replace(/\/.*$/, "").toLowerCase(), lead])
  );
  const contacts = Array.isArray(response.contacts) ? response.contacts : [];
  const leads: SampleLead[] = contacts.slice(0, MAX_EXPLEE_CONTACTS).map((contact, index) => {
    const record = asRecord(contact) as ExpleeContact;
    const domain = getString(record.company_domain).toLowerCase();
    const match = companiesByDomain.get(domain);
    const companyName = getString(record.company_name) || match?.companyName || "Matched company";
    const decisionMaker = [getString(record.first_name), getString(record.last_name)]
      .filter(Boolean)
      .join(" ") || "Decision maker";
    const hookSignal =
      match?.hookSignal ||
      `This contact matched your target profile for ${context.request.targetAudience || nicheLabel(context.request.niche) || "your offer"}; review the company site before outreach.`;
    const email = getString(record.email);
    const phoneNumber = getPhoneNumber(record.phone_number, record.phone, record.mobile_phone);

    return {
      id: `explee-contact-${index + 1}`,
      companyName,
      website: match?.website || (domain ? `https://${domain}` : undefined),
      location: match?.location || context.request.location || DEFAULT_TARGET_LOCATION,
      decisionMaker,
      role: getString(record.title) || match?.role || "Decision maker",
      phoneNumber: phoneNumber || match?.phoneNumber,
      phoneType: phoneNumber ? "decision-maker" : match?.phoneType,
      contactHint: phoneNumber
        ? "Phone number found; verify it belongs to this person before outreach."
        : email
          ? maskEmail(email)
          : "No phone number found",
      hookSignal,
      fitReason: match?.fitReason || hookSignal,
      draftPitch: makePitch(decisionMaker.split(/\s+/)[0], companyName, hookSignal, context.request),
      channel: "email-ready",
    };
  });
  const estimatedMatches = context.estimatedMatches || leads.length;
  const estimatedReplies = estimateReplies(estimatedMatches);

  return {
    engineUsed: "explee",
    status: "completed",
    workflowStep: 5,
    sampleRunId: context.sampleRunId,
    sampleSessionToken: context.request.sampleSessionToken,
    businessSummary: context.businessSummary,
    icpSummary: context.icpSummary,
    estimatedMatches,
    estimatedReplies,
    estimatedMeetings: estimateMeetings(estimatedReplies),
    leads: leads.length ? leads : context.leads,
    deliveryNote: DELIVERY_NOTE,
  };
}

async function runTregPipeline(
  request: PipelineRequest,
  token: string
): Promise<PipelineResult> {
  const tregResult = await executeTregDiscovery(
    {
      domain: request.domain,
      businessDescription: request.businessDescription,
      targetAudience: request.targetAudience,
      location: request.location,
      niche: request.niche,
    },
    token
  );
  return mapTregResult(tregResult, request);
}

async function useTregFallback(
  request: PipelineRequest,
  token: string
): Promise<PipelineResult> {
  try {
    return await runTregPipeline(request, token);
  } catch (error) {
    console.warn("The alternate discovery engine was unavailable.", error);
    return createMockPipelineResult(request);
  }
}

function geoCodesForLocation(location: string): string[] {
  const normalized = location.toLowerCase();
  const countries: string[] = [];
  if (/\b(ghana|gh)\b/.test(normalized)) countries.push("GH");
  if (/\b(united kingdom|great britain|uk|gb)\b/.test(normalized)) countries.push("GB");
  if (/\b(united states|united states of america|usa|us)\b/.test(normalized)) {
    countries.push("US");
  }
  return countries;
}

export async function createPipelineSample(rawRequest: unknown): Promise<PipelineResult> {
  const request = parsePipelineRequest(rawRequest);
  const token = getEnvironment("TREG_TOKEN");
  const apiKey = getEnvironment("EXPLEE_API_KEY");
  const configuredEngine = getEnvironment("OUTREACH_ENGINE").toLowerCase() || "mock";
  let selectedEngine: "treg" | "explee" | "mock" =
    configuredEngine === "treg" || configuredEngine === "explee" || configuredEngine === "mock"
      ? configuredEngine
      : token
        ? "treg"
        : apiKey
          ? "explee"
          : "mock";

  if (configuredEngine !== selectedEngine && configuredEngine !== "mock") {
    console.warn("Unknown sample provider setting. Using an available engine.");
  }
  if (selectedEngine === "treg" && !token) {
    console.warn("The selected discovery engine is not configured; checking the alternate engine.");
    selectedEngine = apiKey ? "explee" : "mock";
  } else if (selectedEngine === "explee" && !apiKey) {
    console.warn("The selected discovery engine is not configured; checking the alternate engine.");
    selectedEngine = token ? "treg" : "mock";
  }

  if (selectedEngine === "mock") return createMockPipelineResult(request);
  if (selectedEngine === "treg") {
    try {
      return await runTregPipeline(request, token);
    } catch (error) {
      console.warn("The selected discovery engine failed.", error);
      if (apiKey) selectedEngine = "explee";
      else return createMockPipelineResult(request);
    }
  }

  if (!apiKey) {
    return token ? useTregFallback(request, token) : createMockPipelineResult(request);
  }

  const summary = businessSummary(request);
  const icp = icpSummary(request);
  const location = request.location || DEFAULT_TARGET_LOCATION;
  const geoCodes = geoCodesForLocation(location);
  const definition = [
    request.businessDescription,
    request.targetAudience || nicheLabel(request.niche),
    `Potential customers in ${location}`,
  ]
    .filter(Boolean)
    .join(". ");

  let companyData: ExpleeSearchResponse;
  try {
    companyData = await expleeJson<ExpleeSearchResponse>("/search/companies", apiKey, {
      method: "POST",
      body: JSON.stringify({
        filters: {
          definition,
          ...(geoCodes.length ? { geo_include: geoCodes } : {}),
          is_b2b: true,
        },
        page: 1,
        page_size: MAX_EXPLEE_CONTACTS,
      }),
    });
  } catch (error) {
    console.warn("Company search failed.", error);
    return token ? useTregFallback(request, token) : createMockPipelineResult(request);
  }

  const companies = Array.isArray(companyData.companies) ? companyData.companies : [];
  const leads = initialExpleeLeads(companies, request);
  const total = Number(asRecord(companyData.meta).total);
  const estimatedMatches = Number.isFinite(total) && total > 0 ? total : leads.length;

  let task: ExpleeTaskResponse;
  try {
    task = await expleeJson<ExpleeTaskResponse>("/find-and-enrich", apiKey, {
      method: "POST",
      body: JSON.stringify({
        company_filters: {
          definition,
          ...(geoCodes.length ? { geo_include: geoCodes } : {}),
          is_b2b: true,
        },
        people_filters: {
          job_titles: [
            "Founder",
            "Owner",
            "CEO",
            "Headmaster",
            "Director",
            "Manager",
            "Managing Director",
          ],
          ...(geoCodes.length ? { geo: geoCodes } : {}),
          people_per_company_limit: 1,
        },
        max_contacts: MAX_EXPLEE_CONTACTS,
        preset: "basic",
      }),
    });
  } catch (error) {
    console.warn("Contact enrichment failed.", error);
    return token
      ? useTregFallback(request, token)
      : completedExpleePreview(summary, icp, estimatedMatches, leads) ||
          createMockPipelineResult(request);
  }

  if (typeof task.task_id !== "string" || !task.task_id.trim()) {
    console.warn("Contact enrichment returned no task ID.");
    return token
      ? useTregFallback(request, token)
      : completedExpleePreview(summary, icp, estimatedMatches, leads) ||
          createMockPipelineResult(request);
  }

  const estimatedReplies = estimateReplies(estimatedMatches);
  return {
    engineUsed: "explee",
    status: "processing",
    workflowStep: 3,
    taskId: task.task_id,
    sampleSessionToken: request.sampleSessionToken,
    businessSummary: summary,
    icpSummary: icp,
    estimatedMatches,
    estimatedReplies,
    estimatedMeetings: estimateMeetings(estimatedReplies),
    leads,
    deliveryNote: "Your sample is being prepared. No emails or WhatsApp messages have been sent.",
  };
}

export async function getPipelineTaskStatus(
  taskId: string,
  rawContext: unknown
): Promise<PipelineResult> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(taskId)) {
    throw new PipelineError("Invalid sample task ID.", 400);
  }
  if (!rawContext || typeof rawContext !== "object" || Array.isArray(rawContext)) {
    throw new PipelineError("Sample task context is required.", 400);
  }

  const contextInput = rawContext as Record<string, unknown>;
  const request = parsePipelineRequest(contextInput.request);
  const context: PipelineStatusContext = {
    request,
    businessSummary: cleanText(contextInput.businessSummary, "business summary", 500) || businessSummary(request),
    icpSummary: cleanText(contextInput.icpSummary, "target summary", 500) || icpSummary(request),
    leads: Array.isArray(contextInput.leads)
      ? contextInput.leads.slice(0, MAX_EXPLEE_CONTACTS).map((lead, index) => {
          const item = asRecord(lead);
          const companyName = cleanText(item.companyName, "company name", 160) || `Matched company ${index + 1}`;
          return {
            id: `explee-company-${index + 1}`,
            companyName,
            website: cleanText(item.website, "website", 300),
            location: cleanText(item.location, "location", 160) || request.location || DEFAULT_TARGET_LOCATION,
            decisionMaker: "Decision-maker match in progress",
            role: cleanText(item.role, "role", 120) || "Decision maker",
            phoneNumber: cleanText(item.phoneNumber, "phone number", 80),
            phoneType: item.phoneType === "business" ? "business" : undefined,
            contactHint: "Contact details are being checked",
            hookSignal: cleanText(item.hookSignal, "company signal", 320) || "Matched to your target profile.",
            draftPitch: cleanText(item.draftPitch, "message preview", 500) || "",
            channel: "email-ready" as const,
          };
        })
      : [],
    estimatedMatches: Number.isFinite(Number(contextInput.estimatedMatches))
      ? Math.max(0, Math.min(Number(contextInput.estimatedMatches), 10000000))
      : 0,
    sampleRunId:
      typeof contextInput.sampleRunId === "string" &&
      /^[0-9a-f-]{36}$/i.test(contextInput.sampleRunId)
        ? contextInput.sampleRunId
        : undefined,
  };

  const apiKey = getEnvironment("EXPLEE_API_KEY");
  if (!apiKey) {
    const token = getEnvironment("TREG_TOKEN");
    return token ? useTregFallback(request, token) : createMockPipelineResult(request);
  }

  try {
    const response = await expleeJson<ExpleeTaskStatusResponse>(
      `/find-and-enrich/${encodeURIComponent(taskId)}`,
      apiKey
    );
    return resultFromExpleeContacts(context, taskId, response);
  } catch (error) {
    console.warn("Contact status lookup failed. Returning mock sample data.", error);
    const token = getEnvironment("TREG_TOKEN");
    return token ? useTregFallback(request, token) : createMockPipelineResult(request);
  }
}
