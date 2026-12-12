import { MetaRequestError } from "./oauth";

const imageMimes = new Set(["image/jpeg", "image/png", "image/webp"]);

export type PublishFacts = {
  confirm: string;
  enableMetaPublish: boolean;
  publishMode: "mock" | "test_page" | "production";
  testPageId: string | null;
  pageId: string | null;
  connectionState: string | null;
  tasks: string[];
  state: string;
  revision: number;
  expectedRevision: number;
  approvedAt: string | null;
  assetState: string | null;
  mime: string | null;
  metaPostId: string | null;
  sameBrand: boolean;
};

export type PublishPlan =
  | { action: "send" }
  | { action: "refuse"; code: string; message: string };

const refused = {
  confirmation_required: "Confirm this one post before it can be sent.",
  forbidden: "That post belongs to a different brand.",
  already_published: "That post was already published. It was not sent again.",
  already_sending: "That post is already being sent. It was not sent again.",
  needs_review: "The result was unclear, so this post was not sent again.",
  not_approved: "A person approves this post before it can be published.",
  revision_conflict: "Someone else saved this post. Reload it and try again.",
  asset_not_ready: "The image is not ready.",
  invalid_image: "That file is not a readable JPEG, PNG, or WebP image.",
  page_unavailable: "That Page cannot receive this post.",
  insufficient_page_task: "That Page is missing the Create content task.",
  meta_publish_disabled: "Publishing to Facebook is off. Nothing was sent.",
  test_page_only: "Only the test Page can receive this post. Nothing was sent.",
  wrong_page: "That Page is not the test Page. Nothing was sent.",
} as const;

/** Server flags and the saved post decide. A client field cannot turn publishing on. */
export function publishDecision(facts: PublishFacts): PublishPlan {
  if (facts.confirm !== "publish-once") return refuse("confirmation_required");
  if (!facts.sameBrand) return refuse("forbidden");
  if (facts.metaPostId || facts.state === "published") return refuse("already_published");
  if (facts.state === "publishing") return refuse("already_sending");
  if (facts.state === "needs_review") return refuse("needs_review");
  if (facts.state !== "approved") return refuse("not_approved");
  if (facts.revision !== facts.expectedRevision) return refuse("revision_conflict");
  if (!facts.approvedAt) return refuse("not_approved");
  if (facts.assetState !== "ready") return refuse("asset_not_ready");
  if (!facts.mime || !imageMimes.has(facts.mime)) return refuse("invalid_image");
  if (facts.connectionState !== "connected" || !facts.pageId) return refuse("page_unavailable");
  if (!facts.tasks.includes("CREATE_CONTENT")) return refuse("insufficient_page_task");
  if (!facts.enableMetaPublish || facts.publishMode === "mock") return refuse("meta_publish_disabled");
  if (facts.publishMode !== "test_page") return refuse("test_page_only");
  if (!facts.testPageId || facts.pageId !== facts.testPageId) return refuse("wrong_page");
  return { action: "send" };
}

function refuse(code: keyof typeof refused): PublishPlan {
  return { action: "refuse", code, message: refused[code] };
}

export function imageBytesReady(bytes: Uint8Array | null): bytes is Uint8Array {
  return bytes !== null && bytes.byteLength > 0;
}

/** One database row may proceed to Graph. Zero or more than one means another attempt won. */
export function publishClaimAllows(rowCount: number) {
  return rowCount === 1;
}

const filenames = {
  "image/jpeg": "photo.jpg",
  "image/png": "photo.png",
  "image/webp": "photo.webp",
} as const;

export async function publishPagePhoto(
  fetchImpl: typeof fetch,
  input: {
    graphVersion: string;
    pageId: string;
    accessToken: string;
    caption: string;
    bytes: Uint8Array;
    mime: string;
  },
) {
  if (!/^[0-9]{5,32}$/.test(input.pageId)) {
    throw new MetaRequestError("wrong_page", refused.wrong_page);
  }
  if (!imageMimes.has(input.mime)) {
    throw new MetaRequestError("invalid_image", refused.invalid_image);
  }
  if (input.accessToken.length < 8) {
    throw new MetaRequestError("token_refused", "Facebook refused the Page token.");
  }
  const form = new FormData();
  const buffer = input.bytes.buffer.slice(
    input.bytes.byteOffset,
    input.bytes.byteOffset + input.bytes.byteLength,
  ) as ArrayBuffer;
  form.set("source", new Blob([buffer], { type: input.mime }), filenames[input.mime as keyof typeof filenames]);
  form.set("caption", input.caption);
  form.set("published", "true");
  form.set("access_token", input.accessToken);
  let response: Response;
  try {
    response = await fetchImpl(`https://graph.facebook.com/${input.graphVersion}/${input.pageId}/photos`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new MetaRequestError("ambiguous_publish", refused.needs_review);
  }
  const body = (await response.json().catch(() => null)) as {
    id?: unknown;
    post_id?: unknown;
    error?: { code?: number; message?: string };
  } | null;
  if (response.ok && typeof body?.id === "string" && /^[0-9_]{5,80}$/.test(body.id)) {
    const postId = typeof body.post_id === "string" && /^[0-9_]{5,80}$/.test(body.post_id) ? body.post_id : null;
    return { photoId: body.id, postId };
  }
  if (!response.ok && body?.error && response.status < 500) {
    const code = body.error.code;
    if (code === 190) throw new MetaRequestError("token_refused", "Facebook refused the Page token.");
    if (code === 10 || code === 200 || code === 283) {
      throw new MetaRequestError("insufficient_page_task", refused.insufficient_page_task);
    }
    throw new MetaRequestError("meta_denied", "Facebook refused this photo.");
  }
  throw new MetaRequestError("ambiguous_publish", refused.needs_review);
}
