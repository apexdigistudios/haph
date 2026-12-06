export type {
  TregLookupResponse,
  TregMatchedTarget,
  EnrichedCompany,
  OutreachPreview,
  FunnelBreakdown,
} from "../server/tregService";

// ----------------------------------------------------------------------------
// Self-Contained In-Page Inquiry Storage (Zero Dashboard / Login Needed)
// ----------------------------------------------------------------------------
export interface LeadInquiry {
  id: string;
  created_at: string;
  work_email: string;
  domain?: string;
  phone_or_whatsapp?: string;
  niche?: string;
  target_region?: string;
  notes?: string;
  source: string;
}

const INQUIRIES_KEY = "hafnyx_inquiries";

export function saveLeadInquiry(
  inquiry: Omit<LeadInquiry, "id" | "created_at">
): LeadInquiry {
  const id = `inq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const item: LeadInquiry = {
    ...inquiry,
    id,
    created_at: new Date().toISOString(),
  };

  try {
    const raw = localStorage.getItem(INQUIRIES_KEY);
    const list: LeadInquiry[] = raw ? JSON.parse(raw) : [];
    list.unshift(item);
    localStorage.setItem(INQUIRIES_KEY, JSON.stringify(list.slice(0, 50)));
  } catch (_e) {
    // Storage gracefully handled
  }

  return item;
}

export function getLeadInquiries(): LeadInquiry[] {
  try {
    const raw = localStorage.getItem(INQUIRIES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
