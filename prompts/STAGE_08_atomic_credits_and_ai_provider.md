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
