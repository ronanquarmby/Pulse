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
