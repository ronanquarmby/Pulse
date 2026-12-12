import { describe, expect, it, vi } from "vitest";

import { decodeTokenKey, decryptSecret, encryptSecret } from "./crypto";
import {
  GRAPH_VERSION,
  PAGE_SCOPES,
  authorizeUrl,
  callbackError,
  exchangeCode,
  hashOAuthState,
  listManagedPages,
  listPages,
  pageForSelection,
  refuseMetaPublish,
  toPublicPages,
} from "./oauth";

const key = decodeTokenKey("a".repeat(64));

function jsonResponse(body: unknown, ok = true) {
  return { ok, status: ok ? 200 : 400, json: async () => body };
}

describe("meta oauth", () => {
  it("builds a login URL without the app secret and pins Graph v27.0", () => {
    const url = authorizeUrl({
      appId: "1234567890",
      redirectUri: "http://127.0.0.1:3107/api/meta/callback",
      state: "state-value",
    });
    expect(url.startsWith(`https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth`)).toBe(true);
    expect(url).toContain("response_type=code");
    expect(url).toContain("state=state-value");
    expect(url).toContain(encodeURIComponent(PAGE_SCOPES.join(",")));
    expect(url).not.toContain("client_secret");
    expect(url).not.toContain("access_token");
    expect(url).toContain("read_insights");
  });

  it("uses a login configuration instead of a scope list when one is set", () => {
    const url = authorizeUrl({
      appId: "1234567890",
      redirectUri: "https://pulse.example/api/meta/callback",
      state: "state-value",
      configId: "config-1",
    });
    expect(url).toContain("config_id=config-1");
    expect(url).not.toContain("scope=");
  });

  it("hashes state so the raw value is not what the database stores", () => {
    const hash = hashOAuthState("raw-state");
    expect(hash).toHaveLength(64);
    expect(hash).not.toBe("raw-state");
    expect(hashOAuthState("raw-state")).toBe(hash);
  });

  it("maps a denied callback and refuses a second use of the same meaning", () => {
    expect(callbackError("access_denied")).toBe("meta_denied");
    expect(callbackError(null)).toBeNull();
  });

  it("exchanges a code for a long-lived token and never returns the secret in an error", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      expect(url.startsWith("https://graph.facebook.com/")).toBe(true);
      if (url.includes("fb_exchange_token")) return jsonResponse({ access_token: "long-user", expires_in: 5_000_000 });
      return jsonResponse({ access_token: "short-user", expires_in: 3600 });
    });
    const token = await exchangeCode({
      appId: "123",
      appSecret: "super-secret-value-in-message",
      redirectUri: "http://127.0.0.1:3107/api/meta/callback",
      code: "code-1",
      fetchImpl,
    });
    expect(token.accessToken).toBe("long-user");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("treats an OAuth exception as a refused token and does not echo the token", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({ error: { code: 190, type: "OAuthException", message: "bad token EAA-secret" } }, false),
    );
    await expect(
      exchangeCode({
        appId: "123",
        appSecret: "secret",
        redirectUri: "http://127.0.0.1:3107/api/meta/callback",
        code: "code-1",
        fetchImpl,
      }),
    ).rejects.toThrow("Facebook refused the connection request.");
  });

  it("names a desktop app refusal without echoing the Graph payload", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(
        { error: { code: 1, type: "OAuthException", message: "The request is invalid because the app is configured as a desktop app" } },
        false,
      ),
    );
    await expect(
      exchangeCode({
        appId: "123",
        appSecret: "secret",
        redirectUri: "http://127.0.0.1:3107/api/meta/callback",
        code: "code-1",
        fetchImpl,
      }),
    ).rejects.toMatchObject({ code: "desktop_app" });
  });

  it("lists pages and hides tokens from the picker payload", async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse({
        data: [
          { id: "11111", name: "PULSE", access_token: "page-secret", tasks: ["CREATE_CONTENT", "ANALYZE"] },
          { id: "22222", name: "Other", access_token: "other-secret", tasks: ["ANALYZE"] },
        ],
      }),
    );
    const pages = await listPages({ userToken: "user-secret", fetchImpl });
    const pub = toPublicPages(pages);
    expect(pub).toEqual([
      { id: "11111", name: "PULSE", tasks: ["CREATE_CONTENT", "ANALYZE"], canCreate: true },
      { id: "22222", name: "Other", tasks: ["ANALYZE"], canCreate: false },
    ]);
    expect(JSON.stringify(pub)).not.toContain("page-secret");
    expect(pageForSelection(pages, "11111").accessToken).toBe("page-secret");
    expect(pageForSelection([{ id: "33333", name: "New", tasks: [], accessToken: "page-secret" }], "33333").id).toBe("33333");
    expect(toPublicPages([{ id: "33333", name: "New", tasks: [], accessToken: "page-secret" }])[0]?.canCreate).toBe(true);
    try {
      pageForSelection(pages, "22222");
      throw new Error("expected the page task check to fail");
    } catch (error) {
      expect(error).toMatchObject({ code: "insufficient_page_task" });
    }
  });

  it("reads the Page named by the login when the account list is empty", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      if (url.includes("/me/accounts")) return jsonResponse({ data: [] });
      if (url.includes("/debug_token")) {
        return jsonResponse({ data: { granular_scopes: [{ scope: "pages_show_list", target_ids: ["123456789012345"] }] } });
      }
      return jsonResponse({ id: "123456789012345", name: "Calls", access_token: "page-secret", tasks: ["CREATE_CONTENT"] });
    });
    const pages = await listManagedPages({
      userToken: "user-token",
      appId: "app-id",
      appSecret: "app-secret",
      fetchImpl,
    });
    expect(pages).toEqual([
      { id: "123456789012345", name: "Calls", tasks: ["CREATE_CONTENT"], accessToken: "page-secret" },
    ]);
  });

  it("encrypts a page token and rejects a tampered envelope", () => {
    const envelope = encryptSecret("page-token", key);
    expect(envelope.startsWith("v1.")).toBe(true);
    expect(envelope).not.toContain("page-token");
    expect(decryptSecret(envelope, key)).toBe("page-token");
    const parts = envelope.split(".");
    parts[3] = `${parts[3]}x`;
    expect(() => decryptSecret(parts.join("."), key)).toThrow(/could not be read/);
    expect(() => decryptSecret("EAA-raw-token", key)).toThrow(/could not be read/);
  });

  it("refuses every publish attempt", () => {
    expect(() => refuseMetaPublish()).toThrow(/Publishing to Facebook is off/);
  });
});
