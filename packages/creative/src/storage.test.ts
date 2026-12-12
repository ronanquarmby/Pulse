import { describe, expect, it } from "vitest";

import { MEDIA_URL_TTL_SECONDS } from "./images";
import { MemoryObjectStore, createSupabaseStore, publicStorageStatus } from "./storage";

const key = "org/00000000-0000-4000-8000-0000000000a1/brand/00000000-0000-4000-8000-0000000000b1/abc.png";

describe("object storage", () => {
  it("signs a local object for 900 seconds and hides the signing secret", async () => {
    const store = new MemoryObjectStore({ baseUrl: "http://127.0.0.1:3107", secret: "local-signing-secret", now: () => 1_700_000_000 });
    await store.put(key, Uint8Array.from([1, 2, 3]), "image/png");
    const signed = await store.signedGet(key);
    expect(signed.url).toContain("/api/media/signed");
    expect(signed.url).toContain("exp=1700000900");
    expect(signed.url).not.toContain("local-signing-secret");
    expect(MEDIA_URL_TTL_SECONDS).toBe(900);
    expect(await store.get(key)).toEqual(Uint8Array.from([1, 2, 3]));
  });

  it("uses Supabase storage and keeps the service role out of the public status", async () => {
    const status = publicStorageStatus({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-secret",
      R2_SECRET_ACCESS_KEY: "super-secret-value",
    });
    expect(status).toEqual({ mode: "supabase", bucket: "pulse-media", signedUrlTtlSeconds: 900 });
    expect(JSON.stringify(status)).not.toContain("service-role-secret");
    expect(JSON.stringify(status)).not.toContain("super-secret-value");
    expect(publicStorageStatus({ R2_BUCKET: "pulse-media" }).mode).toBe("local");

    const calls: string[] = [];
    const fetchImpl = async (url: string) => {
      calls.push(url);
      if (url.endsWith("/storage/v1/bucket")) return response(200, {});
      if (url.includes("/object/sign/")) return response(200, { signedURL: "/object/sign/pulse-media/file?token=abc" });
      if (url.includes("/storage/v1/object/")) return response(200, Uint8Array.from([1, 2, 3]));
      return response(500, {});
    };
    const store = createSupabaseStore({
      url: "https://example.supabase.co",
      serviceRoleKey: "service-role-secret",
      fetchImpl,
    });
    await store.put(key, Uint8Array.from([1, 2, 3]), "image/png");
    const signed = await store.signedGet(key);
    expect(signed.url).toBe("https://example.supabase.co/storage/v1/object/sign/pulse-media/file?token=abc");
    expect(signed.url).not.toContain("service-role-secret");
    expect(calls.some((url) => url.includes("/storage/v1/bucket"))).toBe(true);
    expect(await store.get(key)).toEqual(Uint8Array.from([1, 2, 3]));
  });
});

function response(status: number, body: unknown) {
  const bytes = body instanceof Uint8Array ? body : new TextEncoder().encode(JSON.stringify(body));
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => (typeof body === "string" ? body : JSON.stringify(body)),
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  };
}