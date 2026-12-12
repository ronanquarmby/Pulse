import { parseEnv } from "@pulse/core";
import { publishOnceSchema } from "@pulse/db/content";
import {
  MetaRequestError,
  imageBytesReady,
  publishClaimAllows,
  publishDecision,
  publishPagePhoto,
} from "@pulse/meta";

import { assetStorage } from "@/lib/asset-store";
import { apiError, requireSession } from "@/lib/content-http";
import { readPageAccessToken } from "@/lib/page-token";
import { createSupabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const unclear = "The result was unclear, so this post was not sent again.";

async function recordAttempt(
  admin: ReturnType<typeof createSupabaseAdmin>,
  jobId: string,
  outcome: "sent" | "ambiguous" | "failed" | "needs_review",
  status: "succeeded" | "needs_review" | "dead",
  traceId: string,
  detail: { photoId?: string; postId?: string; note?: string },
) {
  await admin
    .from("publish_jobs")
    .update({
      status,
      lease_owner: null,
      lease_until: null,
      last_error_code: outcome === "sent" ? null : outcome,
      last_error_text: detail.note ?? null,
    })
    .eq("id", jobId);
  await admin.from("publish_attempts").insert({
    job_id: jobId,
    meta_request_id: traceId,
    outcome,
    details: detail,
  });
}

function taskList(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

export async function POST(request: Request, context: { params: Promise<{ postId: string }> }) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const { postId } = await context.params;
  const parsed = publishOnceSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("confirmation_required", "Confirm this one post before it can be sent.");

  let env: ReturnType<typeof parseEnv>;
  try {
    env = parseEnv(process.env);
  } catch {
    return apiError("meta_not_configured", "Facebook connection is not set up on the server.", 503);
  }

  const post = await session.supabase
    .from("posts")
    .select("id, caption, state, revision, approved_at, asset_id, brand_id, facebook_page_id, meta_post_id")
    .eq("id", postId)
    .maybeSingle();
  if (post.error || !post.data) return apiError("not_found", "That record was not found.");

  const brand = await session.supabase
    .from("brands")
    .select("organization_id")
    .eq("id", post.data.brand_id)
    .maybeSingle();
  const member = brand.data
    ? await session.supabase
        .from("organization_members")
        .select("role")
        .eq("organization_id", brand.data.organization_id)
        .eq("user_id", session.user.id)
        .maybeSingle()
    : { data: null };
  if (member.data?.role !== "owner" && member.data?.role !== "editor") {
    return apiError("forbidden", "This action needs a higher role in the organization.");
  }

  const page = post.data.facebook_page_id
    ? await session.supabase
        .from("facebook_pages")
        .select("id, meta_page_id, brand_id, connection_state, page_tasks")
        .eq("id", post.data.facebook_page_id)
        .maybeSingle()
    : await session.supabase
        .from("facebook_pages")
        .select("id, meta_page_id, brand_id, connection_state, page_tasks")
        .eq("brand_id", post.data.brand_id)
        .eq("connection_state", "connected")
        .limit(1)
        .maybeSingle();
  const asset = post.data.asset_id
    ? await session.supabase
        .from("assets")
        .select("storage_key, mime_type, state, brand_id")
        .eq("id", post.data.asset_id)
        .maybeSingle()
    : { data: null };

  const plan = publishDecision({
    confirm: parsed.data.confirm,
    enableMetaPublish: env.enableMetaPublish,
    publishMode: env.publishMode,
    testPageId: env.metaTestPageId,
    pageId: page.data?.meta_page_id ?? null,
    connectionState: page.data?.connection_state ?? null,
    tasks: taskList(page.data?.page_tasks),
    state: post.data.state,
    revision: post.data.revision,
    expectedRevision: parsed.data.expectedRevision,
    approvedAt: post.data.approved_at,
    assetState: asset.data?.state ?? null,
    mime: asset.data?.mime_type ?? null,
    metaPostId: post.data.meta_post_id,
    sameBrand:
      (page.data ? page.data.brand_id === post.data.brand_id : true) &&
      (asset.data ? asset.data.brand_id === post.data.brand_id : true),
  });
  if (plan.action === "refuse") return apiError(plan.code, plan.message);
  if (!page.data || !asset.data?.storage_key || !asset.data.mime_type) {
    return apiError("page_unavailable", "That Page cannot receive this post.");
  }

  const token = await readPageAccessToken(page.data.id);
  if (!token) return apiError("token_refused", "Facebook refused the Page token.");
  let bytes: Uint8Array | null = null;
  try {
    bytes = await assetStorage().store.get(asset.data.storage_key);
  } catch {
    return apiError("asset_not_ready", "The image is not ready.");
  }
  if (!imageBytesReady(bytes)) return apiError("asset_not_ready", "The image is not ready.");

  let admin: ReturnType<typeof createSupabaseAdmin>;
  try {
    admin = createSupabaseAdmin();
  } catch {
    return apiError("unavailable", "Sign-in is not enabled.", 503);
  }

  const claim = await admin
    .from("posts")
    .update({ state: "publishing", publish_started_at: new Date().toISOString() })
    .eq("id", post.data.id)
    .eq("brand_id", post.data.brand_id)
    .eq("state", "approved")
    .eq("revision", parsed.data.expectedRevision)
    .is("meta_post_id", null)
    .select("id");
  if (claim.error || !publishClaimAllows(claim.data?.length ?? 0)) {
    return apiError("already_sending", "That post is already being sent. It was not sent again.");
  }

  const traceId = crypto.randomUUID();
  const job = await admin
    .from("publish_jobs")
    .insert({
      post_id: post.data.id,
      idempotency_key: `publish-once:${post.data.id}:${parsed.data.expectedRevision}:${traceId}`,
      status: "running",
      due_at: new Date().toISOString(),
      attempts: 1,
      lease_owner: "web-publish",
      lease_until: new Date(Date.now() + 60_000).toISOString(),
    })
    .select("id")
    .maybeSingle();
  if (job.error || !job.data) {
    await admin
      .from("posts")
      .update({ state: "approved", last_error: "The publish attempt could not be recorded. Nothing was sent." })
      .eq("id", post.data.id)
      .eq("brand_id", post.data.brand_id)
      .eq("state", "publishing");
    return apiError("unavailable", "The publish attempt could not be recorded. Nothing was sent.", 503);
  }

  try {
    const result = await publishPagePhoto(fetch, {
      graphVersion: env.metaGraphVersion,
      pageId: page.data.meta_page_id,
      accessToken: token,
      caption: post.data.caption,
      bytes,
      mime: asset.data.mime_type,
    });
    if (!result.postId) {
      await admin
        .from("posts")
        .update({
          state: "needs_review",
          meta_photo_id: result.photoId,
          last_error: "Facebook accepted a photo but did not return a post id. It was not sent again.",
        })
        .eq("id", post.data.id)
        .eq("brand_id", post.data.brand_id)
        .eq("state", "publishing");
      await recordAttempt(admin, job.data.id, "needs_review", "needs_review", traceId, {
        photoId: result.photoId,
        note: "Facebook accepted a photo but did not return a post id. It was not sent again.",
      });
      return apiError(
        "needs_review",
        "Facebook accepted a photo but did not return a post id. It was not sent again.",
        409,
      );
    }
    const saved = await admin
      .from("posts")
      .update({
        state: "published",
        meta_post_id: result.postId,
        meta_photo_id: result.photoId,
        published_at: new Date().toISOString(),
        last_error: null,
      })
      .eq("id", post.data.id)
      .eq("brand_id", post.data.brand_id)
      .eq("state", "publishing")
      .select("id");
    if (saved.error || !saved.data?.length) {
      await admin
        .from("posts")
        .update({
          state: "needs_review",
          meta_post_id: result.postId,
          meta_photo_id: result.photoId,
          last_error: "Facebook returned a post id, and the local record could not be finished. It was not sent again.",
        })
        .eq("id", post.data.id)
        .eq("brand_id", post.data.brand_id);
      await recordAttempt(admin, job.data.id, "needs_review", "needs_review", traceId, {
        photoId: result.photoId,
        postId: result.postId,
        note: "Facebook returned a post id, and the local record could not be finished. It was not sent again.",
      });
      return apiError(
        "needs_review",
        "Facebook returned a post id, and the local record could not be finished. It was not sent again.",
        409,
      );
    }
    await recordAttempt(admin, job.data.id, "sent", "succeeded", traceId, {
      photoId: result.photoId,
      postId: result.postId,
    });
    return Response.json({ sent: true, photoId: result.photoId, postId: result.postId });
  } catch (error) {
    const meta = error instanceof MetaRequestError ? error : null;
    if (!meta || meta.code === "ambiguous_publish") {
      await admin
        .from("posts")
        .update({ state: "needs_review", last_error: unclear })
        .eq("id", post.data.id)
        .eq("brand_id", post.data.brand_id)
        .eq("state", "publishing");
      await recordAttempt(admin, job.data.id, "ambiguous", "needs_review", traceId, { note: unclear });
      return apiError("needs_review", unclear, 409);
    }
    await admin
      .from("posts")
      .update({ state: "approved", last_error: meta.message })
      .eq("id", post.data.id)
      .eq("brand_id", post.data.brand_id)
      .eq("state", "publishing");
    await recordAttempt(admin, job.data.id, "failed", "dead", traceId, { note: meta.message });
    return apiError(meta.code, meta.message);
  }
}
