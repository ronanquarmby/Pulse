# PULSE Cursor prompt — Stage 13: Facebook Metrics And Analytics

STAGE 13 ONLY: implement honest Facebook analytics grounded in supported current Graph API fields. Do not promise engagement-growth automation or unsupported impressions.

1. Validate current official Meta API post metrics under permissions actually granted. Many historical Page/Post Insights metrics changed in 2026. Feature-detect available fields for each Page. Use `null` plus reason for unavailable views/reach; do not substitute zero, guess, or make up monetization data.
2. Implement snapshots at planned intervals (1h, 24h, 7d) as capacity and permitted rate limits allow; retries with backoff and token health checks. Store numeric reactions, comments, shares individually, source API version, captured timestamp, missing flags and observed failures.
3. Build accessible Analytics screen using locked UI: period picker, supported metric cards, post comparison table, interaction trend chart, export CSV. Include date windows, metrics as-of time and clear explanation of incomplete data; don't mix 1-hour and 7-day posts without labeling.
4. Extend Overview with **actual** connected Page metrics only when supported and fetched; empty/unconnected/permission-denied states replace mock fixtures.
5. Tests: API 403/expired token, missing fields, zero vs null, pagination, duplicate snapshots, quota errors, snapshots from other tenant invisible, time windows, CSV escaping.

Acceptance: analytics works with mock Graph API and optionally authorized test Page; UI never labels unsupported metrics as real. STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**
