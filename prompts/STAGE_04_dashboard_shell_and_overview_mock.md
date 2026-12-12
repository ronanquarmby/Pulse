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
