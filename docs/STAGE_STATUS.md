# PULSE stage status

**Updated:** 11 December 2026. The table below is the current truth. The check logs further down are the notes from the day each stage was first recorded, and later work has moved past some of those notes. Completed product detail is in `docs/BUILD_RECORD.md`. The path still required before customers can pay, generate, schedule, publish, and learn from their Page is in `docs/PRODUCTION_PLAN.md`.

**Database:** PULSE project `gekfkcocszqqnckyrzsf`. These migrations are applied there: tenant foundation, content approval, generation credits, asset library, Meta connection, generation quote, Threads connection, generation draft, and schedule queue. Do not re-apply them. Do not run them on any other project.

**Flags in the repository:** `ENABLE_META_PUBLISH` defaults false, `ENABLE_BILLABLE_AI` defaults false, `ENABLE_STRIPE_LIVE` defaults false, and `PUBLISH_MODE` defaults to `mock`. A client cannot turn a flag on. A local development process was started with test-page publishing so one approved photo could be sent. That process still has those flags. The product publisher does not send unless the server flags and the exact test Page allow it.

| Stage | Prompt | Status | What is true on 11 December 2026 |
| --- | --- | --- | --- |
| 00 | `prompts/STAGE_00_audit_and_lock_scope.md` | **Done** | Scope, architecture decisions, and agent rules exist. Later owner decisions expanded plans, studios, and Instagram and Threads connection. Those expansions are recorded in the build record. |
| 01 | `prompts/STAGE_01_repo_scaffold_and_ci.md` | **Done** | pnpm workspace, Next.js, fail-closed env parser, `/api/health`, CI |
| 02 | `prompts/STAGE_02_visual_tokens_and_component_library.md` | **Done** | Light Mirevana tokens, shared components, design catalogue |
| 03 | `prompts/STAGE_03_one_screen_public_homepage.md` | **Done** | One-screen homepage. Signed-in visitors keep their account in the header |
| 04 | `prompts/STAGE_04_dashboard_shell_and_overview_mock.md` | **Done** | App shell exists. Signed-in overview reads real post rows |
| 05 | `prompts/STAGE_05_complete_ui_mock_routes.md` | **Done** | Every workspace route exists. Operations stays a labelled sample. Calendar, queue, and post detail use real rows when someone is signed in |
| 06 | `prompts/STAGE_06_database_rls_auth_and_tenants.md` | **Applied** | Organizations, brands, wallets, posts, and default-deny access on `gekfkcocszqqnckyrzsf` |
| 07 | `prompts/STAGE_07_brand_dna_ideas_posts_and_approval.md` | **Applied** | Brand rules, ideas, drafts, revisions, and `approve_post` |
| 08 | `prompts/STAGE_08_atomic_credits_and_ai_provider.md` | **Applied** | Credit ledger and project budget. One priced image can be sent when billable AI and the operator confirmation are both on. The repository flag stays off, so the worker still uses the mock image. Wallets still start at 0 |
| 09 | `prompts/STAGE_09_asset_storage_and_deterministic_overlay.md` | **Applied** | Private `pulse-media` bucket when Supabase is configured. Overlay export for library images |
| 10 | `prompts/STAGE_10_meta_oauth_and_page_connection.md` | **Applied and connected** | Facebook Login works. Calls Network is connected. Instagram is checked and is not linked. Threads login is built and no Threads account is connected |
| 11 | `prompts/STAGE_11_single_photo_publish_spike_test_page.md` | **Spike, then in-app test Page control** | One approved photo was posted once to Calls Network from outside the app. An approved post now has Publish once. It sends that one image only when the server is in test-page mode, the Page matches `META_TEST_PAGE_ID`, and the person confirms. No second photo was sent. Production publishing stays off |
| 12 | `prompts/STAGE_12_scheduling_workers_and_reconciliation.md` | **Applied, mock mode** | An approved post can be scheduled in the brand timezone. The worker claims each due job once and marks it published without calling Facebook. An unclear result stays in needs review and is not sent again |
| 13 | `prompts/STAGE_13_facebook_metrics_and_analytics.md` | **Read path only** | Analytics asks Graph for the connected Page. Reach and views stay unavailable. There are no saved snapshots, no period picker, and no CSV |
| 14 | `prompts/STAGE_14_pilot_billing_privacy_and_meta_review.md` | **Catalog only** | Plan and top-up prices are on the page. Stripe, credit grants, privacy export, and account deletion are not built. Live Stripe stays off |
| 15 | `prompts/STAGE_15_deployment_hardening_and_controlled_launch.md` | **Not started** | The app runs locally. There is no production domain, worker host, or invite launch |

## Stage 10 checks

Facebook Login uses the authorization-code flow on Graph `v27.0`. The login URL carries a 10-minute state and does not carry the app secret. The server exchanges the code, exchanges the user token for a long-lived token, and reads `/me/accounts`. Scopes are `pages_show_list`, `pages_manage_posts`, and `pages_read_engagement`. A Page without the `CREATE_CONTENT` task can be listed and cannot be selected. One Page is allowed per organization. Page tokens are stored as AES-256-GCM envelopes. `token_secret_ref` is the id of the secret row. The encryption key stays in server environment configuration. There is no publish route.

The signed-in settings screen shows disconnected, connected, or reconnect states, and it does not invent a connected Page. When the Meta app id, app secret, or encryption key is missing, connect answers `meta_not_configured`. When `meta_oauth_states` is missing, the screen says connection storage is not available. The demo settings screen is unchanged when Supabase is not configured. `ENABLE_META_PUBLISH` stays false.

The migration is `supabase/migrations/20261207200000_meta_connection.sql`. It was applied to `gekfkcocszqqnckyrzsf` on 11 December 2026. Checklist: `docs/META_APP_CHECKLIST.md`.

| Check | Result |
| --- | --- |
| `pnpm lint` | Pass |
| `pnpm typecheck` | Pass |
| `pnpm test` | Pass. 20 files, 63 tests |
| `pnpm build` | Pass |
| `pnpm check:safety` | Pass |
| Playwright | Not run. The live dev server is already on port 3107 |
| Browser | Logged-out `/app/settings` redirects to `/login?next=/app/settings`. The login copy says this does not connect a Facebook Page. Homepage still loads |
| Remote database | Not applied. Waiting for the owner |
| Real Meta connect | Blocked. The server reports that Facebook connection is not set up. No test Page was connected |
| Flags | Unchanged. `ENABLE_META_PUBLISH=false`. Billable AI and live Stripe stay off |

## Stage 09 checks

Uploads accept JPEG, PNG, and WebP only after the file signature matches the extension and the decoded size matches the header. A declared canvas above 8192 pixels on a side, or 16 million pixels, is rejected before it is decoded. Files larger than 8 MB are rejected. The same SHA-256 inside one brand stores one asset. Objects live under `org/{organization}/brand/{brand}/`. Signed links last 900 seconds. When `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET` are all set, the store is Cloudflare R2. Otherwise files stay in the private local directory and the library says so.

Overlay text is drawn from the saved title and footer. The renderer does not rewrite those words. Exports are exactly 1080×1350 for 4:5 and 1080×1080 for 1:1, in PNG or JPEG. White text can use an outline and a shadow, with a safe margin and crop scale. Saving a draft appends a revision that stores the overlay. A cross-brand asset cannot be linked. The rights checkbox is required. Generated images remain labelled as generated and are not a copyright certificate.

The migration is `supabase/migrations/20261207180000_asset_library.sql`. It was applied to `gekfkcocszqqnckyrzsf` on 7 December 2026, after Stage 08. `register_asset` exists and still requires a signed-in editor.

| Check | Result |
| --- | --- |
| `pnpm lint` | Pass |
| `pnpm typecheck` | Pass |
| `pnpm test` | Pass. 18 files, 52 tests |
| `pnpm build` | Pass |
| `pnpm check:safety` | Pass |
| Playwright | Not run. The live dev server is already on port 3107 |
| Remote database | Applied the same day, after Stage 08 |
| Flags | Unchanged. Publishing, billable AI, and live Stripe stay off |

## Stage 08 checks

Caption and image jobs reserve credits before they enter the queue. One credit is $0.01. A caption hold is 2 credits ($0.02) for `gpt-5.4-mini`. An image hold is 20 credits ($0.20) for `gpt-image-2.6-flare`. The project caps are $120 total, $4 a day, $2 a day per organization, and $120 a month. A kill switch and a request rate limit sit in `public.ai_budget`. A mock success records actual cost $0 and releases the whole hold. A billed failure captures the spent credits and marks the job `needs_review`. An unpaid failure or a second timeout marks the job `dead` and releases the hold. The first timeout keeps the hold and schedules one retry.

`POST /api/generations` only enqueues. `apps/worker` claims with `claim_generation_service` and settles with the mock providers. The signed-in studio polls job status. It does not call a model. OpenAI adapters throw `billable_ai_disabled` unless the billable flag and the operator confirmation are both set, and this stage never calls them. New organizations still start at 0 credits.

The migration is `supabase/migrations/20261207160000_generation_credits.sql`. It was applied to `gekfkcocszqqnckyrzsf` on 7 December 2026. `enqueue_generation` exists and still requires a signed-in editor. The budget row is $120 total, $4 a day, and $2 a day per organization, with the kill switch off.

| Check | Result |
| --- | --- |
| `pnpm lint` | Pass |
| `pnpm typecheck` | Pass |
| `pnpm test` | Pass. 14 files, 41 tests |
| `pnpm build` | Pass |
| `pnpm check:safety` | Pass |
| Playwright | Not run. The live dev server is already on port 3107 |
| Remote database | Applied the same day, after review |
| Flags | Unchanged. `ENABLE_BILLABLE_AI=false`. Publishing and live Stripe stay off |

## Stage 07 checks

Brand rules, ideas, drafts, numbered revisions, and approval are in `supabase/migrations/20261207140000_content_approval.sql` and the `/api/brands`, `/api/ideas`, and `/api/posts` routes. Browser roles still cannot write tables directly. Signed-in owners and editors call functions that check the organization. Editing an approved or scheduled post returns it to draft, clears approval, and cancels queued or retrying publish jobs. A published post cannot be edited. Mock idea suggestions are labelled and are not stored until someone saves one. No model, Meta, or Stripe call was added.

The database tests ran in-process with Postgres. They covered a forbidden word, a viewer, a forged organization id, a cross-brand image, approval without an image, a stale revision, an audit row, and cancellation of queued work. Docker was not running, so this was not the hosted project.

| Check | Result |
| --- | --- |
| `pnpm lint` | Pass |
| `pnpm typecheck` | Pass |
| `pnpm test` | Pass. 11 files, 30 tests |
| `pnpm build` | Pass |
| `pnpm check:safety` | Pass |
| Remote database | Applied the same day, after review |
| Flags | Unchanged. Publishing, billable AI, and live Stripe stay off |

Stage 06 and Stage 07 were applied to `gekfkcocszqqnckyrzsf` on 7 December 2026 after review. The publishable key and secret key are in untracked `apps/web/.env.local`. With those keys loaded, `/login` can sign in and Brand DNA can save. Playwright still starts with the Supabase keys cleared, so its demo checks stay on the labelled demo. Publishing, billable AI, and live Stripe stay off.

## Stage 06 checks

The migration is `supabase/migrations/20261207120000_tenant_foundation.sql`. Decisions are in `docs/SCHEMA_DECISIONS.md`. It was applied to `gekfkcocszqqnckyrzsf` after review. The publishable key and secret key are in untracked `apps/web/.env.local`, not in the repo. With those keys loaded, `/app` requires a session and onboarding calls `create_organization`.

| Check | Result |
| --- | --- |
| `pnpm lint` | Pass |
| `pnpm typecheck` | Pass |
| `pnpm test` | Pass. 9 files, 23 tests |
| `pnpm build` | Pass. Proxy is registered. `/login`, `/signup`, and `/onboarding` are dynamic |
| `pnpm check:safety` | Pass |
| `pnpm test:e2e` | Pass. 25 tests. Auth is unconfigured in the test env, so the demo gate remains |
| Remote database | Applied later the same day, after review. No reset |
| Flags | Unchanged |

## Stage 05 checks

| Check | Result |
| --- | --- |
| `pnpm lint` | Pass |
| `pnpm typecheck` | Pass |
| `pnpm test` | Pass. 7 files, 18 tests |
| `pnpm build` | Pass |
| `pnpm check:safety` | Pass |
| `pnpm test:e2e` | Pass. 25 tests. Each mock route stays within 1px of horizontal overflow at 1440, 390, and 360 |
| Browser pass | Playwright exercised preview, upload, schedule, review, brand rules, settings, and caption approval |
| External calls | None. Flags stay off. No database, Meta, Stripe, or image provider |

Screenshots and notes: `docs/design/visual-qa.md`. Decisions: `docs/design/REFERENCE_DECISIONS.md`.

Stage 06 is blocked until Docker Desktop is running and the Supabase CLI is installed. This machine has neither available. Do not point Stage 06 at a remote database.

## Homepage visual correction

**Date:** 7 December 2026. This is not Stage 05.

The public homepage was rebuilt to the top composition of the attached Facebook Content Hub mockup. Pink and plum tokens were replaced with the light blue system in `packages/ui/src/styles/tokens.css`. Dashboard routes keep their existing layouts and pick up the shared tokens. Safety flags were not changed.

| Check | Result |
| --- | --- |
| `pnpm lint` | Pass |
| `pnpm typecheck` | Pass, as part of `next build` |
| `pnpm test` | Pass. 6 files, 15 tests |
| `pnpm build` | Pass |
| `pnpm check:safety` | Pass |
| `pnpm test:e2e` | Pass. 23 tests |

Screenshots: `docs/design/visual-qa.md`. Decisions: `docs/design/REFERENCE_DECISIONS.md`.

## Stage 04 checks

| Check | Result |
| --- | --- |
| `pnpm lint` | Pass |
| `pnpm typecheck` | Pass |
| `pnpm test` | Pass. 5 files, 14 tests |
| `pnpm build` | Pass. `/app` redirects to `/app/overview`. Overview and the placeholder routes are static. `/app/posts/[postId]` is dynamic |
| `pnpm check:safety` | Pass |
| `pnpm test:e2e` | Pass. 22 tests. Overview has no horizontal overflow at 1440, 1280, 1024, 390, and 360. Tablet rail, mobile menu, sample states, and the demo guard passed |
| Browser pass | Opened the demo, switched to the error sample, and opened AI Studio. `html` and `body` stay `overflow: visible` |
| External calls | None. Flags stay off. No database, login, Meta, Stripe, or image provider |

Screenshots and notes: `docs/design/visual-qa.md`. Decisions: `docs/design/REFERENCE_DECISIONS.md`.

## Stage 03 checks

| Check | Result |
| --- | --- |
| `pnpm lint` | Pass |
| `pnpm typecheck` | Pass |
| `pnpm test` | Pass. 4 files, 13 tests |
| `pnpm build` | Pass. `/`, `/join`, `/login`, `/pricing`, and the four `/preview` pages are static. `/opengraph-image` is generated |
| `pnpm check:safety` | Pass after the homepage build |
| `pnpm test:e2e` | Pass. 16 tests. Five homepage viewports assert no document scroll, a visible Join beta link, and a headline inside the viewport |
| Browser pass | Hero thumbnails, Explore product, Facebook Publishing, Join beta, Log in, and the 360px menu all worked. `/app` still uses a visible body overflow |
| External calls | None. Flags stay off. No Meta, Stripe, or image provider |

Screenshots and notes: `docs/design/visual-qa.md`. Decisions: `docs/design/REFERENCE_DECISIONS.md`.

## Stage 02 checks

| Check | Result |
| --- | --- |
| `pnpm lint` | Pass |
| `pnpm typecheck` | Pass |
| `pnpm test` | Pass. 4 files, 13 tests |
| `pnpm build` | Pass. `/design-system` is dynamic |
| `pnpm check:safety` | Pass |
| `pnpm test:e2e` | Pass. 7 tests, including five catalogue viewports and Escape-to-close |
| Production catalogue | `next start` without `PULSE_DESIGN_CATALOGUE` returned 404 for `/design-system` and 200 for `/` |
| External calls | None. Flags stay off |

Decisions: `docs/design/REFERENCE_DECISIONS.md`. Screenshots: `docs/design/visual-qa.md`.

## Stage 01 checks

| Check | Result |
| --- | --- |
| `pnpm lint` | Pass |
| `pnpm typecheck` | Pass. Web runs `next typegen` first so route types exist |
| `pnpm test` | Pass. 2 files, 9 tests |
| `pnpm build` | Pass. `/` and `/app` static, `/api/health` dynamic |
| `pnpm check:safety` | Pass after the production build. Example flags are off and the browser bundle has no server secret names |
| `pnpm test:e2e` | Pass. 1 Chromium smoke test. Screenshot: `apps/web/e2e/screenshots/public-home.png` |
| External calls | None. Worker starts idle and exits. No Meta, Stripe, or image provider |

`/app` is only a route group. Authentication is not enforced yet. Stage 06 adds it.

## Stage 00 checks

| Check | Result |
| --- | --- |
| Repository inspected before writing | Empty app. `LICENSE` and `.gitignore` preserved |
| Scope document | `docs/PROJECT_SCOPE.md` |
| Architecture and conflict record | `docs/ARCHITECTURE_DECISIONS.md` |
| Agent rules | `AGENTS.md` |
| Schema left unchanged | `reference/PULSE_schema.sql` imported as supplied |
| External writes | None. No accounts, migrations, or API calls |
| `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` | **N/A — scaffold not created yet** |

## Stage 12 checks

Migration `supabase/migrations/20261211200000_schedule_queue.sql` was applied on `gekfkcocszqqnckyrzsf` on 11 December 2026. The SQL editor reported success and no rows. Do not re-apply it.

Signed-in calendar and queue at `https://localhost:3107` show the brand timezone `Africa/Johannesburg` and no sample rows. Nothing was sent to Facebook. There was no approved post to schedule from the page.

| Check | Result |
| --- | --- |
| `pnpm test` | Pass. 33 files, 107 tests |
| ESLint on the scheduling files | Pass |
| `pnpm typecheck` | Fails on existing errors in `packages/creative/src/storage.ts`, `apps/web/src/components/image-studio.tsx`, and `apps/web/src/components/model-strip.tsx`. The new calendar and queue files are not in that list |
| `pnpm build` | Not run. The local HTTPS server is using `.next` |

## Test Page publisher

An approved post at `/app/posts/[postId]` shows Publish once, then a second button that sends `confirm: "publish-once"`. `POST /api/posts/[postId]/publish` checks the signed-in editor or owner, the current revision, a ready JPEG, PNG, or WebP, a connected Page with the Create content task, and the server flags. Mock mode and a client request cannot turn publishing on. Production mode is refused. The image bytes are uploaded to `/{page-id}/photos`. The Page token stays in the form body and is not written into errors.

The post moves to `publishing` before the Graph call. One claim wins. A second click, a replay, or a competing attempt does not call Graph. A timeout or any result without a post id becomes `needs_review` and is not sent again. A definite refusal, such as a bad token or a missing task, returns the post to approved. The attempt is stored on `publish_jobs` and `publish_attempts` with a trace id and no token. Copy caption is the manual fallback and does not count as a publish.

The worker still does not call Facebook. Repository defaults stay `ENABLE_META_PUBLISH=false` and `PUBLISH_MODE=mock`. The local HTTPS process on port 3107 was already started with test-page flags. That process was not restarted, and Publish was not clicked. The earlier Calls Network photo was not posted again.

| Check | Result |
| --- | --- |
| `pnpm test` | Pass. 34 files, 119 tests |
| ESLint on the publisher files | Pass |
| `pnpm typecheck` | Not used as the gate. `tsc` on the web project reports existing errors in `account-brand-form.tsx`, `image-studio.tsx`, `model-strip.tsx`, and `packages/creative/src/storage.ts`. The publish route is not in that list |
| `pnpm build` | Not run. The local HTTPS server is using `.next` |
| Browser | Overview, queue, and calendar have no approved post. The send button was not clicked |
| External writes | None. No Graph photo request |

## Live image generation

The worker keeps the mock image while `ENABLE_BILLABLE_AI` is false. When that flag and `PULSE_BILLABLE_AI_CONFIRMATION=operator-approved` are both set, an image job with a listed price is sent once. The request key is the idempotency key, so an unclear result checks the same request and does not order another. The quoted hold is captured on success and on a billed failure. A batch, a reference image, a video, character training, and ChatGPT Image are refused before a request. Captions stay on the mock provider. Repository defaults stay off. No model was called while this path was added. The wallet is still 0.

| Check | Result |
| --- | --- |
| `pnpm test` | Pass. 35 files, 127 tests |
| ESLint on the live-image and worker files | Pass |
| `pnpm --filter @pulse/worker typecheck` | The worker files are clean. `packages/creative/src/storage.ts` still reports the existing `BodyInit` error |
| `pnpm build` | Not run. The local HTTPS server is using `.next` |
| External writes | None. No model request |

## Saved Page summary

Analytics can save one summary for the signed-in organization from the connected Page’s own posts. Topics are hashtags on those posts. The weekly pace and the image, video, and other counts stay empty when Graph does not return a date or a media type. Saving again with the same newest post does not rewrite the row. Tone stays empty. Audience age stays unavailable. View counts stay empty until the Page is connected again with insights, and a missing count is not invented. The summary stores the caption or story Facebook returned. A model is not called and no credits are reserved. A priced create stores that summary with the brand rules on the job, and the live image path adds it to the provider prompt only when a model is actually sent. Mock idea lines can use a saved hashtag and still say that no model wrote them.

The table is `public.page_summaries` in `supabase/migrations/20261211220000_page_summary.sql`. The browser cannot insert or update it. Stripe was not started.

| Check | Result |
| --- | --- |
| `pnpm exec vitest run` on the summary, content, and live-image tests | Pass. 3 files, 20 tests |
| ESLint on the summary files | Pass |
| `pnpm test` | Pass. 37 files, 139 tests |
| `pnpm build` | Not run. The local HTTPS server is using `.next` |
| External writes | The summary table was created on the Pulse database. Saving read Calls Network’s own posts and kept the same row on a second save. No model request and no publish |

## Next work

The remaining production path is `docs/PRODUCTION_PLAN.md`. The next product stage, only when the owner asks, is Stripe test billing. Live charges stay off.
