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
