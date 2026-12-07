import {
  getSupabaseServerConfig,
  readSupabaseRows,
  writeSupabaseRows,
} from "./supabaseRest.js";

export type ResearchCacheTable = "scraper_cache" | "lead_search_cache" | "ai_fit_cache";

interface MemoryCacheEntry {
  expiresAt: number;
  payload: unknown;
}

interface CacheMetadata {
  sourceUrl?: string;
  provider?: string;
  extractedText?: string;
  querySummary?: string;
  locationScope?: string;
  providers?: string[];
  totalMatches?: number;
  businessHash?: string;
  leadHash?: string;
  fitReason?: string;
  tailoredPitch?: string;
}

const globalCache = globalThis as typeof globalThis & {
  __hafnyxResearchCache?: Map<string, MemoryCacheEntry>;
};
const memoryCache =
  globalCache.__hafnyxResearchCache ||
  (globalCache.__hafnyxResearchCache = new Map<string, MemoryCacheEntry>());

function memoryKey(table: ResearchCacheTable, key: string): string {
  return `${table}:${key}`;
}

function cachePayload(table: ResearchCacheTable, row: Record<string, unknown>): unknown {
  if (table === "scraper_cache") return row.structured_json;
  if (table === "lead_search_cache") return row.leads_payload;
  return {
    fitReason: row.fit_reason,
    tailoredPitch: row.tailored_pitch,
  };
}

export async function getResearchCache<T>(
  table: ResearchCacheTable,
  key: string,
  decode: (value: unknown) => T | undefined
): Promise<T | undefined> {
  const mapKey = memoryKey(table, key);
  const memoryEntry = memoryCache.get(mapKey);
  if (memoryEntry) {
    if (memoryEntry.expiresAt > Date.now()) {
      const decoded = decode(memoryEntry.payload);
      if (decoded !== undefined) return decoded;
    } else {
      memoryCache.delete(mapKey);
    }
  }

  if (!getSupabaseServerConfig()) return undefined;
  try {
    const query = new URLSearchParams({
      select: "*",
      cache_key: `eq.${key}`,
      expires_at: `gt.${new Date().toISOString()}`,
      limit: "1",
    });
    const rows = await readSupabaseRows(table, query);
    const row = rows[0];
    if (!row) return undefined;

    const payload = cachePayload(table, row);
    const decoded = decode(payload);
    if (decoded === undefined) return undefined;
    const expiresAt = Date.parse(String(row.expires_at || ""));
    memoryCache.set(mapKey, {
      expiresAt: Number.isFinite(expiresAt) ? expiresAt : Date.now() + 7 * 24 * 60 * 60 * 1000,
      payload,
    });
    return decoded;
  } catch (error) {
    console.warn(`Could not read the ${table} cache; using the in-memory cache only.`, error);
    return undefined;
  }
}

export async function setResearchCache(
  table: ResearchCacheTable,
  key: string,
  payload: unknown,
  metadata: CacheMetadata = {},
  ttlMs = 7 * 24 * 60 * 60 * 1000
): Promise<void> {
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();
  memoryCache.set(memoryKey(table, key), { expiresAt: Date.parse(expiresAt), payload });

  if (!getSupabaseServerConfig()) return;

  let row: Record<string, unknown>;
  if (table === "scraper_cache") {
    row = {
      cache_key: key,
      source_url: metadata.sourceUrl || null,
      scraper_provider: metadata.provider || "server-fallback",
      extracted_text: metadata.extractedText || "",
      structured_json: payload,
      expires_at: expiresAt,
    };
  } else if (table === "lead_search_cache") {
    row = {
      cache_key: key,
      query_summary: metadata.querySummary || "",
      location_scope: metadata.locationScope || "",
      providers_used: metadata.providers || [],
      total_matches: metadata.totalMatches || 0,
      leads_payload: payload,
      expires_at: expiresAt,
    };
  } else {
    row = {
      cache_key: key,
      business_hash: metadata.businessHash || "",
      lead_hash: metadata.leadHash || "",
      fit_reason: metadata.fitReason || "",
      tailored_pitch: metadata.tailoredPitch || "",
      expires_at: expiresAt,
    };
  }

  try {
    const query = new URLSearchParams({ on_conflict: "cache_key" });
    const response = await writeSupabaseRows(
      table,
      query,
      "POST",
      [row],
      "resolution=merge-duplicates,return=minimal"
    );
    if (!response.ok) throw new Error(`Supabase cache write failed for ${table}.`);
  } catch (error) {
    console.warn(`Could not persist the ${table} cache; retaining it in memory.`, error);
  }
}
