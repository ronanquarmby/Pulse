# PULSE Cursor prompt — Stage 11: Single Photo Publish Spike Test Page

STAGE 11 ONLY: implement **controlled single-photo Facebook Page publishing**, using a dedicated TEST Page. This is the first stage with possible external writes; do not publish anything without explicit human approval and configured test Page allowlist.

1. Read official Meta `/{page-id}/photos` v27.0 docs and correct current API contract as necessary. Implement typed `MetaPhotoPublisher` for one photo + caption, using a Page token and reachable permitted image URL or multipart upload. Record actual returned `photo_id`, `post_id` if available, permalink only after verification; do not invent identifiers.
2. Before external publish, require: `PUBLISH_MODE=test_page`, `ENABLE_META_PUBLISH=true`, server-side `META_TEST_PAGE_ID` exact match, organization ownership, authorized Page task, connected token, ready asset, approval actor/timestamp, unchanged approved revision, explicit one-time operator confirmation. Do not enable production public posting.
3. Use real Page call only once after operator action. Store attempt start, trace ID and outcomes. If HTTP connection drops after send or provider response is ambiguous, flag `needs_review`, search/reconcile via supported Page API; **never** blindly repost. Respect rate limits, permissions and invalid token classifications.
4. Add clear manual export fallback for Pages not permitted by Meta App Review. Button must not suggest a successful publish unless verified.
5. Mocks/integration tests: permission revoked, wrong Page, invalid token, expired asset URL, duplicate user click, replay, timeout after send, two competing publish attempts, safe error redaction.

Acceptance: test suite passes and, only if approved, one verified photo appears exactly once on allowlisted test Page, or clear documented blocker. Return `ENABLE_META_PUBLISH=false` / `PUBLISH_MODE=mock` for normal dev after test. STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**
