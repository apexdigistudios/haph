import { inngest } from "./client";
import { callTreg } from "@/lib/treg";
import { logSupabaseFailure, supabaseAdmin } from "@/lib/supabase";
import { callGroqJson } from "@/lib/groq";
import {
  OfferProfileSchema,
  FitEvaluationSchema,
  OutreachDraftSchema,
} from "@/lib/schemas";

type OfferProfile = {
  seller_summary: string;
  target_buyer_persona: string;
  search_queries: string[];
  decision_maker_titles: string[];
  disqualifiers: string[];
};

type Candidate = {
  name: string;
  domain: string;
  region: string;
  snippet: string;
};

const TREG_TOOLS = {
  scrape: "firecrawl.web.scrape",
  search: "serper.web.search",
  peopleSearch: "treg.people.search",
  peopleEmail: "treg.people.email.find",
} as const;

async function updateProgress(
  campaignId: string,
  progressMessage: string,
  status?: string
) {
  if (!supabaseAdmin) {
    logSupabaseFailure(
      "campaign progress update",
      new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.")
    );
    return;
  }

  try {
    const { error } = await supabaseAdmin
      .from("campaigns")
      .update({ progress_message: progressMessage, ...(status ? { status } : {}) })
      .eq("id", campaignId);
    if (error) logSupabaseFailure("campaign progress update", error);
  } catch (error) {
    logSupabaseFailure("campaign progress update", error);
  }
}

async function updateOfferSummary(campaignId: string, offerSummary: string) {
  if (!supabaseAdmin) return;
  try {
    const { error } = await supabaseAdmin
      .from("campaigns")
      .update({ offer_summary: offerSummary })
      .eq("id", campaignId);
    if (error) logSupabaseFailure("campaign offer summary update", error);
  } catch (error) {
    logSupabaseFailure("campaign offer summary update", error);
  }
}

async function insertLead(lead: Record<string, unknown>): Promise<boolean> {
  if (!supabaseAdmin) {
    logSupabaseFailure(
      "lead insert",
      new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.")
    );
    return false;
  }

  try {
    const { error } = await supabaseAdmin.from("leads").insert(lead);
    if (error) {
      logSupabaseFailure("lead insert", error);
      return false;
    }
    return true;
  } catch (error) {
    logSupabaseFailure("lead insert", error);
    return false;
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function responseRows(response: Record<string, unknown>, keys: string[]): unknown[] {
  let current: unknown = response;
  for (const key of keys) current = asRecord(current)[key];
  if (Array.isArray(current)) return current;

  const data = asRecord(response.data);
  for (const key of keys) {
    if (Array.isArray(data[key])) return data[key] as unknown[];
  }
  return [];
}

function extractMarkdown(response: Record<string, unknown> | null): string {
  if (!response) return "";
  const data = asRecord(response.data);
  return [
    asString(response.markdown),
    asString(data.markdown),
    asString(asRecord(response.content).markdown),
  ].find(Boolean) || "";
}

function cleanDomain(url: string): string {
  try {
    return new URL(url.startsWith("http") ? url : `https://${url}`).hostname
      .replace(/^www\./, "")
      .toLowerCase();
  } catch {
    return "";
  }
}

function extractCandidateRows(response: Record<string, unknown> | null): unknown[] {
  if (!response) return [];
  return [
    ...responseRows(response, ["organic"]),
    ...responseRows(response, ["results"]),
  ];
}

function extractPeople(response: Record<string, unknown> | null): Record<string, unknown>[] {
  if (!response) return [];
  const output = asRecord(response.output);
  const people = [
    ...responseRows(response, ["people"]),
    ...responseRows(response, ["results"]),
    ...responseRows(output, ["people"]),
  ];
  return people
    .map(asRecord)
    .filter((person) => Object.keys(person).length > 0);
}

async function parseOfferProfile(
  sellerContext: string,
  targetRoles: string,
  niche: string,
  regions: string[]
): Promise<OfferProfile> {
  const fallback: OfferProfile = {
    seller_summary: sellerContext.slice(0, 500) || "A business offers a specialized B2B service.",
    target_buyer_persona: "A real operating company that buys this service and has a clear need.",
    search_queries: [
      "operations director supplier",
      "business buyer service provider",
      "growing company procurement",
    ],
    decision_maker_titles: ["Founder", "Director", "Operations Manager"],
    disqualifiers: ["competitor", "agency offering the same service", "directory", "blog", "recruiter"],
  };

  return callGroqJson(
    "You are a B2B GTM strategist. Analyze what the seller offers and define ideal buyers in Ghana, the US, or the UK. Never generate search queries that return competitors of the seller. Example: If the seller is a logistics/freight company (like AMP Logistics Ghana specializing in cocoa supply chain, warehousing, and haulage), their BUYERS are cocoa processors, agricultural exporters, FMCG manufacturers, and import/export trading companies—NEVER other logistics, freight, or shipping companies.",
    `Seller Context:\n${sellerContext}\n\nNiche: ${niche || "not specified"}\nTarget Roles: ${targetRoles || "Founders, Directors, Decision Makers"}\nTarget Regions: ${regions.join(", ")}`,
    OfferProfileSchema,
    fallback
  );
}

async function evaluateFit(
  offerProfile: OfferProfile,
  candidate: Candidate,
  siteMarkdown: string
) {
  const text = `${candidate.snippet} ${siteMarkdown}`.toLowerCase();
  const irrelevant = ["directory", "job board", "blog", "competitor"].some((word) =>
    text.includes(word)
  );
  const fallback = {
    is_competitor_or_irrelevant: irrelevant,
    fit_score: irrelevant ? 35 : 82,
    fit_reason: `${candidate.name} operates in a market that appears to have a use for the seller's offer.`,
    personalization_hook:
      candidate.snippet.slice(0, 180) ||
      "A clear buyer need visible on their website.",
  };

  return callGroqJson(
    `Determine if this company is a real B2B buyer for the seller. Immediately reject competitors, blogs, directories, and mismatched industries. Disqualifiers: ${offerProfile.disqualifiers.join(", ")}`,
    `SELLER OFFER: ${offerProfile.seller_summary}\nIDEAL BUYER: ${offerProfile.target_buyer_persona}\n\nCANDIDATE (${candidate.domain} - ${candidate.region}):\n${siteMarkdown}`,
    FitEvaluationSchema,
    fallback
  );
}

async function createOutreachDraft(
  offerProfile: OfferProfile,
  candidate: Candidate,
  contactName: string,
  contactTitle: string,
  fitReason: string,
  hook: string
) {
  const fallback = {
    subject: `A quick idea for ${candidate.name}`,
    email_body: `Hi ${contactName}, I noticed ${candidate.name} and saw ${hook} We help with ${offerProfile.seller_summary} Would it be useful to compare notes for 15 minutes?`,
    whatsapp_body: `Hi ${contactName}, I saw ${hook} We help teams like ${candidate.name} with ${offerProfile.seller_summary} Could we have a short chat?`,
  };

  return callGroqJson(
    "Write friendly, human-sounding B2B outreach for Hafnyx. Avoid buzzwords, hype, and stiff corporate scripts.",
    `Seller: ${offerProfile.seller_summary}\nProspect: ${contactName} (${contactTitle}) at ${candidate.name}\nFit Reason: ${fitReason}\nHook: ${hook}`,
    OutreachDraftSchema,
    fallback
  );
}

export const buyerPipeline = inngest.createFunction(
  {
    id: "buyer-pipeline",
    concurrency: { limit: 3 },
    retries: 2,
    triggers: [{ event: "campaign/created" }],
  },
  async ({ event, step }) => {
    const {
      campaignId,
      websiteUrl,
      plainTextOffer,
      targetRoles,
      niche,
      regions,
      tier,
    } = event.data as {
      campaignId: string;
      websiteUrl?: string;
      plainTextOffer?: string;
      targetRoles?: string;
      niche?: string;
      regions: string[];
      tier: "FREE_SAMPLE" | "PAID_SPRINT";
    };
    const targetLeadCount = tier === "FREE_SAMPLE" ? 10 : 350;

    const offerProfile = await step.run("extract-seller-icp", async () => {
      await updateProgress(
        campaignId,
        "Analyzing your offer and target buyer profile..."
      );
      let sellerContext = plainTextOffer || "";

      if (websiteUrl) {
        const cleanUrl = websiteUrl.startsWith("http")
          ? websiteUrl
          : `https://${websiteUrl}`;
        const scraped = await callTreg(
          TREG_TOOLS.scrape,
          { url: cleanUrl, formats: ["markdown"] },
          campaignId
        );
        const markdown = extractMarkdown(scraped);
        if (markdown) sellerContext = `${markdown.slice(0, 8000)}\n${sellerContext}`;
      }

      const profile = await parseOfferProfile(
        sellerContext,
        targetRoles || "Founders, Directors, Decision Makers",
        niche || "not specified",
        regions
      );
      await updateOfferSummary(campaignId, profile.seller_summary);
      return profile;
    });

    const uniqueCandidates = await step.run("discover-candidates", async () => {
      await updateProgress(
        campaignId,
        `Searching for matching companies across ${regions.join(", ")}...`
      );
      const rawCandidates: Candidate[] = [];
      const excludedDomains =
        /linkedin\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|clutch\.co|yelp\.com|wikipedia\.org|forbes\.com|bloomberg\.com|youtube\.com|gov\.|edu\./i;

      for (const region of regions) {
        for (const query of offerProfile.search_queries) {
          const searchRes = await callTreg(
            TREG_TOOLS.search,
            {
              q: `${query} ${region}`,
              num: tier === "FREE_SAMPLE" ? 10 : 30,
            },
            campaignId
          );
          for (const item of extractCandidateRows(searchRes)) {
            const row = asRecord(item);
            const url = asString(row.link) || asString(row.url);
            const domain = cleanDomain(url);
            if (!domain || excludedDomains.test(domain)) continue;
            rawCandidates.push({
              name: asString(row.title) || domain,
              domain,
              region,
              snippet:
                asString(row.snippet) ||
                asString(row.description) ||
                asString(row.answer),
            });
          }
        }
      }

      return Array.from(
        new Map(rawCandidates.map((candidate) => [candidate.domain, candidate])).values()
      ).slice(0, targetLeadCount * 2);
    });

    const batchSize = 5;
    let qualifiedCount = 0;

    for (let i = 0; i < uniqueCandidates.length; i += batchSize) {
      if (qualifiedCount >= targetLeadCount) break;
      const batch = uniqueCandidates.slice(i, i + batchSize);
      const batchQualified = await step.run(`qualify-batch-${i / batchSize}`, async () => {
        let addedInBatch = 0;

        for (const candidate of batch) {
          if (qualifiedCount + addedInBatch >= targetLeadCount) break;

          const siteScrape = await callTreg(
            TREG_TOOLS.scrape,
            { url: `https://${candidate.domain}`, formats: ["markdown"] },
            campaignId
          );
          const siteMarkdown = (
            extractMarkdown(siteScrape) || candidate.snippet
          ).slice(0, 4500);

          const evaluation = await evaluateFit(
            offerProfile,
            candidate,
            siteMarkdown
          );
          if (
            evaluation.is_competitor_or_irrelevant ||
            evaluation.fit_score < 76
          ) {
            continue;
          }

          const peopleRes = await callTreg(
            TREG_TOOLS.peopleSearch,
            {
              company_domain: candidate.domain,
              q: `Founder, owner, director, or manager at ${candidate.name}`,
              location: candidate.region,
              limit: 2,
            },
            campaignId
          );
          const people = extractPeople(peopleRes);
          const person = people[0] || {};
          const contactName =
            asString(person.full_name) ||
            asString(person.name) ||
            [asString(person.first_name), asString(person.last_name)]
              .filter(Boolean)
              .join(" ") ||
            "Decision Maker";
          const contactTitle =
            asString(person.job_title) ||
            asString(person.title) ||
            offerProfile.decision_maker_titles[0] ||
            "Decision Maker";
          const contact = asRecord(person.contact);
          let email =
            asString(person.email) ||
            asString(person.work_email) ||
            asString(contact.email);
          const phone =
            asString(person.phone) ||
            asString(person.phone_number) ||
            asString(contact.phone);
          const linkedin =
            asString(person.linkedin_url) ||
            asString(person.linkedin) ||
            asString(contact.linkedin);

          if (!email && contactName !== "Decision Maker") {
            const emailRes = await callTreg(
              TREG_TOOLS.peopleEmail,
              {
                domain: candidate.domain,
                full_name: contactName,
                title: contactTitle,
              },
              campaignId
            );
            const emailRows = [
              ...responseRows(emailRes || {}, ["emails"]),
              ...responseRows(emailRes || {}, ["output", "emails"]),
            ];
            if (emailRows.length > 0) {
              const emailRow = asRecord(emailRows[0]);
              email =
                asString(emailRow.email) ||
                asString(emailRow.value) ||
                asString(emailRow.work_email);
            }
          }

          const drafts = await createOutreachDraft(
            offerProfile,
            candidate,
            contactName,
            contactTitle,
            evaluation.fit_reason,
            evaluation.personalization_hook
          );

          const saved = await insertLead({
            campaign_id: campaignId,
            company_name: candidate.name,
            website: candidate.domain,
            country: candidate.region,
            contact_name: contactName,
            job_title: contactTitle,
            email: email || null,
            phone: phone || null,
            linkedin_url: linkedin || null,
            fit_score: evaluation.fit_score,
            fit_reason: evaluation.fit_reason,
            personalization_hook: evaluation.personalization_hook,
            email_subject: drafts.subject,
            email_draft: drafts.email_body,
            whatsapp_draft: drafts.whatsapp_body,
            human_approved: false,
          });
          if (!saved) {
            await updateProgress(
              campaignId,
              "We couldn't save the buyer results. Please try again.",
              "FAILED"
            );
            return { added: addedInBatch, failed: true };
          }
          addedInBatch++;
        }

        await updateProgress(
          campaignId,
          `Qualifying buyers (${qualifiedCount + addedInBatch}/${targetLeadCount} verified)...`
        );
        return { added: addedInBatch, failed: false };
      });

      qualifiedCount += batchQualified.added;
      if (batchQualified.failed) return { campaignId, qualifiedCount, failed: true };
    }

    await step.run("finalize-campaign", async () => {
      await updateProgress(
        campaignId,
        `Completed: ${qualifiedCount} verified buyers ready for review.`,
        "READY_FOR_REVIEW"
      );
    });

    return { campaignId, qualifiedCount };
  }
);
