import "server-only";

import {
  createOAuthState,
  decodeTokenKey,
  encryptSecret,
  exchangeThreadsCode,
  hashOAuthState,
  MetaRequestError,
  oauthExpiry,
  threadsAuthorizeUrl,
  threadsOAuthState,
} from "@pulse/meta";

import { apiError, requireSession } from "./content-http";
import { metaDatabaseError, metaSetup } from "./meta-server";

type ThreadsFetch = Parameters<typeof exchangeThreadsCode>[0]["fetchImpl"];

export function threadsSetup(env: Record<string, string | undefined>) {
  const appId = env.THREADS_APP_ID?.trim() ?? "";
  const appSecret = env.THREADS_APP_SECRET?.trim() ?? "";
  const key = env.META_TOKEN_ENCRYPTION_KEY?.trim() ?? "";
  const redirectUri = metaSetup(env).redirectUri;
  return {
    ready: Boolean(appId && appSecret && key),
    appId,
    appSecret,
    key,
    redirectUri,
  };
}

function setupError() {
  return apiError("threads_not_configured", "Threads connection is not set up on the server. No Threads account is connected.", 503);
}

function threadsFailure(error: unknown) {
  if (error instanceof MetaRequestError) return apiError(error.code, error.message);
  return apiError("threads_unavailable", "Threads could not be reached.");
}

export async function startThreadsConnect(brandId: string) {
  const setup = threadsSetup(process.env);
  if (!setup.ready) return setupError();
  const session = await requireSession();
  if ("error" in session) return session.error ?? apiError("unauthorized", "Sign in required.", 401);
  const state = threadsOAuthState(createOAuthState());
  const { error } = await session.supabase.rpc("begin_meta_oauth", {
    p_brand_id: brandId,
    p_state_hash: hashOAuthState(state),
    p_expires_at: oauthExpiry(),
  });
  if (error) return metaDatabaseError(error);
  return Response.json({
    authorizeUrl: threadsAuthorizeUrl({
      appId: setup.appId,
      redirectUri: setup.redirectUri,
      state,
    }),
  });
}

export async function finishThreadsCallback(
  input: { code: string | null; state: string | null; error: string | null },
  fetchImpl?: ThreadsFetch,
): Promise<Response> {
  const session = await requireSession();
  if ("error" in session) return session.error ?? apiError("unauthorized", "Sign in required.", 401);
  if (!input.state) return apiError("state_not_found", "That Threads connection request was not found.");
  const hash = hashOAuthState(input.state);
  if (input.error) {
    await session.supabase.rpc("open_meta_oauth", { p_state_hash: hash });
    return apiError("threads_denied", "Threads login was cancelled.");
  }
  if (!input.code) return apiError("validation", "Threads did not return a login code.");
  const setup = threadsSetup(process.env);
  if (!setup.ready) return setupError();
  const opened = await session.supabase.rpc("open_meta_oauth", { p_state_hash: hash });
  if (opened.error) return metaDatabaseError(opened.error);
  const brandId = (opened.data as { brandId?: string } | null)?.brandId;
  if (!brandId) return apiError("state_not_found", "That Threads connection request was not found.");
  try {
    const exchanged = await exchangeThreadsCode({
      appId: setup.appId,
      appSecret: setup.appSecret,
      redirectUri: setup.redirectUri,
      code: input.code,
      fetchImpl: fetchImpl ?? fetch,
    });
    const saved = await session.supabase.rpc("save_threads_connection", {
      p_state_hash: hash,
      p_brand_id: brandId,
      p_threads_user_id: exchanged.profile.id,
      p_username: exchanged.profile.username,
      p_name: exchanged.profile.name,
      p_ciphertext: encryptSecret(exchanged.accessToken, decodeTokenKey(setup.key)),
      p_expires_at: new Date(Date.now() + exchanged.expiresIn * 1000).toISOString(),
    });
    if (saved.error) return metaDatabaseError(saved.error);
    return Response.json({ connected: true });
  } catch (error) {
    return threadsFailure(error);
  }
}

export async function disconnectThreads(brandId: string) {
  const session = await requireSession();
  if ("error" in session) return session.error ?? apiError("unauthorized", "Sign in required.", 401);
  const { error } = await session.supabase.rpc("disconnect_threads_connection", { p_brand_id: brandId });
  if (error) return metaDatabaseError(error);
  return Response.json({ disconnected: true });
}
