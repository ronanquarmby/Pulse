import { describe, expect, it } from "vitest";

import { MetaRequestError } from "./oauth";
import { imageBytesReady, publishClaimAllows, publishDecision, publishPagePhoto, type PublishFacts } from "./photo";

const ready: PublishFacts = {
  confirm: "publish-once",
  enableMetaPublish: true,
  publishMode: "test_page",
  testPageId: "1401377769715600",
  pageId: "1401377769715600",
  connectionState: "connected",
  tasks: ["CREATE_CONTENT"],
  state: "approved",
  revision: 2,
  expectedRevision: 2,
  approvedAt: "2026-12-11T00:00:00.000Z",
  assetState: "ready",
  mime: "image/jpeg",
  metaPostId: null,
  sameBrand: true,
};

describe("publishDecision", () => {
  it("allows one confirmed approved image on the exact test Page", () => {
    expect(publishDecision(ready)).toEqual({ action: "send" });
  });

  it("refuses when publishing is off, mocked, or aimed at production", () => {
    expect(publishDecision({ ...ready, enableMetaPublish: false }).action).toBe("refuse");
    expect(publishDecision({ ...ready, publishMode: "mock" })).toMatchObject({ code: "meta_publish_disabled" });
    expect(publishDecision({ ...ready, publishMode: "production" })).toMatchObject({ code: "test_page_only" });
  });

  it("refuses a revoked Page, a missing task, and the wrong Page", () => {
    expect(publishDecision({ ...ready, connectionState: "revoked" })).toMatchObject({ code: "page_unavailable" });
    expect(publishDecision({ ...ready, tasks: [] })).toMatchObject({ code: "insufficient_page_task" });
    expect(publishDecision({ ...ready, tasks: ["MODERATE"] })).toMatchObject({ code: "insufficient_page_task" });
    expect(publishDecision({ ...ready, pageId: "999999999999999" })).toMatchObject({ code: "wrong_page" });
  });

  it("refuses an unapproved post, a stale revision, and an image that is not ready", () => {
    expect(publishDecision({ ...ready, state: "draft" })).toMatchObject({ code: "not_approved" });
    expect(publishDecision({ ...ready, approvedAt: null })).toMatchObject({ code: "not_approved" });
    expect(publishDecision({ ...ready, expectedRevision: 1 })).toMatchObject({ code: "revision_conflict" });
    expect(publishDecision({ ...ready, assetState: "pending" })).toMatchObject({ code: "asset_not_ready" });
    expect(publishDecision({ ...ready, mime: "image/svg+xml" })).toMatchObject({ code: "invalid_image" });
    expect(publishDecision({ ...ready, sameBrand: false })).toMatchObject({ code: "forbidden" });
    expect(publishDecision({ ...ready, confirm: "yes" })).toMatchObject({ code: "confirmation_required" });
  });

  it("does not send a duplicate, a replay, or a post already awaiting review", () => {
    expect(publishDecision({ ...ready, metaPostId: "140_122" })).toMatchObject({ code: "already_published" });
    expect(publishDecision({ ...ready, state: "published" })).toMatchObject({ code: "already_published" });
    expect(publishDecision({ ...ready, state: "publishing" })).toMatchObject({ code: "already_sending" });
    expect(publishDecision({ ...ready, state: "needs_review" })).toMatchObject({ code: "needs_review" });
  });
});

describe("publish claim and image bytes", () => {
  it("lets one claim through and stops a competing attempt", () => {
    expect(publishClaimAllows(1)).toBe(true);
    expect(publishClaimAllows(0)).toBe(false);
    expect(publishClaimAllows(2)).toBe(false);
  });

  it("treats a missing or empty image as unavailable", () => {
    expect(imageBytesReady(null)).toBe(false);
    expect(imageBytesReady(new Uint8Array())).toBe(false);
    expect(imageBytesReady(new Uint8Array([1, 2, 3]))).toBe(true);
  });
});

describe("publishPagePhoto", () => {
  const input = {
    graphVersion: "v27.0",
    pageId: "1401377769715600",
    accessToken: "page-token-secret",
    caption: "Approved test caption",
    bytes: new Uint8Array([1, 2, 3, 4]),
    mime: "image/jpeg",
  };

  it("posts the image bytes once and keeps the token out of the URL", async () => {
    const calls: Array<{ url: string; body: FormData }> = [];
    const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), body: init?.body as FormData });
      return new Response(JSON.stringify({ id: "122127195291500530", post_id: "1401377769715600_122127195321500530" }), {
        status: 200,
      });
    }) as typeof fetch;
    const result = await publishPagePhoto(fetchImpl, input);
    expect(result).toEqual({
      photoId: "122127195291500530",
      postId: "1401377769715600_122127195321500530",
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe("https://graph.facebook.com/v27.0/1401377769715600/photos");
    expect(calls[0]?.url).not.toContain("page-token-secret");
    expect(calls[0]?.body.get("access_token")).toBe("page-token-secret");
    expect(calls[0]?.body.get("caption")).toBe("Approved test caption");
    expect(calls[0]?.body.get("published")).toBe("true");
    expect(calls[0]?.body.get("source")).toBeInstanceOf(Blob);
  });

  it("redacts an invalid token and does not retry", async () => {
    let calls = 0;
    const fetchImpl = (async () => {
      calls += 1;
      return new Response(JSON.stringify({ error: { code: 190, message: "bad page-token-secret" } }), { status: 400 });
    }) as typeof fetch;
    await expect(publishPagePhoto(fetchImpl, input)).rejects.toMatchObject({
      code: "token_refused",
      message: "Facebook refused the Page token.",
    });
    expect(calls).toBe(1);
  });

  it("treats a timeout after the request as ambiguous and does not call Graph again", async () => {
    let calls = 0;
    const fetchImpl = (async () => {
      calls += 1;
      throw Object.assign(new Error("The operation was aborted"), { name: "AbortError" });
    }) as typeof fetch;
    const error = await publishPagePhoto(fetchImpl, input).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(MetaRequestError);
    expect(error).toMatchObject({ code: "ambiguous_publish" });
    expect((error as Error).message).not.toContain("page-token-secret");
    expect(calls).toBe(1);
  });

  it("treats an unclear server response as ambiguous", async () => {
    let calls = 0;
    const fetchImpl = (async () => {
      calls += 1;
      return new Response("upstream", { status: 500 });
    }) as typeof fetch;
    await expect(publishPagePhoto(fetchImpl, input)).rejects.toMatchObject({ code: "ambiguous_publish" });
    expect(calls).toBe(1);
  });
});
