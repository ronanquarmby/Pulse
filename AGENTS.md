# AGENTS.md — PULSE implementation rules

- Work on **one stage only** (`prompts/STAGE_XX_*.md`). Stop after the stage report. Never start the next stage in the same turn.
- Read `docs/PROJECT_SCOPE.md` and `docs/ARCHITECTURE_DECISIONS.md` before changing product behavior. `reference/PULSE_schema.sql` is a starter. Stage 06 must repair the recorded defects in a new migration and a decision log. Do not apply that file to a remote database.
- Read `docs/UI_DESIGN_SPEC.md` and `reference/pulse-approved-concept.png` before UI changes. Use PULSE tokens and components on every route. The homepage is one screen. Logged-in pages scroll inside the app shell.
- The concept image locks layout only. Keep original PULSE artwork. Homepage copy must say a person approves a post before it can be scheduled or published. Public CTA copy must match real signup availability. Analytics must label demo numbers and must show unsupported reach or views as unavailable.
- Read `docs/SAFETY_AND_RELEASE_GATES.md` before backend changes. Flags: `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, `ENABLE_STRIPE_LIVE=false`, `PUBLISH_MODE=mock`. These names win over `ENABLE_PUBLISHING` in the API contract. A client toggle or query string must not turn a flag on.
- Cash ceiling is **$500 total**, excluding labor. AI testing is **$120 total** and **$4/day** by default. Reserve credits and budget before any billable call. Mock providers until a later stage explicitly allows a paid call.
- Facebook Page image-and-caption publishing only. Human approval is required before schedule or publish. A Meta timeout after the request is sent is ambiguous: reconcile or ask for review. Never blind-retry that attempt.
- Supabase RLS is default-deny. Service role, Meta Page tokens, Stripe secrets, and provider keys stay on the server. Every mutation checks organization, brand, and object ownership together.
- TypeScript strict, Zod, local disposable migrations, idempotent jobs, and a credit ledger. Test cross-tenant access and races.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` once those scripts exist. Report the commands and their real results.
- The stage report lists files changed, behavior delivered, tests, screenshots, budget and security impact, blockers, and the next stage. Wait for the owner to review before another stage.
