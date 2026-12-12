import { describe, expect, it } from "vitest";

import { LiveImageError, planLiveImage, requestLiveImage, type LiveImageJob } from "./live-image";

const job: LiveImageJob = {
  model: "recraft-v4-1-pro",
  prompt: "A storefront at dusk",
  requestKey: "11111111-1111-1111-1111-111111111111",
  estimatedUsd: 0.252,
  settings: { resolution: "2k", aspect: "4:5", batch: 1 },
};

describe("planLiveImage", () => {
  it("sends one priced image to the documented endpoint", () => {
    expect(planLiveImage(job)).toEqual({
      action: "send",
      endpoint: "https://api.higgsfield.ai/recraft/v4.1/pro/text-to-image",
      body: { prompt: "A storefront at dusk", resolution: "2k", aspect_ratio: "4:5" },
    });
  });

  it("holds a batch, a reference, an unpriced job, and a model without a live request", () => {
    expect(planLiveImage({ ...job, settings: { batch: 4 } })).toMatchObject({ action: "hold", code: "failed" });
    expect(planLiveImage({ ...job, settings: { media: [{ role: "image" }] } })).toMatchObject({ message: /Nothing was sent/ });
    expect(planLiveImage({ ...job, estimatedUsd: 0 })).toMatchObject({ action: "hold" });
    expect(planLiveImage({ ...job, model: "soul-id" })).toMatchObject({ action: "hold" });
    expect(planLiveImage({ ...job, model: "chatgpt-image" })).toMatchObject({ action: "hold" });
    expect(planLiveImage({ ...job, model: "seedance-2" })).toMatchObject({ action: "hold" });
  });

  it("adds the saved Page context to the provider prompt", () => {
    const plan = planLiveImage({ ...job, settings: { ...job.settings, pageContext: "Page hashtags: Calls. Recent mix: 2 images, 0 videos." } });
    expect(plan).toMatchObject({
      action: "send",
      body: { prompt: "A storefront at dusk\n\nPage hashtags: Calls. Recent mix: 2 images, 0 videos." },
    });
  });

  it("picks the marketing workflow endpoint", () => {
    const plan = planLiveImage({ ...job, model: "marketing-studio-image", settings: { workflow: "2.5 Flare", quality: "high" } });
    expect(plan).toMatchObject({ endpoint: "https://api.higgsfield.ai/marketing-studio/image/flare" });
  });
});

describe("requestLiveImage", () => {
  const secret = "super-secret-value";
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, ...new Uint8Array(32)]);

  it("polls once, downloads the file without the credential, and keeps the secret out of the address", async () => {
    const calls: Array<{ url: string; authorization: string | null }> = [];
    const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
      const address = String(url);
      const headers = new Headers(init?.headers);
      calls.push({ url: address, authorization: headers.get("authorization") });
      if (address.endsWith("/text-to-image")) {
        return new Response(JSON.stringify({ status: "queued", status_url: "https://api.higgsfield.ai/requests/req-1/status" }), {
          status: 200,
        });
      }
      if (address.endsWith("/status")) {
        return new Response(JSON.stringify({ status: "completed", images: [{ url: "https://cdn.example/image.png" }] }), { status: 200 });
      }
      return new Response(png, { status: 200 });
    }) as typeof fetch;
    const result = await requestLiveImage(fetchImpl, {
      endpoint: "https://api.higgsfield.ai/recraft/v4.1/pro/text-to-image",
      body: { prompt: "A storefront at dusk" },
      idempotencyKey: job.requestKey,
      keyId: "key-id",
      keySecret: secret,
      pollLimit: 2,
    });
    expect(result.mime).toBe("image/png");
    expect(calls.map((call) => call.url)).toEqual([
      "https://api.higgsfield.ai/recraft/v4.1/pro/text-to-image",
      "https://api.higgsfield.ai/requests/req-1/status",
      "https://cdn.example/image.png",
    ]);
    expect(calls[0]?.url).not.toContain(secret);
    expect(calls[2]?.authorization).toBeNull();
    expect(calls[0]?.authorization).toBe(`Key key-id:${secret}`);
  });

  it("does not retry an invalid credential", async () => {
    let calls = 0;
    const fetchImpl = (async () => {
      calls += 1;
      return new Response(JSON.stringify({ detail: `bad ${secret}` }), { status: 401 });
    }) as typeof fetch;
    const error = await requestLiveImage(fetchImpl, {
      endpoint: "https://api.higgsfield.ai/z-image/turbo",
      body: { prompt: "A storefront" },
      idempotencyKey: job.requestKey,
      keyId: "key-id",
      keySecret: secret,
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(LiveImageError);
    expect(error).toMatchObject({ code: "unavailable" });
    expect((error as Error).message).not.toContain(secret);
    expect(calls).toBe(1);
  });

  it("treats a dropped submission as unclear and does not create a second order in that call", async () => {
    let calls = 0;
    const fetchImpl = (async () => {
      calls += 1;
      throw new Error("socket hang up");
    }) as typeof fetch;
    await expect(
      requestLiveImage(fetchImpl, {
        endpoint: "https://api.higgsfield.ai/z-image/turbo",
        body: { prompt: "A storefront" },
        idempotencyKey: job.requestKey,
        keyId: "key-id",
        keySecret: secret,
      }),
    ).rejects.toMatchObject({ code: "timeout" });
    expect(calls).toBe(1);
  });
});
