import { createHash, randomBytes } from "node:crypto";

export const GRAPH_VERSION = "v27.0";

/** Scopes for one Page. instagram_basic is not requested: this app's Facebook Login rejects it. pages_read_user_content is only for comment counts on the Page's own posts. Publishing scopes stay off. */
export const PAGE_SCOPES = ["pages_show_list", "pages_manage_posts", "pages_read_engagement", "pages_read_user_content", "read_insights"] as const;

export const REQUIRED_PAGE_TASK = "CREATE_CONTENT";

const STATE_TTL_MS = 10 * 60 * 1000;

export type PageCandidate = {
  id: string;
  name: string;
  tasks: string[];
  accessToken: string;
};

export type PublicPage = {
  id: string;
  name: string;
  tasks: string[];
  canCreate: boolean;
};

export class MetaRequestError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "MetaRequestError";
  }
}

type FetchLike = (input: string, init?: { method?: string }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

export function createOAuthState() {
  return randomBytes(32).toString("base64url");
}

export function hashOAuthState(state: string) {
  return createHash("sha256").update(state).digest("hex");
}

export function oauthExpiry(now = Date.now()) {
  return new Date(now + STATE_TTL_MS).toISOString();
}

export function authorizeUrl(input: {
  appId: string;
  redirectUri: string;
  state: string;
  graphVersion?: string;
  configId?: string;
}) {
  const version = input.graphVersion ?? GRAPH_VERSION;
  const url = new URL(`https://www.facebook.com/${version}/dialog/oauth`);
  url.searchParams.set("client_id", input.appId);
  url.searchParams.set("redirect_uri", input.redirectUri);
  url.searchParams.set("state", input.state);
  url.searchParams.set("response_type", "code");
  if (input.configId) {
    url.searchParams.set("config_id", input.configId);
  } else {
    url.searchParams.set("scope", PAGE_SCOPES.join(","));
  }
  const href = url.toString();
  if (href.includes("client_secret") || href.includes("access_token")) {
    throw new MetaRequestError("validation", "The Facebook login URL must not carry a secret.");
  }
  return href;
}

export function callbackError(code: string | null) {
  if (code === "access_denied") return "meta_denied";
  if (code) return "meta_denied";
  return null;
}

function graphErrorCode(body: unknown) {
  if (!body || typeof body !== "object" || !("error" in body)) return null;
  const error = (body as { error?: { code?: number; type?: string; message?: string } }).error;
  if (!error) return null;
  if (/desktop app/i.test(error.message ?? "")) return "desktop_app";
  if (error.code === 190 || error.type === "OAuthException") return "token_refused";
  return "meta_unavailable";
}

async function graphGet(fetchImpl: FetchLike, url: string) {
  const response = await fetchImpl(url, { method: "GET" });
  const body = await response.json().catch(() => null);
  const code = graphErrorCode(body);
  if (!response.ok || code) {
    const message =
      code === "desktop_app"
        ? "This Facebook app is set up as a desktop app, so the Page was not saved."
        : "Facebook refused the connection request.";
    throw new MetaRequestError(code ?? "meta_unavailable", message);
  }
  return body;
}

export async function exchangeCode(input: {
  appId: string;
  appSecret: string;
  redirectUri: string;
  code: string;
  graphVersion?: string;
  fetchImpl: FetchLike;
}) {
  const version = input.graphVersion ?? GRAPH_VERSION;
  const shortUrl = new URL(`https://graph.facebook.com/${version}/oauth/access_token`);
  shortUrl.searchParams.set("client_id", input.appId);
  shortUrl.searchParams.set("client_secret", input.appSecret);
  shortUrl.searchParams.set("redirect_uri", input.redirectUri);
  shortUrl.searchParams.set("code", input.code);
  const short = (await graphGet(input.fetchImpl, shortUrl.toString())) as { access_token?: string };
  if (!short.access_token) throw new MetaRequestError("token_refused", "Facebook did not return a user token.");

  const longUrl = new URL(`https://graph.facebook.com/${version}/oauth/access_token`);
  longUrl.searchParams.set("grant_type", "fb_exchange_token");
  longUrl.searchParams.set("client_id", input.appId);
  longUrl.searchParams.set("client_secret", input.appSecret);
  longUrl.searchParams.set("fb_exchange_token", short.access_token);
  const long = (await graphGet(input.fetchImpl, longUrl.toString())) as { access_token?: string; expires_in?: number };
  if (!long.access_token) throw new MetaRequestError("token_refused", "Facebook did not return a long-lived token.");
  return { accessToken: long.access_token, expiresIn: long.expires_in ?? null };
}

function pagesFromBody(body: unknown): PageCandidate[] {
  const data = body && typeof body === "object" && "data" in body ? (body as { data?: unknown }).data : body;
  const rows = Array.isArray(data) ? data : [];
  return rows.flatMap((page) => {
    if (!page || typeof page !== "object") return [];
    const row = page as { id?: string | number; name?: string; access_token?: string; tasks?: string[] };
    const id = row.id === undefined || row.id === null ? "" : String(row.id);
    if (!/^[0-9]{5,32}$/.test(id) || !row.name || !row.access_token) return [];
    const tasks = Array.isArray(row.tasks) ? row.tasks.filter((task) => typeof task === "string") : [];
    return [{ id, name: row.name, tasks, accessToken: row.access_token }];
  });
}

async function accountPages(fetchImpl: FetchLike, version: string, userToken: string, fields: string) {
  const url = new URL(`https://graph.facebook.com/${version}/me/accounts`);
  url.searchParams.set("fields", fields);
  url.searchParams.set("access_token", userToken);
  try {
    return pagesFromBody(await graphGet(fetchImpl, url.toString()));
  } catch {
    return [];
  }
}

function pageIdsFromDebug(body: unknown) {
  const data = body && typeof body === "object" && "data" in body ? (body as { data?: { granular_scopes?: unknown } }).data : null;
  const scopes = data && Array.isArray(data.granular_scopes) ? data.granular_scopes : [];
  const ids = new Set<string>();
  for (const scope of scopes) {
    if (!scope || typeof scope !== "object") continue;
    const row = scope as { scope?: string; target_ids?: unknown };
    if (!row.scope?.startsWith("pages_")) continue;
    if (!Array.isArray(row.target_ids)) continue;
    for (const id of row.target_ids) {
      const value = String(id);
      if (/^[0-9]{5,32}$/.test(value)) ids.add(value);
    }
  }
  return [...ids];
}

async function pageById(fetchImpl: FetchLike, version: string, userToken: string, id: string, fields: string) {
  const url = new URL(`https://graph.facebook.com/${version}/${id}`);
  url.searchParams.set("fields", fields);
  url.searchParams.set("access_token", userToken);
  try {
    const body = await graphGet(fetchImpl, url.toString());
    return pagesFromBody({ data: [body] })[0] ?? null;
  } catch {
    return null;
  }
}

export async function listPages(input: { userToken: string; graphVersion?: string; fetchImpl: FetchLike }): Promise<PageCandidate[]> {
  const version = input.graphVersion ?? GRAPH_VERSION;
  return accountPages(input.fetchImpl, version, input.userToken, "id,name,access_token,tasks");
}

/** `/me/accounts` can be empty after the person picks a Page. The login token still names that Page. */
export async function listManagedPages(input: {
  userToken: string;
  appId: string;
  appSecret: string;
  graphVersion?: string;
  fetchImpl: FetchLike;
}): Promise<PageCandidate[]> {
  const version = input.graphVersion ?? GRAPH_VERSION;
  const listed = await accountPages(input.fetchImpl, version, input.userToken, "id,name,access_token,tasks");
  if (listed.length > 0) return listed;
  const plain = await accountPages(input.fetchImpl, version, input.userToken, "id,name,access_token");
  if (plain.length > 0) return plain;

  const debugUrl = new URL(`https://graph.facebook.com/${version}/debug_token`);
  debugUrl.searchParams.set("input_token", input.userToken);
  debugUrl.searchParams.set("access_token", `${input.appId}|${input.appSecret}`);
  let ids: string[] = [];
  try {
    ids = pageIdsFromDebug(await graphGet(input.fetchImpl, debugUrl.toString()));
  } catch {
    return [];
  }
  const pages: PageCandidate[] = [];
  for (const id of ids.slice(0, 25)) {
    const withTasks = await pageById(input.fetchImpl, version, input.userToken, id, "id,name,access_token,tasks");
    const page = withTasks ?? (await pageById(input.fetchImpl, version, input.userToken, id, "id,name,access_token"));
    if (page) pages.push(page);
  }
  return pages;
}

/** New Pages often omit `tasks`. An empty list is not a refusal. A listed set without CREATE_CONTENT is. */
export function pageCanCreate(tasks: string[]) {
  return tasks.length === 0 || tasks.includes(REQUIRED_PAGE_TASK);
}

export function tasksForStorage(tasks: string[]) {
  if (tasks.includes(REQUIRED_PAGE_TASK)) return tasks;
  if (tasks.length === 0) return [REQUIRED_PAGE_TASK];
  return tasks;
}

export function toPublicPages(pages: PageCandidate[]): PublicPage[] {
  return pages.map((page) => ({
    id: page.id,
    name: page.name,
    tasks: page.tasks,
    canCreate: pageCanCreate(page.tasks),
  }));
}

export function pageForSelection(pages: PageCandidate[], pageId: string) {
  const page = pages.find((item) => item.id === pageId);
  if (!page) throw new MetaRequestError("not_found", "That Page is not in this connection.");
  if (!pageCanCreate(page.tasks)) {
    throw new MetaRequestError("insufficient_page_task", "That Page is missing the Create content task.");
  }
  return page;
}

/** Stage 10 has no publish call. Stage 11 is the first place a photo request may exist. */
export function refuseMetaPublish(): never {
  throw new MetaRequestError("meta_publish_disabled", "Publishing to Facebook is off.");
}
