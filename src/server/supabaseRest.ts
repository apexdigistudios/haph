interface SupabaseServerConfig {
  url: string;
  serviceRoleKey: string;
}

export interface SupabaseUser {
  id: string;
  email?: string;
}

export function getSupabaseServerConfig(): SupabaseServerConfig | undefined {
  const url =
    typeof process === "undefined"
      ? ""
      : (
          process.env.SUPABASE_URL ||
          process.env.VITE_SUPABASE_URL ||
          process.env.NEXT_PUBLIC_SUPABASE_URL ||
          ""
        ).trim();
  const serviceRoleKey =
    typeof process === "undefined"
      ? ""
      : (
          process.env.SUPABASE_SERVICE_ROLE_KEY ||
          process.env.SUPABASE_SECRET_KEY ||
          ""
        ).trim();
  if (!url || !serviceRoleKey) return undefined;

  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "localhost") {
      throw new Error("Supabase URL must use HTTPS.");
    }
    return { url: parsedUrl.toString().replace(/\/$/, ""), serviceRoleKey };
  } catch (error) {
    console.error("Supabase server configuration is invalid.", error);
    return undefined;
  }
}

export async function supabaseRest(
  path: string,
  init: RequestInit = {},
  accessToken?: string
): Promise<Response> {
  const config = getSupabaseServerConfig();
  if (!config) throw new Error("Supabase server credentials are not configured.");

  const headers = new Headers(init.headers);
  headers.set("apikey", config.serviceRoleKey);
  headers.set("Authorization", `Bearer ${accessToken || config.serviceRoleKey}`);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(`${config.url}/rest/v1/${path.replace(/^\/+/, "")}`, {
    ...init,
    headers,
    signal: init.signal || AbortSignal.timeout(6000),
  });
}

export async function verifySupabaseUser(accessToken: string): Promise<SupabaseUser> {
  const config = getSupabaseServerConfig();
  if (!config) throw new Error("Supabase server credentials are not configured.");

  const response = await fetch(`${config.url}/auth/v1/user`, {
    headers: {
      apikey: config.serviceRoleKey,
      Authorization: `Bearer ${accessToken}`,
    },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error("Supabase could not validate the current session.");

  const payload: unknown = await response.json();
  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload) ||
    typeof (payload as Record<string, unknown>).id !== "string"
  ) {
    throw new Error("Supabase returned an invalid user session.");
  }

  const user = payload as Record<string, unknown>;
  return {
    id: user.id as string,
    email: typeof user.email === "string" ? user.email : undefined,
  };
}

export async function readSupabaseRows(
  table: string,
  query: URLSearchParams
): Promise<Record<string, unknown>[]> {
  const response = await supabaseRest(`${table}?${query.toString()}`);
  if (!response.ok) throw new Error(`Supabase read failed for ${table}.`);
  const payload: unknown = await response.json();
  if (!Array.isArray(payload)) throw new Error(`Supabase returned invalid rows for ${table}.`);
  return payload.filter(
    (row): row is Record<string, unknown> =>
      Boolean(row) && typeof row === "object" && !Array.isArray(row)
  );
}

export async function writeSupabaseRows(
  table: string,
  query: URLSearchParams,
  method: "POST" | "PATCH",
  rows: Record<string, unknown>[],
  prefer = "return=minimal"
): Promise<Response> {
  return supabaseRest(`${table}?${query.toString()}`, {
    method,
    headers: { Prefer: prefer },
    body: JSON.stringify(rows),
  });
}
