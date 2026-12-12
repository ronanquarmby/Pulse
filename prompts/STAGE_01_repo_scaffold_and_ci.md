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
