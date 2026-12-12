import "server-only";

import {
  authorizeUrl,
  callbackError,
  createOAuthState,
  decodeTokenKey,
  decryptSecret,
  encryptSecret,
  exchangeCode,
  hashOAuthState,
  listManagedPages,
  MetaRequestError,
  oauthExpiry,
  pageCanCreate,
  pageForSelection,
  tasksForStorage,
  PAGE_SCOPES,
  toPublicPages,
  type PageCandidate,
} from "@pulse/meta";

import { apiError, databaseError, requireSession } from "./content-http";
import { refreshConnectedPageSummary } from "./refresh-page-summary";

export function metaDatabaseError(error: { message: string }) {
  if (/could not find the function|schema cache|does not exist/i.test(error.message)) {
    return apiError(
      "unavailable",
      "Facebook connection storage is not available until the reviewed migration is applied.",
      503,
    );
  }
  return databaseError(error);
}

type FetchLike = (input: string, init?: { method?: string }) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

export function metaSetup(env: Record<string, string | undefined>) {
  const appId = env.META_APP_ID?.trim() ?? "";
  const appSecret = env.META_APP_SECRET?.trim() ?? "";
  const key = env.META_TOKEN_ENCRYPTION_KEY?.trim() ?? "";
  const appUrl = env.NEXT_PUBLIC_APP_URL?.trim() || "http://127.0.0.1:3107";
  const redirectUri = env.META_REDIRECT_URI?.trim() || `${appUrl.replace(/\/$/, "")}/api/meta/callback`;
  const graphVersion = env.META_GRAPH_VERSION?.trim() || "v27.0";
  const configId = env.META_LOGIN_CONFIG_ID?.trim() || undefined;
  return {
    ready: Boolean(appId && appSecret && key),
    appId,
    appSecret,
    key,
    redirectUri,
    graphVersion,
    configId,
    scopes: PAGE_SCOPES,
  };
}

function setupError() {
  return apiError(
    "meta_not_configured",
    "Facebook connection is not set up on the server. No Page is connected.",
    503,
  );
}

function metaFailure(error: unknown) {
  if (error instanceof MetaRequestError) return apiError(error.code, error.message);
  return apiError("meta_unavailable", "Facebook could not be reached.");
}

export async function startMetaConnect(brandId: string) {
  const setup = metaSetup(process.env);
  if (!setup.ready) return setupError();
  const session = await requireSession();
  if ("error" in session) return session.error ?? apiError("unauthorized", "Sign in required.", 401);
  const state = createOAuthState();
  const { error } = await session.supabase.rpc("begin_meta_oauth", {
    p_brand_id: brandId,
    p_state_hash: hashOAuthState(state),
    p_expires_at: oauthExpiry(),
  });
  if (error) return metaDatabaseError(error);
  return Response.json({
    authorizeUrl: authorizeUrl({
      appId: setup.appId,
      redirectUri: setup.redirectUri,
      state,
      graphVersion: setup.graphVersion,
      configId: setup.configId,
    }),
  });
}

export async function finishMetaCallback(
  input: { code: string | null; state: string | null; error: string | null },
  fetchImpl: FetchLike = fetch as FetchLike,
): Promise<Response> {
  const denied = callbackError(input.error);
  const session = await requireSession();
  if ("error" in session) return session.error ?? apiError("unauthorized", "Sign in required.", 401);
  if (!input.state) return apiError("state_not_found", "That Facebook connection request was not found.");
  const hash = hashOAuthState(input.state);
  if (denied) {
    const opened = await session.supabase.rpc("open_meta_oauth", { p_state_hash: hash });
    if (opened.error) return metaDatabaseError(opened.error);
    return apiError(denied, "Facebook login was cancelled.");
  }
  if (!input.code) return apiError("validation", "Facebook did not return a login code.");
  const setup = metaSetup(process.env);
  if (!setup.ready) return setupError();
  const opened = await session.supabase.rpc("open_meta_oauth", { p_state_hash: hash });
  if (opened.error) return metaDatabaseError(opened.error);
  try {
    const key = decodeTokenKey(setup.key);
    const user = await exchangeCode({
      appId: setup.appId,
      appSecret: setup.appSecret,
      redirectUri: setup.redirectUri,
      code: input.code,
      graphVersion: setup.graphVersion,
      fetchImpl,
    });
    const pages = await listManagedPages({
      userToken: user.accessToken,
      appId: setup.appId,
      appSecret: setup.appSecret,
      graphVersion: setup.graphVersion,
      fetchImpl,
    });
    if (pages.length === 0) {
      return apiError("no_pages", "Facebook signed you in, but it did not return a Page. No Page was saved.");
    }
    const saved = await session.supabase.rpc("save_meta_candidates", {
      p_state_hash: hash,
      p_ciphertext: encryptSecret(JSON.stringify(pages), key),
    });
    if (saved.error) return metaDatabaseError(saved.error);
    const openedBody = opened.data as { brandId?: string } | null;
    const only = pages.length === 1 ? pages[0] : null;
    if (only && pageCanCreate(only.tasks) && openedBody?.brandId) {
      const chosen = await chooseMetaPage({ brandId: openedBody.brandId, state: input.state, pageId: only.id });
      if (chosen.ok) return Response.json({ connected: true });
    }
    return Response.json({ state: input.state, pages: toPublicPages(pages) });
  } catch (error) {
    return metaFailure(error);
  }
}

export async function readMetaCandidates(state: string) {
  const setup = metaSetup(process.env);
  if (!setup.ready) return { pages: [] as ReturnType<typeof toPublicPages>, error: null };
  const session = await requireSession();
  if ("error" in session) return { pages: [], error: session.error };
  const row = await session.supabase.rpc("read_meta_candidates", { p_state_hash: hashOAuthState(state) });
  if (row.error || !row.data) return { pages: [], error: row.error ? metaDatabaseError(row.error) : null };
  try {
    const pages = JSON.parse(decryptSecret(row.data, decodeTokenKey(setup.key))) as PageCandidate[];
    return { pages: toPublicPages(pages), error: null };
  } catch (error) {
    return { pages: [], error: metaFailure(error) };
  }
}

export async function chooseMetaPage(input: { brandId: string; state: string; pageId: string }) {
  const setup = metaSetup(process.env);
  if (!setup.ready) return setupError();
  const session = await requireSession();
  if ("error" in session) return session.error ?? apiError("unauthorized", "Sign in required.", 401);
  const hash = hashOAuthState(input.state);
  const row = await session.supabase.rpc("read_meta_candidates", { p_state_hash: hash });
  if (row.error) return metaDatabaseError(row.error);
  if (!row.data) return apiError("state_not_found", "That Facebook connection request was not found.");
  try {
    const key = decodeTokenKey(setup.key);
    const pages = JSON.parse(decryptSecret(row.data, key)) as PageCandidate[];
    const page = pageForSelection(pages, input.pageId);
    const expires = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await session.supabase.rpc("select_meta_page", {
      p_state_hash: hash,
      p_brand_id: input.brandId,
      p_meta_page_id: page.id,
      p_name: page.name,
      p_tasks: tasksForStorage(page.tasks),
      p_permissions: PAGE_SCOPES,
      p_ciphertext: encryptSecret(page.accessToken, key),
      p_expires_at: expires,
    });
    if (error) return metaDatabaseError(error);
    await refreshConnectedPageSummary().catch(() => null);
    return Response.json({ id: data, connected: true });
  } catch (error) {
    return metaFailure(error);
  }
}
