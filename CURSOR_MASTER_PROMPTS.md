# PULSE — Cursor master prompt book

Use **one** numbered prompt at a time. Do not submit all 16 at once.

Read the design, safety and source reference files available alongside this pack.


---

# PULSE Cursor prompt — Stage 00: Audit And Lock Scope

You are the technical lead for PULSE. This is STAGE 00 ONLY: inspect and lock scope. Do not implement features or make billable external calls.

Read these files completely before deciding anything: `reference/PULSE_PRD_EXTRACTED.md` (cross-check the authoritative DOCX where needed), `reference/PULSE_schema.sql`, `reference/PULSE_api_contract.md`, `reference/pulse-approved-concept.png`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`. If any file is missing, report it and reference the attached image directly; never silently substitute a different spec.

Tasks:
1. Audit the current repository, tech stack, tests, and existing configs. Preserve good existing code; do not overwrite an existing app automatically.
2. Write `docs/PROJECT_SCOPE.md` defining the Facebook-only lean MVP: original images, captions, overlay editing, Brand DNA, library, approved scheduling, official Page publishing, basic supported engagement analytics, credits. Exclude video, other networks, scraping, growth/monetization claims, team enterprise tools.
3. Write `docs/ARCHITECTURE_DECISIONS.md` with proposed Next.js + TypeScript + Supabase + PostgreSQL/RLS + R2 + Railway worker + provider adapter. Record risks and any conflicts found in supplied SQL/API source files.
4. Add `AGENTS.md` (repository-wide Cursor rules) summarizing safety, stage discipline, strict UI consistency, testing and cost kill switches. Make this short enough for Cursor to follow every turn.
5. Write `docs/STAGE_STATUS.md` with checklist for stages 00–15; mark only stage 00 done when its documents exist.

**Required audit concerns:** the supplied schema is a *starter*, not a transactional backend; check service-role write patterns, cross-brand FK ownership, revisions, credits, secrets and Meta duplicate safety. Note but DO NOT fix in this stage.

Acceptance: show a specific file inventory, architectural decisions, conflicting assumptions, missing prerequisites, and the next single stage. No unrelated changes; no deployed resources.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` if those scripts already exist; otherwise mark them **N/A — scaffold not created yet**. Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 01: Repo Scaffold And Ci

STAGE 01 ONLY: create a stable, local-first implementation scaffold. The previous stage must be complete. Do not build the landing page or connect services yet.

Tasks:
1. Inspect repo before modifying. If empty, create pnpm workspace with `apps/web`, `apps/worker`, `packages/ui`, `packages/core`, `packages/db`, `packages/meta`, `packages/creative`, `infra`, `supabase/migrations`. If already populated, adapt to it without unnecessary restructuring.
2. Scaffold Next.js App Router, TypeScript strict, Tailwind/CSS variables, Vitest and Playwright; modern version-compatible configuration. Set one canonical import alias per package; no circular dependencies.
3. Define `.env.example` with only placeholders and `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, `ENABLE_STRIPE_LIVE=false`, `PUBLISH_MODE=mock`, and project/AI daily caps. Never commit secret values. Add Zod server env parser with **fail-closed** external-write capabilities.
4. Set scripts `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:e2e` and `pnpm check:safety`. CI runs lint/typecheck/unit/build without real providers.
5. Add an `/api/health` route that returns application status only, no secret values. Configure route grouping for public and protected app pages but not auth yet. Add one passing sample test and one smoke screenshot.

Acceptance: clean install, all scripts pass locally; secrets absent from browser bundle; no Meta, Stripe or image API requests. Update `docs/STAGE_STATUS.md` and stop.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 02: Visual Tokens And Component Library

STAGE 02 ONLY: implement the shared PULSE design system from the approved reference. Do NOT build feature logic, DB, OAuth or billable AI.

Read `docs/UI_DESIGN_SPEC.md` and view `reference/pulse-approved-concept.png` first. The marketing hero is the TOP of the concept; the lower five small dashboards are individual app-page examples, not extra landing sections. Write `docs/design/REFERENCE_DECISIONS.md` noting intended matches and deliberate deviations.

Tasks:
1. Load Manrope, centralise colours, spacing, radii, typography, shadows, icon sizes, focus state and responsive breakpoints in tokens/CSS. Use the exact values in `UI_DESIGN_SPEC.md`; do not invent a different aesthetic.
2. Build `packages/ui` core components: PulseLogo (original ECG SVG), Button, IconButton, Input, Textarea, Select, Badge/StatusPill, Card, Tabs, Dialog, Toast, PageHeader, EmptyState, ErrorState, Skeleton, Tooltip and responsive layout primitives. All components must have typed props and accessible semantics.
3. Build `/design-system` as a development-only visual catalogue with colour swatches, typography, component states, desktop/mobile examples. Block exposure in production.
4. Set font loading fallbacks, keyboard focus, reduced-motion handling, icon labels and min 44px targets. No false clicks or broken props.
5. Add component tests for accessibility/disabled states/validation and Storybook only if lightweight; avoid tooling overhead with $500 budget.

Acceptance: app-wide design tokens are single source of truth, contrast checked, 360px narrow layout works, no ad hoc per-page button styles. Run full test suite, capture design-system screenshots, document deviations and STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 03: One Screen Public Homepage

STAGE 03 ONLY: implement PULSE public homepage to match the approved top hero image. No backend, no AI services, no Meta connection.

The homepage must be ONE SCREEN at default viewports. Read `docs/UI_DESIGN_SPEC.md`, inspect the concept image, and obey its desktop/tablet/mobile composition. The five miniature dashboard mocks under the top homepage in the reference are NOT homepage sections. Do not copy its unrelated candle image/brand; use original PULSE hero artwork or a realistic static mock of the actual PULSE product.

Build:
1. PublicHeader: PULSE wave logo, Home, AI Studio, Calendar, Facebook Publishing, Analytics, Pricing, Login and Start Free/Join Beta. Navigation must work: feature links open small product-preview routes/modals using real app details; disable/rename free-trial action if signup unavailable rather than lying.
2. Desktop hero: large rounded visual left, optional 3-preview thumbnail rail, right PULSE heading, short copy, four in-scope benefits, CTA; floating bottom-left statement and bottom-right information card. Keep pink/plum accents restrained and black/white editorial tone.
3. Every control is functional. If there is no actual demo video, use an image preview + functional "Explore product" modal, NOT a fake play button. Do not autoplay external media.
4. Responsive one-screen layout at 1440x900, 1280x720, 1024x768, 390x844, 360x640. Reduce decorative content on short/mobile viewports; preserve title, CTA, login and navigation. Don't globally block scrolling on auth/app pages.
5. Add metadata, og preview, semantic headings, keyboard nav, mobile menu, reduced motion; use original assets.

Acceptance: Playwright assertions document scrollHeight<=innerHeight for supported default homepage viewports, CTA visible, no clipped headline, links work. Save screenshots + visual QA notes; full lint/typecheck/test/build PASS. Stop after homepage.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 04: Dashboard Shell And Overview Mock

STAGE 04 ONLY: implement authenticated-app LOOK AND FEEL with in-memory mock data. No database connection or real user login yet.

1. Build a cohesive app shell consistent with the landing page: dark 232px sidebar (72px collapsed), PULSE logo, nav items, 64px topbar with brand picker/Page status/credits/user menu; main warm-off-white workspace.
2. Routes: `/app/overview`, `/app/studio`, `/app/library`, `/app/calendar`, `/app/queue`, `/app/analytics`, `/app/brand`, `/app/settings`, `/app/posts/[postId]`, `/app/operations`. Non-built routes may render a styled "Coming in next stage" placeholder, NOT a fully fake working screen. Keep all routes behind a temporary `DemoRoute` guard until auth stage.
3. Fully build Overview screen UI using conspicuously labelled DEMO sample data: stats whose labels describe known supported concepts, next scheduled posts, pending approvals, quick actions, connection status and empty/loading/error states.
4. Responsive collapsed drawer at tablet, accessible mobile nav sheet; app pages must scroll naturally and have no horizontal overflow.
5. Include interactive local UI for selector, drawer, nav, skeleton/empty/error switch for QA; no fabricated Facebook authentication or analytics.

Acceptance: screenshot QA at 1440/1280/390/360, keyboard navigation, sidebar consistent, no menu dead ends. Tests pass. Document UX issues and STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 05: Complete Ui Mock Routes

STAGE 05 ONLY: build all remaining PULSE lean MVP dashboard screens with local mock fixtures and shared components. This is DESIGN + UX implementation, not backend wiring.

Create cohesive, pixel-consistent routes:
- AI Studio: prompt, style preset, caption, simulated generations, credit estimate and preview states.
- Content Library: mock asset cards, search/filters, upload empty-state, asset detail.
- Calendar: week and month, schedule picker and mobile agenda; brand timezone prominent.
- Post Composer: image preview, caption edit, approval status, Page selection, schedule/cancel mocks.
- Queue: statuses scheduled/processing/published/failed/needs_review and safe manual-review CTA.
- Analytics: post interactions, tables and chart; explicitly "DEMO DATA" and unavailable fields marked unavailable; do not show made-up monetization numbers as real.
- Brand DNA: complete form and live preview of how rules apply.
- Settings: Facebook connection placeholders, credits, plan, privacy.
- Operations: admin-only-style mock; do not expose to public nav.

Build reusable components, not duplicated layouts. Persist only harmless mock interactions locally. Use labels, empty/error/loading/disconnected states, accessible dialogs and toasts. Keep all headings, cards, spacing, icons and buttons aligned to `UI_DESIGN_SPEC.md`. Test 360px through desktop. Take one screenshot per route at desktop and mobile; update visual QA. Stop at UI-only milestone, explicitly marking every non-working CTA as demo/disabled or routing to its actual mock effect.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 06: Database Rls Auth And Tenants

STAGE 06 ONLY: database + Supabase Auth + secure multi-tenant foundations. Keep UI intact. NO provider calls or real publishing.

1. Compare original `reference/PULSE_schema.sql` against source PRD/API contract. Migrate it into numbered, reproducible local Supabase migrations. DO NOT blindly run `schema.sql` against an existing remote database, and NEVER use remote db reset. Flag schema changes with a decision log.
2. Support organizations, memberships/roles, brands, ideas, assets, posts/revisions, Page metadata, queue, metrics, wallet/ledger, generation jobs and audit. Add necessary uniqueness, row ownership, indexes and FK cross-brand/tenant protections; avoid a post referring to another tenant's asset or Page. All public tables RLS default deny. Browser users can only read their own tenant where appropriate; writes go through authorized server services.
3. Implement Supabase SSR cookie auth with verified session claims using current official docs; use Next `proxy.ts` or equivalent for installed version. Protect app routes, implement login/logout/signup, onboarding, atomic organization creation + owner member + wallet.
4. Create server-side `requireUser`, `requireOrgRole`, resource ownership checks, Zod env/data contracts and structured errors. Service role is server only; token/secret pointers are redacted from client responses.
5. Generate types; build tests with TWO tenants and negative cross-tenant read, write and asset lookup; test owner/editor/viewer. Add migration reset in disposable **local** DB only.

Acceptance: sign-in and onboarding work with local Supabase; RLS tests pass; no real external APIs touched; no secrets exposed. Stop and request migration review before deploying.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 07: Brand Dna Ideas Posts And Approval

STAGE 07 ONLY: wire Brand DNA + ideas + post draft/revisions/approval to real data. Leave image generation, Meta publish and billing disabled.

1. Implement API/services `POST/GET/PATCH /api/brands`, `GET/POST /api/ideas`, `POST/PATCH /api/posts`, `POST /api/posts/:id/approve` and safe read routes per supplied API contract, adjusted to canonical route names. Validate Zod body and tenant/editor role for EVERY mutation.
2. Brand DNA supports niche, US/other audience, writing style, caption constraints, forbidden words, hashtags, 4:5 / 1:1 preference, overlay-safe margins, brand timezone and template choices. Enforce these in draft validation and show a meaningful preview.
3. Implement draft → review → approved state machine with immutable numbered `post_revisions`. Edit after approval must unapprove; an edit to scheduled content must cancel safe queued work transactionally (full worker comes later). No published post mutation in MVP.
4. Ideas may be manually created now; optional deterministic mock suggestions allowed, clearly labelled. Don't call a paid LLM yet.
5. Add API tests for optimistic revision conflicts (409), forged org ID, forbidden words, viewer denied, cross-brand asset reference, approve without valid image and concurrent modifications.

Acceptance: actual DB-backed Brand DNA and drafts; approvals block incomplete assets; audit events exist. Lint/typecheck/test/build pass. STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 08: Atomic Credits And Ai Provider

STAGE 08 ONLY: implement quota-safe caption assistance and original-image generation, beginning entirely in MOCK mode. Never enable billable calls automatically.

1. Implement transactional credit reservations, capture and release with unique idempotency keys. Atomic DB writes must protect against two simultaneous last-credit requests. Persist ledger, provider job state, estimated USD and actual USD. Never allow a negative wallet or overspend.
2. Add hard **project AI budget $120 total**, **default $4/day**, organization daily caps, request rate limits and a cost kill switch. Do not treat full $500 cash ceiling as an AI budget. Reserve worst-case call cost before enqueueing. Limit retries and record billed failures.
3. Design typed adapters `CaptionProvider` and `ImageProvider`, with `Mock*Provider` default and one real supported model per type selected from current official provider docs. Log model version and estimated pricing; don't hard-code obsolete model identifiers. Queue work through worker (not synchronous Vercel handler).
4. Real provider adapter must have guard `ENABLE_BILLABLE_AI=true` AND enough budget credits AND server authorization. Leave flag OFF throughout stage; use mock fixtures to build and test end-to-end generation UI/jobs.
5. Build Studio job polling, error/retry states, prompt history, credit preview and image result. Ensure outputs are tagged generated vs uploaded and captions editable. Never imply a generated image is copyright-certified.
6. Unit/integration tests: concurrent overspend, duplicate requestKey, timeout and billed failure, monthly limits, unavailable provider, exhausted kill switch, prompt/injection isolation, cross-tenant access.

Acceptance: generation works end-to-end with mocks, billable providers cannot execute with flags off, all costs/credits reconcile, UI shows precise statuses. Show explicit operator instructions for ONE low-cost real test in a later human-approved step, not during this stage. STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 09: Asset Storage And Deterministic Overlay

STAGE 09 ONLY: implement production-quality library, user uploads and editable text-over-image engine. No Meta publish and no video.

1. Add Cloudflare R2 adapter with safe image upload (JPEG/PNG/WebP only), max files/dimensions, MIME sniffing, decoded image verification, storage namespace by organization/brand, signed access, SHA-256 deduplication. Never serve raw provider secrets.
2. Implement a deterministic overlay renderer for text with preview/export parity using structured text layers/templates (e.g. SVG + Sharp on server) rather than trusting image model text. 4:5 (1080x1350) and 1:1 (1080x1080) exact exports; safe zones, line wrapping, white overlay text, outline/shadow options, margins, title and footer bands.
3. Build Studio + Library editing flows, asset detail, thumbnail, save draft, append overlay revision and accessible drag/crop/scale controls. Preserve exact text; no unexpected rephrasing. UI consistent with locked design. Add clear image origin/licensing disclosure and review checkbox.
4. Connect generated images from MOCK provider and uploaded photos to storage and posts; add validation to prevent cross-brand asset linking. Validate server access to signed URLs and expiration semantics for later Meta downloader.
5. Tests: upload malicious extension/MIME mismatch, huge decompression image, signed URL expiration, tenant isolation, renderer snapshots, special characters/emojis, font fallback, overly long overlay text, 4:5 and square byte dimensions.

Acceptance: generate/mock or upload → edit readable overlay → export exact PNG/JPEG → save library/post; tests pass; assets remain tenant private. No Meta call. STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 10: Meta Oauth And Page Connection

STAGE 10 ONLY: implement Meta OAuth, Page selection and secure Page connection state. Real publishing stays disabled.

1. Consult current official Meta docs (Graph API version pinned to v27.0 unless official support says otherwise). Create a Meta app checklist and auth callback URL docs. Implement server-side OAuth connect, expiring CSRF `state`, code exchange, appropriate Page enumeration (`/me/accounts` or official equivalent), Page task validation (`CREATE_CONTENT` or supported equivalent), selection and reauth/disconnect flows.
2. Only request scopes essential to lean MVP: investigate `pages_show_list`, `pages_manage_posts`, `pages_read_engagement`, and add `read_insights` only for tested metrics requiring it. Treat permission approval and App Review as external blockers; never assume all creators can connect in development mode.
3. Securely store Page access token in managed vault/encryption service; DB stores reference and safe metadata only. Never store Page tokens in browser localStorage, SQL plaintext, logs, analytics or error responses. Rotate/revoke as supported.
4. UI: Page picker, connected/disconnected/reconnect, missing scope and invalid tasks errors; actionable guidance, branded with PULSE components. No fake connected state.
5. Build mocked OAuth integration tests for state tampering, replay, expiry, callback error, insufficient Page task, account cross-tenant mismatch and token refusal. Then demonstrate real app-role tester can connect a test Page IF credentials/operator setup exist; otherwise report exact blocked step without faking success.

Acceptance: OAuth flow safely selects an authorized Page; no publish call exists behind enabled routes; security tests pass. `ENABLE_META_PUBLISH=false`. STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 11: Single Photo Publish Spike Test Page

STAGE 11 ONLY: implement **controlled single-photo Facebook Page publishing**, using a dedicated TEST Page. This is the first stage with possible external writes; do not publish anything without explicit human approval and configured test Page allowlist.

1. Read official Meta `/{page-id}/photos` v27.0 docs and correct current API contract as necessary. Implement typed `MetaPhotoPublisher` for one photo + caption, using a Page token and reachable permitted image URL or multipart upload. Record actual returned `photo_id`, `post_id` if available, permalink only after verification; do not invent identifiers.
2. Before external publish, require: `PUBLISH_MODE=test_page`, `ENABLE_META_PUBLISH=true`, server-side `META_TEST_PAGE_ID` exact match, organization ownership, authorized Page task, connected token, ready asset, approval actor/timestamp, unchanged approved revision, explicit one-time operator confirmation. Do not enable production public posting.
3. Use real Page call only once after operator action. Store attempt start, trace ID and outcomes. If HTTP connection drops after send or provider response is ambiguous, flag `needs_review`, search/reconcile via supported Page API; **never** blindly repost. Respect rate limits, permissions and invalid token classifications.
4. Add clear manual export fallback for Pages not permitted by Meta App Review. Button must not suggest a successful publish unless verified.
5. Mocks/integration tests: permission revoked, wrong Page, invalid token, expired asset URL, duplicate user click, replay, timeout after send, two competing publish attempts, safe error redaction.

Acceptance: test suite passes and, only if approved, one verified photo appears exactly once on allowlisted test Page, or clear documented blocker. Return `ENABLE_META_PUBLISH=false` / `PUBLISH_MODE=mock` for normal dev after test. STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 12: Scheduling Workers And Reconciliation

STAGE 12 ONLY: build reliable content calendar scheduling + lease-based worker. External Facebook posting remains mock by default except separately authorized test Page runs.

1. Implement transactional state machine `draft → review → approved → scheduled → publishing → published`, with cancel, reschedule, failed and needs_review transitions. Approval is revision-bound and invalidated by any edit. Store local timezone (IANA ID), UTC due time, and daylight-saving ambiguous time handling. Show creator timezone in UI.
2. Implement DB job claim with `FOR UPDATE SKIP LOCKED`, bounded batches, lease expiration, lease owner, attempts count, jittered backoff for **documented retry-safe** failures, dead-letter/needs_review queue, and job reconciliation. Never double-claim. A timeout AFTER sending Meta publish is ambiguous and must not auto retry.
3. Use one Railway worker or local process with health heartbeat, structured logs (no secrets), grace shutdown, stuck lease recovery and manual intervention in operations screen. No infrastructure sprawl.
4. Connect calendar drag/drop/date picker to authorized API changes; avoid mutating scheduled content without invalidating approval. Queue table shows verified statuses and failure explanation.
5. Tests: clock fake time, UTC and DST conversions, two workers race, stop/restart, lease expiry, duplicate user scheduling, edit after approve, cancellation near due, Meta mock outage, ambiguous result no duplicate.

Acceptance: mock-mode scheduled jobs execute once, all race and timezone tests pass, worker can restart safely, errors visible to user. Real publish flag remains off by default. STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 13: Facebook Metrics And Analytics

STAGE 13 ONLY: implement honest Facebook analytics grounded in supported current Graph API fields. Do not promise engagement-growth automation or unsupported impressions.

1. Validate current official Meta API post metrics under permissions actually granted. Many historical Page/Post Insights metrics changed in 2026. Feature-detect available fields for each Page. Use `null` plus reason for unavailable views/reach; do not substitute zero, guess, or make up monetization data.
2. Implement snapshots at planned intervals (1h, 24h, 7d) as capacity and permitted rate limits allow; retries with backoff and token health checks. Store numeric reactions, comments, shares individually, source API version, captured timestamp, missing flags and observed failures.
3. Build accessible Analytics screen using locked UI: period picker, supported metric cards, post comparison table, interaction trend chart, export CSV. Include date windows, metrics as-of time and clear explanation of incomplete data; don't mix 1-hour and 7-day posts without labeling.
4. Extend Overview with **actual** connected Page metrics only when supported and fetched; empty/unconnected/permission-denied states replace mock fixtures.
5. Tests: API 403/expired token, missing fields, zero vs null, pagination, duplicate snapshots, quota errors, snapshots from other tenant invisible, time windows, CSV escaping.

Acceptance: analytics works with mock Graph API and optionally authorized test Page; UI never labels unsupported metrics as real. STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 14: Pilot Billing Privacy And Meta Review

STAGE 14 ONLY: make the system ready for a small invite-only paid beta, without taking real charges by default.

1. Implement subscription plans from the original PRD, starting with 14-day invite pilot (10 generations/1 Page) and proposed Creator $19/month (30 images/1 Page), controlled by verified quota. Make pricing copy match actual implementation; no vague 'unlimited generation'. Exclude Plus until unit economics validated.
2. Add Stripe TEST-mode Checkout and signed webhook handling with verified signatures, event idempotency, replay protection, entitlements, cancellation and expired payments. Do not turn on live billing without operator approval and audited webhook tests. `ENABLE_STRIPE_LIVE=false` default.
3. Add account and Page disconnect, requested data export/deletion, media retention/deletion queue, privacy policy, terms and data deletion instructions/callback appropriate for Meta App Review. Document what records must be retained for invoices/security.
4. Build approval evidence pack: screencast script for Meta Page listing + posting, least-privilege permissions rationale, tester roles, review status checklist, authorized official Page flows, privacy/terms URLs. App Review outcome is not controllable by code.
5. Tests: duplicate Stripe webhook, invalid signature, paid/expired tier enforcement, quota bypass, tenant isolation, cancellation, privacy deletion, Page disconnect and no orphan tokens.

Acceptance: invite pilot functions with test billing; no real charges; legal and review artifacts exist; Meta review blockers clear. STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**


---

# PULSE Cursor prompt — Stage 15: Deployment Hardening And Controlled Launch

STAGE 15 ONLY: production hardening, monitoring, safe deployments and gated public pilot. Do not equate a green build with Meta public-access approval.

1. Deploy web to Vercel, database/Auth to Supabase, one worker to Railway and storage to R2 only after operator confirms accounts/budget. Establish separate development/staging/production secrets and resource labels. `PUBLISH_MODE=mock`, AI disabled and live billing disabled until separate release gates pass. Implement health checks and useful error reporting.
2. Create CI on pull requests: lint, typecheck, unit tests, local DB/RLS tests, build, Playwright browser smoke flows and migration dry-run. Add dependency/security scans and secret leakage checks. Require code review/manual approval for migrations and any external-write flag change.
3. Audit server authz, RLS, cross-brand foreign keys, signed URLs, token encryption, webhook authenticity, rate limits, prompt injection handling, tenant asset leakage, credit ledger concurrency and manual rollbacks. Fix high/critical issues rather than documenting them as 'future'.
4. Build test matrix and operations playbooks: failed Meta jobs, ambiguous post, token expiry, Meta outage, billed generation failure, Stripe duplicate, DB migration recovery, R2 cleanup and emergency pause. Admin `operations` restricted.
5. Run E2E controlled proof: sign in -> configure Brand DNA -> generate/mock or authorized real image within budget -> edit overlay -> approve -> schedule -> test Page publish exactly once -> metrics snapshot. Collect evidence screenshots, job IDs and PASS/FAIL report without secret values.
6. Ship an **invite-only** pilot only after human approval of G0–G6 checks, Meta permissions/App Review as required, provider budget enforcement, privacy/terms, and real feature acceptance. Publish an explicit list of unsupported features and future roadmap.

Acceptance: `docs/RELEASE_REPORT.md` lists each gate, objective test evidence, budget spent, known issues and human decision needed; at most 10 users in controlled pilot. Report rollback commands and current external write flags. STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**
