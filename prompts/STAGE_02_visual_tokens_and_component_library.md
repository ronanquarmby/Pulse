# PULSE Cursor prompt — Stage 02: Visual Tokens And Component Library

STAGE 02 ONLY: implement the shared PULSE design system from the approved reference. Do NOT build feature logic, DB, OAuth or billable AI.

Read `docs/UI_DESIGN_SPEC.md` and view `reference/pulse-approved-concept.png` first. The marketing hero is the TOP of the concept; the lower five small dashboards are individual app-page examples, not extra landing sections. Write `docs/design/REFERENCE_DECISIONS.md` noting intended matches and deliberate deviations.

Tasks:
1. Load Manrope, centralise colours, spacing, radii, typography, shadows, icon sizes, focus state and responsive breakpoints in tokens/CSS. Use the exact values in `UI_DESIGN_SPEC.md`; do not invent a different aesthetic.
2. Build `packages/ui` core components: PulseLogo (original ECG SVG), Button, IconButton, Input, Textarea, Select, Badge/StatusPill, Card, Tabs, Dialog, Toast, PageHeader, EmptyState, ErrorState, Skeleton, Tooltip and responsive layout primitives. All components must have typed props and accessible semantics.
3. Build `/design-system` as a development-only visual catalogue with colour swatches, typography, component states, desktop/mobile examples. Block exposure in production.
4. Set font loading fallbacks, keyboard focus, reduced-motion handling, icon labels and min 44px targets. No false clicks or broken props.
5. Add component tests for accessibility/disabled states/validation and Storybook only if lightweight; avoid tooling overhead with $500 budget.

Acceptance: app-wide design tokens are single source of truth, contrast checked, 360px narrow layout works, no ad hoc per-page button styles. Run full test suite, capture design-system screenshots, document deviations and STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**
