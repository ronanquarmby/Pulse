# PULSE Facebook-first Lean MVP — extracted source PRD

> Faithful plain-text/table extraction from the supplied DOCX, for Cursor reference. The DOCX remains authoritative for layout and original wording.

PULSE  /  PRODUCT REQUIREMENTS DOCUMENT

Facebook-first, Lean MVP

Implementation specification  •  v0.1  •  6 December 2026

Target: Facebook Page operators  |  Scope: images, original captions, human-approved scheduling and usable engagement analytics  |  Cash ceiling: US$500 excluding founder labor

Decision: Build a narrow, dependable publisher and original-content workspace. Do not build autonomous video generation, competitor scraping, multi-network scheduling, or an ML growth engine in v0.1.

## Document map

01 Product goals and commercial positioning · 02 Personas, user journeys and screens · 03 Functional requirements · 04 Data model and security · 05 System architecture · 06 Meta Graph API implementation · 07 AI generation and quality · 08 Scheduling and failure recovery · 09 Analytics · 10 Credit, billing and cost controls · 11 Weekly engineering plan · 12 Testing, risks, release gates and references

## 1. Product goals and commercial positioning

## 1.1 Problem statement

Independent Facebook Page operators manually research ideas, write captions, generate or edit images, lay out overlay text, schedule posts, and review results. Generic generators often require repetitive edits; schedulers do not own the full creative loop. The MVP removes coordination work while preserving human approval of the final creative.

## 1.2 Target buyer

Solo or small-team operators publishing roughly 20–150 original image/text posts per month across one or several Facebook Pages. Start with an image-first niche; educational pages, humor pages and creator-managed communities are ideal pilot users.

## 1.3 Differentiation with commercial teeth

Page DNA: reusable rules (brand voice, niche, US English, aspect ratio, overlay-safe margins, caption length, hashtags) applied automatically to every generation.

Structured creative pipeline: generate background artwork, apply native deterministic typography overlays, preview output, edit quickly and publish. Text remains crisp and editable; avoid asking image models to render complex layouts repeatedly.

Approval-first publication with tamper-aware revisioning, retry-safe delivery, alerting and a clear audit trail; a missed post is more costly than fancy AI features.

Content cost transparency: per-generation cash cost, per-brand usage, credit ledger, monthly caps and the ability to switch to manual asset upload.

Honest analytics: comparison of published post reactions/comments/shares and unsupported views indicated explicitly. No unverified reach or revenue attribution.

## 1.4 Scope boundary

| Included by paid beta | Explicitly excluded |
| --- | --- |
| Supabase auth, single-user organizations with future-safe roles | Reels, automated video, talking avatars |
| Facebook Page OAuth/connect and health status | Instagram, TikTok, YouTube, X |
| Brand DNA and 30-day idea calendar | Automated scraping/competitor intelligence |
| Caption assistant; image generator; upload; overlay templates | Unattended autonomous posting without approval |
| Post draft, revise, approve, schedule, cancel | AI-driven engagement prediction/causal optimization |
| Publishing queue, retry/reconcile, engagement dashboard | Ads Manager, monetization reporting, engagement replies |
| Credit limits, Stripe or invite-only manual billing | Whitelabel, teams, client approvals, enterprise SSO |

## 1.5 Success criteria, after 30 days of live beta

| KPI | Minimum success gate |
| --- | --- |
| Activation | ≥60% of invited testers connect at least one Page and publish one approved post |
| Operational reliability | ≥99% of approved due posts reach published state or are explicitly flagged within 15 minutes, excluding Meta outages |
| Duplicate protection | Zero confirmed duplicate Page posts caused by automatic blind retry |
| Creator usefulness | Median image + caption post assembled and queued within 5 minutes, measured on approved templates |
| Gross variable-cost discipline | Generation spend ≤35% of subscription revenue for most paid testers; never spend beyond organization hard cap |
| Commercial validation | ≥10 paying customers or equivalent signed monthly commitments, with 3 user interviews on retention drivers |

## 2. User journey and screens

## 2.1 Happy path

User signs up and creates a brand profile; selects niche, audience location, tone, preferred text length, overlay style and posting timezone.

User connects Facebook through Meta OAuth and selects one Page on which they have sufficient permissions.

User generates 10 content ideas or manually enters one. The assistant suggests a hook, caption and image brief.

User generates an original image, or uploads an image they own. The editor applies a brand template with readable white text, safe zones and cropping.

User reviews facts, copyright, image, overlay and caption. Only explicit Approve unlocks Schedule.

User chooses an ISO timestamp in the brand timezone; backend converts to UTC, commits an immutable approved revision and queues a job.

Worker publishes to the Page through the approved Graph API, records the Meta IDs and handles failures without duplicate reposting.

Metrics collector snapshots only available engagement data at 1h, 24h and 7d. Creator reviews results and iterates manually.

## 2.2 UI inventory and acceptance

| Screen / route | Primary features | Release acceptance |
| --- | --- | --- |
| /onboarding | Create brand; niche; audience; timezone | Can finish onboarding in ≤5 minutes |
| /accounts | Connect Facebook; Page list; permissions / reconnect | No secret tokens exposed in browser |
| /brands/:id/settings | Rules, topics, fonts, captions, forbidden words | Rules reflected in next generation |
| /studio | Idea → caption → artwork → overlay editor | Editable overlay and export 4:5, square |
| /library | Upload, filter, reuse and archive images | Correct thumbnails, access only own brand |
| /calendar | Week/month, drafts, scheduled, conflict warnings | Timezone display and UTC correctness |
| /posts/:id | Preview, revise, approve, schedule, cancel | Approved revision cannot be silently modified |
| /analytics | Post table, engagement snapshots, errors | Unsupported fields shown as unavailable |
| /settings/billing | Credit balance, spend and usage history | No negative balances or overspending |
| /operations | Jobs, failed posts, manual reconciliation | Admin and authorized owner only |

## 2.3 Interaction states

Use an explicit state machine: draft → review → approved → scheduled → publishing → published. Revisions of approved/scheduled posts invalidate approval. Failed and ambiguous publish outcomes appear separately, and only approved content can be rescheduled. Display local timezone and UTC tooltips wherever dates are edited.

## 3. Functional requirements and priorities

| ID | Requirement |
| --- | --- |
| P0-01 | Organizations, brands, Supabase auth, row-level security, user ownership. |
| P0-02 | Meta OAuth with CSRF state, Page task validation, token encryption and reconnect flow. |
| P0-03 | Create/edit content ideas and text captions with AI and manual override. |
| P0-04 | Image-generation job orchestration, signed storage, provider cost accounting, hard caps. |
| P0-05 | Upload images; reliable white-text overlay editor using deterministic fonts and presets. |
| P0-06 | Approve revision with timestamp and actor; schedule only ready assets with reachable URLs. |
| P0-07 | Publish single-photo post using Page photos endpoint; store Meta ID/permalink. |
| P0-08 | Idempotent queue, claim leases, rate limits, retry classification, ambiguous-result review. |
| P0-09 | Day-by-day calendar with post states and cancel/reschedule semantics. |
| P0-10 | Basic metrics; null-safe supported fields; CSV export. |
| P0-11 | Audit log, generation ledger, spend dashboard and per-org emergency stop. |
| P1-01 | 30-day calendar suggestion and category mixing rules. |
| P1-02 | Duplicate image and topic checks (hash and basic semantic similarity). |
| P1-03 | Stripe paid subscriptions and Webhook-driven credit grants. |
| P1-04 | App Review materials, privacy policy, data deletion callback and user deletion workflow. |
| P2-01 | Advanced team approvals, monetization insights, multi-platform posting, trend radar. |

## 3.1 Non-functional requirements

Tenant isolation tested at API and database layers. Never trust organizationId from request body without membership checks.

All mutable action endpoints use structured validation (Zod), correlation ID, audit event and low default rate limits.

Image generation and publication must be asynchronous; no long jobs inside Vercel serverless request handlers.

Store credentials in a managed vault or encrypted secret service; log only suffixes/IDs, not raw provider messages or tokens.

Job reconciliation must tolerate process restarts, duplicate events, network timeouts and partially completed Graph API calls.

Use a hard $/day and $/month provider-spend kill switch; deny jobs before calling an external billable provider.

Accessibility: keyboard navigation, contrast-safe overlay labels and confirmation dialogs for irreversible actions.

Support privacy requests, disconnect/revoke, retention schedules and reasonable deletion of assets and activity.

## 4. Database schema

The accompanying schema.sql is the executable initial Supabase migration. The table below is the logical model; SQL includes foreign keys, enums, constraints, indexes and default-deny RLS. All writes in v0.1 are authorized and performed by trusted server code, not by client-side service-role credentials.

| Table | Essential data / relationship |
| --- | --- |
| organizations / organization_members | Tenant root; roles: owner/editor/viewer; auth.users reference |
| brands | Organization, Page DNA settings, niche, audience and timezone |
| facebook_pages | Brand, Meta Page ID, encrypted token secret pointer, granted tasks |
| content_ideas | Brand, topic, hook, research source URLs and lifecycle |
| assets | Brand, storage key, SHA-256, dimensions, image prompt/model, cost |
| posts / post_revisions | Brand, asset, caption, approval revision, schedule and Meta IDs |
| publish_jobs / publish_attempts | Unique post job, due time, lease, retries and HTTP audit |
| post_metric_snapshots | Post, collection timestamp, reactions/comments/shares, support flags |
| credit_wallets / credit_ledger | Tenant credits, reservations, captures, releases, idempotency |
| generation_jobs | Provider job lifecycle and actual/estimated cost |
| audit_events | Tenant-visible security and content lifecycle events |

## 4.1 Security and lifecycle notes

RLS enabled on ALL public tables. Authenticated users have tenant-filtered SELECT only, with server-side writes mediated via authorizers.

Page tokens are NOT stored as plaintext in Postgres; `token_secret_ref` points to a vault or encrypted secrets store.

Avoid secret-key references in user-visible API responses, even though the DB reference itself is not a credential.

Organisation signup must atomically insert owner membership and credit wallet with a server-side function or transaction.

Run migrations and RLS tests in CI; use per-tenant fixtures and check cross-tenant reads and mutations.

If adopting Supabase Vault, verify extension support and rotate keys; store only the minimum token material required.

Apply an allowlist for storage types (PNG/JPEG/WebP), file sizes, image dimensions and overlay assets.

## 4.2 SQL files and indexes

Use /schema.sql included in the delivery bundle. Key indexes: publish_due_idx (queue scanning) and posts_brand_time_idx (calendar). Add unique webhook event and charge IDs when enabling Stripe. Do not permit duplicate publish jobs for the same post revision; v0.1 allows one lifetime job per post record.

## 5. Technical architecture

Browser: Next.js App Router, Supabase client auth, React studio/editor

| authenticated HTTPS requests

Next.js API: Zod validation -> session -> membership+role -> action service

|                             |          |

PostgreSQL (Supabase)         R2 object store   Meta OAuth exchange

|                             |

Worker (Railway): claim jobs -> provider generation -> R2 -> publish Graph API

|                             |

+----> metrics cron ----> Meta Page/Post API

+----> audit logs and per-org credit ledger

## 5.1 Monorepo structure

apps/web/                     # routes, dashboard, studio, API

apps/worker/                  # long-lived polling worker and cron

packages/db/                  # typed queries, migrations, tenant checks

packages/core/                # state machines, quotas, validation

packages/meta/                # Graph API OAuth, publish, fetch, errors

packages/creative/            # image API adapter, captions, renderer

packages/ui/                  # shared UI and overlay templates

infra/                        # env schema, scripts, deployment docs

## 5.2 Deployment model

Use Vercel for the Next.js app; Supabase for relational data and authentication; Railway Hobby for one worker process; Cloudflare R2 for large media. Use one worker with periodic DB polling and row-level leases rather than a managed queue product during the first 10 paying customers. Use provider webhooks only where beneficial, and verify their signatures.

## 5.3 Service boundaries

UI actions never call Meta or image-provider secrets directly.

Publishing service owns Meta tokens and enforces approval and desired Page task at execution time.

Generation service reserves credits atomically before calling providers; fails closed if provider cost is unknown.

Rendering service creates fixed aspect ratio exports with deterministic overlay text and brand rules.

Metrics service records source, timestamp and null support flags without attempting to normalize unsupported reach metrics.

## 6. Meta Graph API integration — release critical

Reference target as of 6 December 2026: Graph API v27.0, with all versions pinned and endpoint capabilities verified in a real test Page before launch. Never assume the required permission alone guarantees access: Page tasks, app mode, Advanced Access/App Review and token health also matter.

## 6.1 OAuth and required scope plan

Register a Meta Business app and configure Facebook Login for Business, privacy policy, terms, data deletion instructions and redirect URIs.

Request the minimal permissions needed for listing and publishing: pages_show_list, pages_read_engagement and pages_manage_posts. Request read_insights only when dashboard endpoints require it; do not bundle unused permissions.

Create cryptographically random, expiring OAuth state tied to the current signed-in user, organization and brand; verify state on callback.

Exchange authorization code server-side, retrieve the accessible Page list and Page tasks, and let the user explicitly select the intended Page.

Persist Page token ONLY in an encrypted secret store; associate with Page ID and token health, not with a browser session.

Test posting on an app-role-authorized Page first; submit App Review and business verification as required for general public customers.

Revalidate Page access before publishing, handle user removal/revocation and offer an explicit Reconnect action.

## 6.2 Supported production publishing flows

| User content | Preferred Graph API method | Notes |
| --- | --- | --- |
| Single photo + text | POST /{page-id}/photos | Use externally reachable time-limited URL or multipart; capture photo/post IDs; test exact response for selected API version |
| Text-only Page post | POST /{page-id}/feed | Optional fallback or separate content type |
| Multi-image post | Later, media IDs + /feed attached_media | Out of scope for initial release |
| Read Page posts | GET /{page-id}/published_posts or /feed | Only if Page token/permissions allow it |
| Basic reactions/comments | GET /{post-id} fields / summary edges | Permission and API-shape dependent |
| Reach/views | Only verified supported Insights metric | Several old metrics removed June 15, 2026 |

## 6.3 Operational constraints

Do NOT rely on Meta native scheduled_publish_time for v0.1; publish when due using your own queue, and reconcile publish result.

When Graph request times out after sending, mark as ambiguous and inspect recent Page posts before attempting any retry.

Use a short-lived signed R2 URL that remains valid during Meta ingestion; verify the provider can fetch it.

Capture Graph API response IDs and diagnostic headers in redacted audit logs; classify 190/permissions separately from rate limiting.

Provide manual export and copy-caption as a fallback if public API access is delayed by App Review. This does not count as autopublishing.

## 7. Content creation, quality gates and overlays

## 7.1 Generation pipeline

Brand DNA + idea -> generate a short image brief and 1–3 caption candidates.

Reserve credits and check monthly organization spending allowance.

Call selected current image-generation model; model name must be configuration-driven because models retire.

Validate response MIME/dimensions; scan or moderate for disallowed content and store provider billing metadata.

Store image privately in R2, compute SHA-256, generate 4:5 and 1:1 crops where practical.

Render overlay template (native text layer, no complex in-image text) and provide editable preview.

User verifies factual assertions, creative identity, licensing, accuracy and originality.

On approval, freeze the asset and caption revision so a future regeneration cannot modify scheduled work.

## 7.2 Minimal supported layout presets

4:5 Feed Photo (1080×1350): top caption, photo-led middle, bottom caption, safe inset 5%+; white text with subtle dark gradient where needed.

Square Feed Photo (1080×1080): meme frame with selectable solid dark header/footer and bold white typography.

Educational panel (1080×1350): title, 2–4 labeled facts, optional citations in caption; avoid hallucinated numeric claims.

## 7.3 Acceptance standards

Overlay text exactly matches approved text; no random characters, missing punctuation or model-rendered typography.

Every asset has ownership provenance (AI-generated/uploaded), creation timestamp and model/license notes.

A copyright/originality warning is advisory, not an assertion of ownership; users must confirm rights for uploaded media.

No blind autopublishing of generated news or health claims; user confirms factual material and publication rights.

## 8. Scheduling, idempotency and worker reliability

## 8.1 Queue protocol

On approval, persist `approved_by`, `approved_at` and current revision.

On scheduling, convert display timezone to UTC and create one publish job with unique idempotency key.

Worker claims due jobs with FOR UPDATE SKIP LOCKED, increments attempt and sets a 2-minute lease atomically.

Worker validates post, approved revision, asset, Page permissions and token health; blocks if anything changed.

Publish to Graph API. Store response IDs, final state and audit record transactionally where possible.

If response is ambiguous, set needs-review and run a bounded Page-post reconciliation; DO NOT blindly retry.

Retry 429/5xx with exponential backoff and jitter (max 3 attempts) except for ambiguous outcomes.

After 15 minutes of unresolved failure, notify the owner and expose a manual retry/review button.

## 8.2 Concurrency and recovery

A unique post_id constraint prevents two active publish jobs for one post. A worker lease avoids concurrent claims. Because Meta does not provide a guaranteed server-side idempotency key for every publishing endpoint, the system can only achieve best-effort exactly-once behavior; strict zero-duplicate guarantees require conservative reconciliation and human intervention on uncertain outcomes.

## 9. Analytics specification

The MVP metric table stores reaction, comment and share counts when available, with 1-hour, 24-hour and 7-day snapshots. It also stores `views_count` only when the Page/post endpoint returns a supported, validated metric. Never substitute impressions, reach or a provider UI estimate as if they were equivalent.

| KPI | Calculation | Notes |
| --- | --- | --- |
| Total interactions | reactions + comments + shares | Missing components are flagged; avoid false zero |
| Per-post rank | compare interactions for a comparable 7-day period | Avoid mixed ages and boosted posts where possible |
| Image production cost | actual provider charge + rendering/storage allowance | Always labeled as cost estimate if not invoiced |
| Publishing success | published jobs / due jobs | Track failures and unresolved/ambiguous separately |
| Views or reach | only if supported by validated endpoint | Do not promise in sales copy |

June 2026 Meta deprecations affected many Insights fields. Implement a metric-capability registry per API version, with explicit unsupported flags and feature tests.

## 10. Cash budget, pricing and cost controls

## 10.1 Cash launch budget, excluding development labor

| Item | Allocated cap (USD) | Notes |
| --- | --- | --- |
| Hosting + DB + worker for 2 months | 120 | Use paid commercial hosting, low-throughput workload |
| AI image and caption provider testing | 120 | Hard $4/day trial cap; increase only with approval |
| Meta app assets / domain / basic email | 35 | Use existing domain where possible |
| Early user acquisition / demonstrations | 75 | 10 creator interviews, no broad ads |
| Contingency / payment fees | 50 | Unexpected provider or infrastructure costs |
| Runway reserve (unspent until needed) | 100 | Protect against launch delays and API surprises |
| TOTAL | 500 | Absolute project cash cap |

This is a two-month experiment budget. If the build lasts 10–12 weeks, reduce generation/testing and acquisition spend or extend only after validating paid usage. The $500 cap is not sufficient for high-volume generative media, contracted developers or guaranteed Meta public-app approval.

## 10.2 Proposed commercial test prices

| Tier | Price | Allowance | Guardrail |
| --- | --- | --- | --- |
| Pilot | Free invitation | 10 generations / 1 Page / 14 days | Manual approval; all jobs metered |
| Creator | US$19/mo | 1 Page; 30 generated images; unlimited uploaded-media scheduling within fair use | Enforce credits and request rate limits |
| Plus (later) | US$39/mo | 3 Pages; 90 generated images; basic analytics | Launch only after measuring generation costs |

Use $0.08 per generation as a hypothetical cost scenario, not a current API quote; actual output pricing and retries vary by model. At the Creator allowance, variable image cost is $2.40 if every generation costs $0.08, leaving $16.60 before hosting allocation, payment fees, support and acquisition. A single page owner paying $19/month must feel the saved time exceeds this price.

## 10.3 Spend guardrails

Provider budget: start with $4 per project day and $120 experiment total; configure separate provider and tenant ceilings.

Reserve credits BEFORE generation; lock per organization wallet; capture billed cost and release unused credits in one transaction.

No unlimited generations and no automatic retries that create duplicate billable jobs.

Per-request maximum image count=1; maximum retries=1 when safe; manual confirmation for premium model.

Global kill switch for generation and a separate kill switch for mainnet publishing.

Track measured p50, p90 and p99 cost per usable asset rather than relying only on nominal token pricing.

## 11. Twelve-week engineering roadmap

| Week | Engineering deliverable | Acceptance gate |
| --- | --- | --- |
| 1 | Repo, CI, Supabase migrations, auth, tenant API guards | RLS negative tests pass |
| 2 | Brand DNA onboarding, settings, idea entities | Create and edit brand and idea |
| 3 | Image provider adapter + wallet reservations + R2 | Generate one image within credit cap |
| 4 | Deterministic overlay editor, asset review, drafts | 4:5 PNG export with exact overlay text |
| 5 | Meta app, OAuth, Page picker, token vault | Connect first real test Page |
| 6 | Graph publish single-photo spike + status / permalink | One approved test image published |
| 7 | Post revision approvals, scheduling calendar | Versioned approval + timezone conversion |
| 8 | Lease-based worker, publish retries and reconciliation | Race/timeout test passes |
| 9 | Post metrics snapshots and dashboards | Supported metrics and null safety |
| 10 | App Review package + privacy/deletion flows | Review submission, tester evidence |
| 11 | Beta onboarding 5–10 creators, billing trial | Users publish without handholding |
| 12 | Fix failures, credits, plans, docs, controlled launch | Launch gates met; spend ≤$500 |

## 11.1 Critical path and fallback

Meta public Page publishing approval is an external dependency and should be initiated early, not postponed until week 10. In parallel, use app-role testers to verify the Page publishing endpoints. If approval is pending at launch, ship the creation/calendar workflow with clear manual-export mode and do not charge for a feature that cannot yet publish for those customers.

## 11.2 Definition of ready for paid beta

Own-Page publishing works from a tested Meta app role; App Review status communicated accurately.

Permissions and Page tasks verified; tokens stored and revoked safely.

No unauthorized cross-tenant media, data or credentials accessible.

At least 25 end-to-end publish tests, including cancellations, retries and expired tokens.

Refunded credits are traceable and simultaneous generation does not overspend.

Data deletion, support contact, privacy and commercial terms available.

Creator can create, approve and schedule posts without engineering assistance.

## 12. Testing plan, risks and controls

| Test class | Key cases |
| --- | --- |
| Unit | State machine, caption length, timezone conversion, credit computation, API error classification |
| Database | RLS tenant isolation, cross-tenant mutation denial, duplicate job uniqueness, balance conservation |
| Integration | Meta OAuth, Page tasks, photos publish, token expiry, Graph pagination and metric support |
| Concurrency | Two workers racing, lease expiry, duplicate webhook, repeated charge and schedule |
| E2E | Sign up → connect → generate → edit → approve → schedule → verify Page |
| Security | Secret leakage in logs, signed URL expiry, malicious image upload, CSRF, OAuth state, session timeout |
| Cost | Per org/day cap, budget exhaustion, image generation error billed and not billed |
| Operational | Worker restart, transient Meta outage, ambiguous success and manual reconciliation |

## 12.1 Top risks

App Review / advanced-access delays: do not describe the experience as working for non-testers until permissions are granted.

Model turnover: GPT Image 1 has been retired; use an adapter for current image models and dynamically verify pricing and capability.

Performance metrics: discontinued Meta Insights fields must not be represented as supported.

Profitability: retries and high-quality image edits can make an apparent $0.08 image much more expensive.

Copyright: users are responsible for rights to uploaded media; maintain disclosure and source metadata.

## 12.2 Open technical decisions

Choose image API/model after a 20-image benchmark: evaluate cost per *usable* image, not sticker cost.

Choose token vault implementation (Supabase Vault versus encrypted external secret store).

Select a reliable way to create short-lived publicly fetchable media URLs for Meta ingestion.

Agree whether Stripe billing launches in week 11 or payments are collected manually from small pilots.

Decide whether the initial customer needs one Page or two and whether team collaboration is a release blocker.

## 13. Direct references and verification notes

Consult each official source at implementation time; Meta permissions and model pricing are version-sensitive. Access to public Page publishing must be verified with your app, not inferred from documentation alone.

Meta Pages Photos: https://developers.facebook.com/docs/graph-api/reference/page/photos/

Meta Page Feed: https://developers.facebook.com/docs/graph-api/reference/page/feed/

Meta Page objects/tasks: https://developers.facebook.com/docs/graph-api/reference/page/

Meta Page Insights: https://developers.facebook.com/docs/graph-api/reference/insights/

Meta Page Webhooks: https://developers.facebook.com/docs/graph-api/webhooks/getting-started/webhooks-for-pages

Meta published posts: https://developers.facebook.com/docs/graph-api/reference/page/published_posts

OpenAI image models: https://developers.openai.com/api/docs/guides/image-generation

OpenAI API prices: https://developers.openai.com/api/docs/pricing

Supabase plans: https://supabase.com/pricing

Railway plans: https://railway.com/pricing

Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing/

Vercel pricing: https://vercel.com/pricing
