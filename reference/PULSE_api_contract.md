# PULSE v0.1 — API and worker contract

All application routes require a Supabase user session, tenant membership, input validation and request-level rate limits. Service-only routes require a separate worker secret. JSON error shape: `{ "error": { "code": "...", "message": "...", "request_id": "..." } }`.

## Application endpoints

| Method | Path | Body or query | Response | Authorization |
|---|---|---|---|---|
| POST | /api/organizations | `{name}` | `{id}` | authenticated; enforce creation limit |
| POST | /api/brands | `{organizationId,name,niche,audienceDescription,tone,timezone,rules}` | `{id}` | org owner/editor |
| GET | /api/brands/:id | — | brand + capabilities | member |
| GET | /api/meta/connect | `brand_id` | OAuth redirect | editor |
| GET | /api/meta/callback | `code,state` | connected pages or approval screen | signed state + PKCE where supported |
| POST | /api/meta/pages/select | `{brandId,metaPageId}` | `{pageId,status}` | editor; verify Page task |
| POST | /api/ideas/generate | `{brandId,category,count}` | `{ideas[]}` | editor; quota |
| POST | /api/assets/generate | `{brandId,ideaId,prompt,aspectRatio,requestKey}` | `202 {jobId}` | editor; reserve credits |
| GET | /api/jobs/:id | — | state + cost/error + asset reference | member |
| POST | /api/posts | `{brandId,assetId,caption}` | post | editor |
| PATCH | /api/posts/:id | `{caption,assetId,expectedRevision}` | post + revised revision | editor; edit only nonpublishing |
| POST | /api/posts/:id/approve | `{expectedRevision}` | approved post | editor; checks asset and rules |
| POST | /api/posts/:id/schedule | `{scheduledForIso,pageId}` | scheduled post | editor; approved post required |
| POST | /api/posts/:id/cancel | `{}` | cancelled post | editor; disallow publish in progress |
| GET | /api/calendar | `brandId,from,to` | posts[] | member |
| GET | /api/analytics/posts | `brandId,from,to` | metrics[] + unsupported flags | member |
| GET | /api/billing/usage | `organizationId` | balance, reserved, usage | member |
| POST | /api/billing/checkout | `{plan}` | `{url}` | owner |
| POST | /api/stripe/webhook | signed payload | `200` | verified Stripe signature only |

## Server/worker services (not exposed to browser)

- `claimDuePublishJobs(now, limit, workerId)` must use a DB transaction and `FOR UPDATE SKIP LOCKED`; claim only jobs past due with expired/no lease. Set lease expiration atomically.
- `publishPhotoPost(postId, idempotencyKey)`: validate approval revision, asset readiness and Page access; attempt reconciliation before reposting if prior attempt ambiguous; call Graph API `POST /{page-id}/photos` with a reachable temporary HTTPS media URL and `message`/`caption` according to the versioned photo endpoint; persist returned photo/post ID.
- `reconcileAmbiguousPublish`: examine the Page's recent published posts and existing provider IDs with a bounded time window; if uncertain, mark `needs_review`, do NOT retry blindly.
- `syncPostMetrics`: retrieve supported `reactions.summary(true)`, `comments.summary(true)`, and post fields/shares where available; store `null` for unsupported metric, never invent views or impressions.
- `debitGenerationCredits`: atomic reserve -> capture on billable completion -> release unused reservation; provider invoice may include billed failed calls.

## State transitions

```
draft -> review -> approved -> scheduled -> publishing -> published
          |          |           |             |          
          v          v           v             v
       draft       draft      cancelled     failed/needs_review
```

- Any edit of an approved/scheduled post invalidates approval, increments revision and cancels existing schedule before returning to draft.
- Never publish without an approved revision and positive tenant membership check.
- Finalized published content is immutable in MVP; make a new post to publish revisions.

## Facebook API sequence (Graph API v27.0 reference, pin version in env)

1. User connects via Facebook Login for Business with least-privilege scopes: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`; request `read_insights` only if needed and approved. Requirements and capabilities vary by endpoint/app status.
2. Read `/me/accounts` with selected fields and verify Page tasks (`CREATE_CONTENT` or equivalent) before accepting the Page.
3. Obtain Page access token server-side, store in an encrypted secrets service/vault with strict access; never in the public frontend or application logs.
4. When publishing, create a single-photo post using `POST /{page-id}/photos` with the correct `url` or multipart payload and a caption/message as supported by that API version; read its returned identifiers and canonical post ID, reconciling if needed. For text-only posts use `POST /{page-id}/feed`.
5. Fetch post details via `GET /{post-id}` and only valid post metrics. The Graph API changed/deprecated a number of Insights metrics on June 15, 2026: feature-detect and record support flags.
6. Refresh/reauthorize on missing permission, expired token or revoked Page task. Non-admin testers may not be eligible before advanced access and Meta App Review.

## Failure classification

- `400/403 invalid_permission`: not retryable, mark reauth/review.
- `401/190 token invalid`: not retryable, disconnect and request reconnection.
- `429` or transient 5xx: backoff with jitter, max 3 retries over 30 minutes and observe rate limit headers.
- Network timeout after sending publish: **ambiguous outcome**, reconciliation first; never blindly publish duplicate content.
- Provider image generation fail: capture billed usage, refund only unused reserved credits, surface clear error.

## Safety/compliance

- Signed short-lived R2 URLs for assets used by Graph API. Confirm Meta can download URLs before job release.
- HTML overlay generation uses trusted templates; never evaluate supplied HTML or remote scripts.
- Secret encryption, audit logs, least privilege, per-org RLS, rate limits, soft deletion/retention, and user consent.
- Config: `META_GRAPH_VERSION=v27.0` (verify current stable release before shipping), `ENABLE_PUBLISHING=false` in dev, `META_APP_ID`, `META_APP_SECRET`, `META_REDIRECT_URI`, `R2_BUCKET`, `OPENAI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only), `STRIPE_WEBHOOK_SECRET`.

## Definition of Done (integration tests)

1. Test user with permission can connect and list their own Page; other tenants cannot read Page metadata/token.
2. Scheduled published image returns provider ID and permalink; post appears exactly once on the Page.
3. Expired token triggers reauthorization, without publishing failure loops.
4. Two workers racing for the same job produce at most one publishing attempt.
5. Ambiguous response is flagged for human reconciliation, not blindly retried.
6. Billing ledger remains consistent when two concurrent generations request the last credits.
7. Unsupported Insights fields produce `null` and a reason, not zero.
8. Images with no approval, invalid aspect ratio or missing license are not published.

## Verified references (6 December 2026)

- Meta Page photos https://developers.facebook.com/docs/graph-api/reference/page/photos/
- Meta Page feed https://developers.facebook.com/docs/graph-api/reference/page/feed/
- Meta Page Insights https://developers.facebook.com/docs/graph-api/reference/insights/
- Meta Page reference https://developers.facebook.com/docs/graph-api/reference/page/
- OpenAI image guide https://developers.openai.com/api/docs/guides/image-generation
- Cloudflare R2 pricing https://developers.cloudflare.com/r2/pricing/
