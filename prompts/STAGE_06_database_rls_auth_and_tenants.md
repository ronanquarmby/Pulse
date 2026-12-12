# PULSE Cursor prompt — Stage 06: Database Rls Auth And Tenants

STAGE 06 ONLY: database + Supabase Auth + secure multi-tenant foundations. Keep UI intact. NO provider calls or real publishing.

1. Compare original `reference/PULSE_schema.sql` against source PRD/API contract. Migrate it into numbered, reproducible local Supabase migrations. DO NOT blindly run `schema.sql` against an existing remote database, and NEVER use remote db reset. Flag schema changes with a decision log.
2. Support organizations, memberships/roles, brands, ideas, assets, posts/revisions, Page metadata, queue, metrics, wallet/ledger, generation jobs and audit. Add necessary uniqueness, row ownership, indexes and FK cross-brand/tenant protections; avoid a post referring to another tenant's asset or Page. All public tables RLS default deny. Browser users can only read their own tenant where appropriate; writes go through authorized server services.
3. Implement Supabase SSR cookie auth with verified session claims using current official docs; use Next `proxy.ts` or equivalent for installed version. Protect app routes, implement login/logout/signup, onboarding, atomic organization creation + owner member + wallet.
4. Create server-side `requireUser`, `requireOrgRole`, resource ownership checks, Zod env/data contracts and structured errors. Service role is server only; token/secret pointers are redacted from client responses.
5. Generate types; build tests with TWO tenants and negative cross-tenant read, write and asset lookup; test owner/editor/viewer. Add migration reset in disposable **local** DB only.

Acceptance: sign-in and onboarding work with local Supabase; RLS tests pass; no real external APIs touched; no secrets exposed. Stop and request migration review before deploying.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**
