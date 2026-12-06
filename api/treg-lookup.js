/**
 * Node / Serverless Handler for POST /api/treg-lookup
 * Compatible with Express, Vercel Serverless, or standard Node http.
 *
 * Reads:
 *   - process.env.TREG_TOKEN (Passed as X-Treg-Token to https://treg.to/call/...)
 *   - process.env.MOCK_MODE ("true" by default for $0 testing)
 */

const CACHE = new Map();
const CACHE_TTL_MS = 60 * 60 * 1000;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  const { domain, description, niche, country, sender_name } = req.body || {};
  const cacheKey = `treg:${(domain || "").toLowerCase()}:${(niche || "").toLowerCase()}:${(country || "").toLowerCase()}`;

  // Check in-memory cache
  const cached = CACHE.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return res.status(200).json({ ...cached.data, cache_hit: true });
  }

  const token = process.env.TREG_TOKEN;
  const mockMode = (process.env.MOCK_MODE || "true").toLowerCase() === "true" || !token;

  if (mockMode) {
    const mockResponse = {
      ok: true,
      mock_mode: true,
      source_endpoint: "treg.mock.unified_catalog",
      cache_hit: false,
      credits_used_micro: 0,
      company_enrichment: {
        domain: domain || "yourbusiness.com",
        name: sender_name || "Your Business",
        industry: niche || "B2B Services",
        country: country || "Ghana, US & UK",
        description: description || "B2B client acquisition and outreach.",
        employee_range: "10-250",
        confidence: 96,
      },
      matched_targets: [
        {
          id: "treg_1",
          company_name: "Apex Hospitality Group",
          domain: "apexhospitality.co.uk",
          country: "United Kingdom",
          industry: "Hospitality & Corporate Venues",
          decision_maker: "Sarah Boateng",
          title: "Head of Corporate Procurement",
          fit_score: 98,
          contact_channels: ["Verified Work Email", "Direct Line"],
          treg_verified: true,
          why_they_buy: "Quarterly supplier procurement restock cycles and multi-location contracts.",
        },
        {
          id: "treg_2",
          company_name: "Vanguard Logistics",
          domain: "vanguardlogistics.com",
          country: "United States",
          industry: "Supply Chain & 3PL Freight",
          decision_maker: "Marcus Reynolds",
          title: "VP of Operations",
          fit_score: 95,
          contact_channels: ["Verified Work Email", "LinkedIn InMail"],
          treg_verified: true,
          why_they_buy: "Expanding commercial partner coverage across regional freight corridors.",
        },
        {
          id: "treg_3",
          company_name: "Gold Coast Enterprise Hub",
          domain: "goldcoasthub.com.gh",
          country: "Ghana",
          industry: "Commercial Advisory & Trade",
          decision_maker: "Kwame Addo",
          title: "Managing Director",
          fit_score: 92,
          contact_channels: ["Verified Work Email", "WhatsApp Direct"],
          treg_verified: true,
          why_they_buy: "Sourcing regional trade and commercial services with verified SLAs.",
        },
      ],
      outreach_preview: {
        subject: `Quick idea for ${domain || "your team"}'s expansion`,
        body: `Hi Sarah — saw your team's expansion in your sector. We build and run an automated outbound pipeline that connects you directly with decision-makers ready to purchase. Would a 10-minute intro this week be useful?\n\n— ${sender_name || "Hafnyx"}`,
        tailored_angle: "Focus on verified decision-makers and guaranteed calendar handoff.",
        follow_up_snippet: "Polite bump sent 3 days later: 'Wanted to keep this top of mind in case you were reviewing options this quarter.'",
      },
      funnel_breakdown: {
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
          "Outbound is a math equation. We handle the 1,200 prospect touchpoints and reply filtering so you only show up for the 45 qualified conversations.",
      },
    };

    CACHE.set(cacheKey, { timestamp: Date.now(), data: mockResponse });
    return res.status(200).json(mockResponse);
  }

  // Live Treg API call
  try {
    const tregRes = await fetch("https://treg.to/call/treg.companies.search", {
      method: "POST",
      headers: {
        "X-Treg-Token": token,
        "X-Treg-Route-Max-Cost": "0.05",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        q: niche || "B2B Services",
        countries: ["GH", "GB", "US"],
        limit: 5,
      }),
    });

    if (tregRes.status === 402) {
      return res.status(200).json({
        ok: true,
        mock_mode: true,
        warning: "Treg credits low (HTTP 402). Showing verified benchmark profile.",
        company_enrichment: { domain: domain || "company.com", name: sender_name || "Your Business" },
        matched_targets: [],
      });
    }

    const tregData = await tregRes.json();
    return res.status(200).json({ ok: true, live_data: tregData });
  } catch (error) {
    return res.status(500).json({ ok: false, error: error.message });
  }
}
