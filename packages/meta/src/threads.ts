import { MetaRequestError } from "./oauth";

export const THREADS_SCOPES = ["threads_basic"] as const;
export const THREADS_STATE_PREFIX = "threads.";

export function threadsOAuthState(randomState: string) {
  return `${THREADS_STATE_PREFIX}${randomState}`;
}

export function isThreadsOAuthState(state: string | null) {
  return Boolean(state?.startsWith(THREADS_STATE_PREFIX));
}

export type ThreadsProfile = {
  id: string;
  username: string;
  name: string;
};

type ThreadsFetch = (
  input: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

export function threadsAuthorizeUrl(input: { appId: string; redirectUri: string; state: string }) {
  const url = new URL("https://threads.net/oauth/authorize");
  url.searchParams.set("client_id", input.appId);
  url.searchParams.set("redirect_uri", input.redirectUri);
  url.searchParams.set("scope", THREADS_SCOPES.join(","));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("state", input.state);
  const href = url.toString();
  if (href.includes("client_secret") || href.includes("access_token")) {
    throw new MetaRequestError("validation", "The Threads login URL must not carry a secret.");
  }
  return href;
}

function tokenFrom(body: unknown) {
  if (!body || typeof body !== "object") return "";
  const token = (body as { access_token?: unknown }).access_token;
  return typeof token === "string" ? token : "";
}

export function threadsProfileFromBody(body: unknown): ThreadsProfile | null {
  if (!body || typeof body !== "object" || "error" in body) return null;
  const row = body as { id?: string | number; username?: string; name?: string };
  const id = row.id === undefined || row.id === null ? "" : String(row.id);
  const username = typeof row.username === "string" ? row.username.replace(/^@/, "").trim() : "";
  if (!/^[0-9]{5,40}$/.test(id) || !/^[A-Za-z0-9._]{1,30}$/.test(username)) return null;
  const name = typeof row.name === "string" ? row.name.trim().slice(0, 80) : "";
  return { id, username, name };
}

export async function exchangeThreadsCode(input: {
  appId: string;
  appSecret: string;
  redirectUri: string;
  code: string;
  fetchImpl: ThreadsFetch;
}) {
  const body = new URLSearchParams({
    client_id: input.appId,
    client_secret: input.appSecret,
    grant_type: "authorization_code",
    redirect_uri: input.redirectUri,
    code: input.code,
  });
  const shortResponse = await input.fetchImpl("https://graph.threads.net/oauth/access_token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  const shortBody = await shortResponse.json().catch(() => null);
  const shortToken = tokenFrom(shortBody);
  if (!shortResponse.ok || !shortToken) {
    throw new MetaRequestError("token_refused", "Threads refused the connection request.");
  }

  const longUrl = new URL("https://graph.threads.net/access_token");
  longUrl.searchParams.set("grant_type", "th_exchange_token");
  longUrl.searchParams.set("client_secret", input.appSecret);
  longUrl.searchParams.set("access_token", shortToken);
  const longResponse = await input.fetchImpl(longUrl.toString(), { method: "GET" });
  const longBody = await longResponse.json().catch(() => null);
  const accessToken = tokenFrom(longBody);
  if (!longResponse.ok || !accessToken) {
    throw new MetaRequestError("token_refused", "Threads refused the connection request.");
  }
  const expiresIn = longBody && typeof longBody === "object" ? (longBody as { expires_in?: unknown }).expires_in : null;

  const profileUrl = new URL("https://graph.threads.net/v1.0/me");
  profileUrl.searchParams.set("fields", "id,username,name");
  profileUrl.searchParams.set("access_token", accessToken);
  const profileResponse = await input.fetchImpl(profileUrl.toString(), { method: "GET" });
  const profile = threadsProfileFromBody(await profileResponse.json().catch(() => null));
  if (!profileResponse.ok || !profile) {
    throw new MetaRequestError("token_refused", "Threads did not return an account.");
  }
  return {
    accessToken,
    expiresIn: typeof expiresIn === "number" ? expiresIn : 60 * 24 * 60 * 60,
    profile,
  };
}
