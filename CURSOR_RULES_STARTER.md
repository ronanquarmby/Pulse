# AGENTS.md — PULSE implementation rules

- Work on **one stage only** (`prompts/STAGE_XX_*.md`); stop after tests and report; never autonomously advance.
- Read `docs/UI_DESIGN_SPEC.md` and `reference/pulse-approved-concept.png` before UI changes. All routes must use PULSE tokens/components; homepage is one-screen, logged-in pages scroll internally.
- Read `docs/SAFETY_AND_RELEASE_GATES.md` before backend changes. Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, `ENABLE_STRIPE_LIVE=false`, `PUBLISH_MODE=mock` unless authorized stage explicitly approves otherwise.
- $500 **TOTAL CASH CEILING** excluding labor; AI calls $120 total and $4/day defaults, not unlimited. No billable requests unless atomic budget/credit reservations and explicit permission work.
- No video or other platforms; Facebook Page image+caption publishing only. Human approval always required for post scheduling/publication.
- Supabase RLS is default-deny. Server-only access to service role, Meta Page tokens, Stripe and provider secrets. Validate tenant + brand + object ownership for every operation.
- Meta timeout after sending content is AMBIGUOUS; reconcile or request manual review, never blind retry. Store revision-approved content immutably.
- Use TypeScript strict, Zod, migrations with local disposable DB, idempotent jobs and ledger, server ownership checks, tests for cross-tenant access and race conditions.
- Run `pnpm lint && pnpm typecheck && pnpm test && pnpm build` and related E2E/db/safety tests; report actual outcomes; do not silence errors or claim tests pass without execution.
- Stage report must list files changed, behavior delivered, test commands/results, screenshots, budget/security implications, blockers, next stage. Do not continue without owner reviewing stage.
