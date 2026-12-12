# PULSE Cursor prompt — Stage 10: Meta Oauth And Page Connection

STAGE 10 ONLY: implement Meta OAuth, Page selection and secure Page connection state. Real publishing stays disabled.

1. Consult current official Meta docs (Graph API version pinned to v27.0 unless official support says otherwise). Create a Meta app checklist and auth callback URL docs. Implement server-side OAuth connect, expiring CSRF `state`, code exchange, appropriate Page enumeration (`/me/accounts` or official equivalent), Page task validation (`CREATE_CONTENT` or supported equivalent), selection and reauth/disconnect flows.
2. Only request scopes essential to lean MVP: investigate `pages_show_list`, `pages_manage_posts`, `pages_read_engagement`, and add `read_insights` only for tested metrics requiring it. Treat permission approval and App Review as external blockers; never assume all creators can connect in development mode.
3. Securely store Page access token in managed vault/encryption service; DB stores reference and safe metadata only. Never store Page tokens in browser localStorage, SQL plaintext, logs, analytics or error responses. Rotate/revoke as supported.
4. UI: Page picker, connected/disconnected/reconnect, missing scope and invalid tasks errors; actionable guidance, branded with PULSE components. No fake connected state.
5. Build mocked OAuth integration tests for state tampering, replay, expiry, callback error, insufficient Page task, account cross-tenant mismatch and token refusal. Then demonstrate real app-role tester can connect a test Page IF credentials/operator setup exist; otherwise report exact blocked step without faking success.

Acceptance: OAuth flow safely selects an authorized Page; no publish call exists behind enabled routes; security tests pass. `ENABLE_META_PUBLISH=false`. STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**
