import { describe, expect, it, vi } from "vitest";

import { MetaRequestError } from "./oauth";
import { exchangeThreadsCode, isThreadsOAuthState, threadsAuthorizeUrl, threadsOAuthState, threadsProfileFromBody } from "./threads";

describe("threads login", () => {
  it("marks a Threads login so it can share the Facebook callback", () => {
    const state = threadsOAuthState("state-value");
    expect(isThreadsOAuthState(state)).toBe(true);
    expect(isThreadsOAuthState("state-value")).toBe(false);
    expect(state.startsWith("threads.")).toBe(true);
  });

  it("builds a login URL without the app secret", () => {
    const url = threadsAuthorizeUrl({
      appId: "1440593671243658",
      redirectUri: "https://localhost:3107/api/threads/callback",
      state: "state-value",
    });
    expect(url.startsWith("https://threads.net/oauth/authorize")).toBe(true);
    expect(url).toContain("scope=threads_basic");
    expect(url).toContain("state=state-value");
    expect(url).not.toContain("client_secret");
    expect(url).not.toContain("access_token");
    expect(url).not.toContain("threads_content_publish");
  });

  it("reads a profile and ignores a token field", () => {
    expect(threadsProfileFromBody({ id: "123456789012345", username: "@calls", name: "Calls", access_token: "secret" })).toEqual({
      id: "123456789012345",
      username: "calls",
      name: "Calls",
    });
  });

  it("exchanges a code and does not echo the secret when Threads refuses", async () => {
    const fetchImpl = vi.fn(async () => ({ ok: false, status: 400, json: async () => ({ error: { message: "super-secret-value" } }) }));
    await expect(
      exchangeThreadsCode({
        appId: "1440593671243658",
        appSecret: "super-secret-value",
        redirectUri: "https://localhost:3107/api/threads/callback",
        code: "code-1",
        fetchImpl,
      }),
    ).rejects.toBeInstanceOf(MetaRequestError);
    await expect(
      exchangeThreadsCode({
        appId: "1440593671243658",
        appSecret: "super-secret-value",
        redirectUri: "https://localhost:3107/api/threads/callback",
        code: "code-1",
        fetchImpl,
      }),
    ).rejects.toThrow("Threads refused the connection request.");
  });
});
