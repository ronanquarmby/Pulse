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
