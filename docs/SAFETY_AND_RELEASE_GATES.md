# PULSE stage gates, security and budget rules

## Non-negotiable coding rules

1. One Cursor stage at a time. Inspect repository and named references first. State a narrow plan; implement only that stage; run tests; show changed files, results, unresolved blockers and STOP. Do not continue into next prompt autonomously.
2. Preserve source-of-truth precedence: this file for safety, `UI_DESIGN_SPEC.md` for design, `reference/PULSE_Facebook_Lean_MVP_PRD.docx` and source API/schema for intended domain flows, Meta's current official docs for API surface; explicitly document and test any necessary corrections. Never assume a supplied draft migration is production complete.
3. Use TypeScript strict, Zod request/env validation, typed result and error contracts, isolated service boundaries, idempotent mutations, predictable test fixtures and honest failure handling. Never mark TODO or mock behavior as working production functionality.
4. No real Meta posts, real billable AI calls, production Stripe charges, remote DB reset or destructive migration unless an explicit later stage authorizes the action AND human operator approves enabling the corresponding flag.
5. Default deny: `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, `ENABLE_STRIPE_LIVE=false`. Use a publishing mode `mock | test_page | production` with `mock` default. Never let a client-side toggle or querystring enable server-side capabilities. Use explicit allowlisted Page ID for test mode.
6. No raw access tokens, service-role keys, provider API secrets, OAuth codes or user content in application logs. Server-only credentials; encrypt Page tokens using managed encryption/vault; display only connection status. Do not expose Supabase service role to client bundles.
7. Tenant isolation everywhere, including storage and foreign-key relationships: validate brand/page/asset/post/job all belong to same organization. Design/API IDs are not authorization. Default-deny RLS; server-only trusted writes with explicit per-request membership checks. Test cross-tenant reads, writes and file access.
8. Approved publishing revision is immutable. Editing an approved or scheduled post invalidates approval and cancels any queued work. A timeout after sending Meta publish is `needs_review`, not blind retry. Leases and `SKIP LOCKED` protect single attempt claiming; do not assume Meta offers idempotency keys for photo publishing.
9. Atomic credit reservation/capture/release; idempotent ledger; provider actual spend recorded even on partially billed errors. Enforce user, organization AND project budget before any billable call.
10. All customer-facing claims must be accurate: no AI video generation, no cross-platform posting, no fictitious monetization figures, no false free trial or fake connected Facebook badge in v0.1.

## Budget cap: $500 cash outlay total (not per month)

- Hosting + DB + worker for initial 2 months: **$120**
- AI image/caption testing: **$120** total, **$4/day** hard default until explicitly revised
- Domain + email / Meta materials: **$35**
- Customer discovery/marketing: **$75**
- Contingency: **$50**
- Unspent reserve: **$100**

Add a project-level USD spend ledger and deny any provider call when it could exceed the authorized category or overall spend cap. Provider accounting should be calibrated with actual billed usage. Implement mock providers first. Use a fixed **max retry count** per job and require customer consent before more expensive re-generation. Do not claim full $500 can be spent on AI credits; the AI portion is $120.

## Environment defaults

```dotenv
NEXT_PUBLIC_APP_URL=http://localhost:3000
ENABLE_META_PUBLISH=false
PUBLISH_MODE=mock
ENABLE_BILLABLE_AI=false
ENABLE_STRIPE_LIVE=false
META_GRAPH_VERSION=v27.0
PULSE_PROJECT_CASH_CAP_USD=500
PULSE_AI_TEST_TOTAL_CAP_USD=120
PULSE_AI_DAILY_CAP_USD=4
PULSE_PER_ORG_DAILY_CAP_USD=2
# No real secrets in committed env examples.
# META_TEST_PAGE_ID=...    # set only for explicit test_page stage
```

## Minimum automated checks per stage

- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` must pass once introduced; never suppress type errors or disable rules just to pass.
- Relevant Playwright flows and responsive screenshots should pass for UI stages.
- DB migrations must apply cleanly to disposable local DB from zero, with test fixtures for two tenants, and must never target production automatically.
- `check:safety` script asserts external-write flags are off in dev/staging and that server-only env values are not exposed in `NEXT_PUBLIC_` variables.
- Unit: state transitions, timezone/DST, caption validation, credit arithmetic, cost limits, authz.
- Integration: Meta OAuth state, token invalidation, Page task validation, Graph mocks, publish retry/reconcile; generation API mocks, storage signatures; Stripe signature/webhook idempotency.
- Concurrency: multiple worker claims, duplicate schedule, credit exhaustion, stale revision, ambiguous Meta request.
- E2E: sign in → brand → draft/edit → approve → schedule, and authorized isolated test Page publish only after explicit signoff.

## Human-approved release gates

- **G0 Design:** screenshot QA matches concept; homepage never vertical-scrolls on supported default viewports; app pages remain usable.
- **G1 Data:** authenticated tenant isolation and RLS negative tests pass; no remote destructive commands.
- **G2 AI:** billable provider disabled by default; atomic wallet and max-cash caps proven in race tests.
- **G3 Meta connect:** OAuth CSRF state, token secrecy, Page task checks and disconnect/reconnect tested.
- **G4 Test publish:** exact test Page allowlist, explicit human approval, verified Page post ID and visible post once; ambiguous outcomes do not auto-repost.
- **G5 Scheduling:** worker restart/lease/race/timeout, timezone and reschedule revision cases pass.
- **G6 Public beta:** privacy/terms/deletion, supported Meta permissions/App Review as required, actual metrics feature-detected, error monitoring and manual operations, rollback runbook, paid billing only after webhook tests.

## Approved official reference links

- Meta Graph API (currently v27.0): https://developers.facebook.com/docs/graph-api ; Page photos: https://developers.facebook.com/docs/graph-api/reference/page/photos/ ; Page feed: https://developers.facebook.com/docs/graph-api/reference/page/feed/ . Pin and smoke-test exact API version at integration time.
- Meta App Review: https://developers.facebook.com/docs/apps/review/ . Access for external customers depends on permission approval and Page tasks; don't assume it will be instantaneous.
- Supabase SSR and security: https://supabase.com/docs/guides/auth/server-side ; https://supabase.com/docs/guides/database/postgres/row-level-security . Use verified server claims, not an unverified cookie.
- OpenAI images and pricing: https://developers.openai.com/api/docs/guides/image-generation ; https://developers.openai.com/api/docs/pricing . Select a supported model and determine its actual estimated token cost at integration time.
