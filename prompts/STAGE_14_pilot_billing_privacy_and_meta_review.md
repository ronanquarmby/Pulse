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
