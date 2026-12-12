# PULSE Cursor prompt — Stage 03: One Screen Public Homepage

STAGE 03 ONLY: implement PULSE public homepage to match the approved top hero image. No backend, no AI services, no Meta connection.

The homepage must be ONE SCREEN at default viewports. Read `docs/UI_DESIGN_SPEC.md`, inspect the concept image, and obey its desktop/tablet/mobile composition. The five miniature dashboard mocks under the top homepage in the reference are NOT homepage sections. Do not copy its unrelated candle image/brand; use original PULSE hero artwork or a realistic static mock of the actual PULSE product.

Build:
1. PublicHeader: PULSE wave logo, Home, AI Studio, Calendar, Facebook Publishing, Analytics, Pricing, Login and Start Free/Join Beta. Navigation must work: feature links open small product-preview routes/modals using real app details; disable/rename free-trial action if signup unavailable rather than lying.
2. Desktop hero: large rounded visual left, optional 3-preview thumbnail rail, right PULSE heading, short copy, four in-scope benefits, CTA; floating bottom-left statement and bottom-right information card. Keep pink/plum accents restrained and black/white editorial tone.
3. Every control is functional. If there is no actual demo video, use an image preview + functional "Explore product" modal, NOT a fake play button. Do not autoplay external media.
4. Responsive one-screen layout at 1440x900, 1280x720, 1024x768, 390x844, 360x640. Reduce decorative content on short/mobile viewports; preserve title, CTA, login and navigation. Don't globally block scrolling on auth/app pages.
5. Add metadata, og preview, semantic headings, keyboard nav, mobile menu, reduced motion; use original assets.

Acceptance: Playwright assertions document scrollHeight<=innerHeight for supported default homepage viewports, CTA visible, no clipped headline, links work. Save screenshots + visual QA notes; full lint/typecheck/test/build PASS. Stop after homepage.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**
