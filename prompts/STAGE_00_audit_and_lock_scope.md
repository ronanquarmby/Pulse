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
