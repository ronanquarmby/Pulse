import "server-only";

import { isThreadsOAuthState } from "@pulse/meta";

import { finishMetaCallback } from "./meta-server";
import { finishThreadsCallback } from "./threads-server";

function appOrigin(requestUrl: string) {
  const configured = process.env.META_REDIRECT_URI?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      return configured.replace(/\/$/, "");
    }
  }
  return new URL(requestUrl).origin;
}

export async function oauthReturn(request: Request) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state");
  if (isThreadsOAuthState(state)) return threadsReturn(request);
  return facebookReturn(request);
}

async function facebookReturn(request: Request) {
  const url = new URL(request.url);
  const origin = appOrigin(request.url);
  const result = await finishMetaCallback({
    code: url.searchParams.get("code"),
    state: url.searchParams.get("state"),
    error: url.searchParams.get("error"),
  });
  if (result.status === 401) {
    const login = new URL("/login", origin);
    login.searchParams.set("next", "/app/settings");
    return Response.redirect(login);
  }
  const next = new URL("/app/settings", origin);
  if (result.ok) {
    const body = (await result.json()) as { state?: string; connected?: boolean; error?: { code?: string } };
    if (body.state) {
      next.searchParams.set("meta", "choose");
      next.searchParams.set("state", body.state);
    } else if (body.connected) {
      next.searchParams.set("meta", "connected");
    } else if (body.error?.code) {
      next.searchParams.set("meta", body.error.code);
    }
  } else {
    const body = (await result.json()) as { error?: { code?: string } };
    next.searchParams.set("meta", body.error?.code ?? "meta_unavailable");
  }
  return Response.redirect(next);
}

async function threadsReturn(request: Request) {
  const url = new URL(request.url);
  const origin = appOrigin(request.url);
  const result = await finishThreadsCallback({
    code: url.searchParams.get("code"),
    state: url.searchParams.get("state"),
    error: url.searchParams.get("error"),
  });
  if (result.status === 401) {
    const login = new URL("/login", origin);
    login.searchParams.set("next", "/app/settings");
    return Response.redirect(login);
  }
  const next = new URL("/app/settings", origin);
  const body = (await result.json()) as { connected?: boolean; error?: { code?: string } };
  next.searchParams.set("threads", body.connected ? "connected" : (body.error?.code ?? "threads_unavailable"));
  return Response.redirect(next);
}
