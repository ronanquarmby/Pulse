# PULSE Cursor prompt — Stage 05: Complete Ui Mock Routes

STAGE 05 ONLY: build all remaining PULSE lean MVP dashboard screens with local mock fixtures and shared components. This is DESIGN + UX implementation, not backend wiring.

Create cohesive, pixel-consistent routes:
- AI Studio: prompt, style preset, caption, simulated generations, credit estimate and preview states.
- Content Library: mock asset cards, search/filters, upload empty-state, asset detail.
- Calendar: week and month, schedule picker and mobile agenda; brand timezone prominent.
- Post Composer: image preview, caption edit, approval status, Page selection, schedule/cancel mocks.
- Queue: statuses scheduled/processing/published/failed/needs_review and safe manual-review CTA.
- Analytics: post interactions, tables and chart; explicitly "DEMO DATA" and unavailable fields marked unavailable; do not show made-up monetization numbers as real.
- Brand DNA: complete form and live preview of how rules apply.
- Settings: Facebook connection placeholders, credits, plan, privacy.
- Operations: admin-only-style mock; do not expose to public nav.

Build reusable components, not duplicated layouts. Persist only harmless mock interactions locally. Use labels, empty/error/loading/disconnected states, accessible dialogs and toasts. Keep all headings, cards, spacing, icons and buttons aligned to `UI_DESIGN_SPEC.md`. Test 360px through desktop. Take one screenshot per route at desktop and mobile; update visual QA. Stop at UI-only milestone, explicitly marking every non-working CTA as demo/disabled or routing to its actual mock effect.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**
