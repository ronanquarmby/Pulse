# PULSE Cursor prompt — Stage 09: Asset Storage And Deterministic Overlay

STAGE 09 ONLY: implement production-quality library, user uploads and editable text-over-image engine. No Meta publish and no video.

1. Add Cloudflare R2 adapter with safe image upload (JPEG/PNG/WebP only), max files/dimensions, MIME sniffing, decoded image verification, storage namespace by organization/brand, signed access, SHA-256 deduplication. Never serve raw provider secrets.
2. Implement a deterministic overlay renderer for text with preview/export parity using structured text layers/templates (e.g. SVG + Sharp on server) rather than trusting image model text. 4:5 (1080x1350) and 1:1 (1080x1080) exact exports; safe zones, line wrapping, white overlay text, outline/shadow options, margins, title and footer bands.
3. Build Studio + Library editing flows, asset detail, thumbnail, save draft, append overlay revision and accessible drag/crop/scale controls. Preserve exact text; no unexpected rephrasing. UI consistent with locked design. Add clear image origin/licensing disclosure and review checkbox.
4. Connect generated images from MOCK provider and uploaded photos to storage and posts; add validation to prevent cross-brand asset linking. Validate server access to signed URLs and expiration semantics for later Meta downloader.
5. Tests: upload malicious extension/MIME mismatch, huge decompression image, signed URL expiration, tenant isolation, renderer snapshots, special characters/emojis, font fallback, overly long overlay text, 4:5 and square byte dimensions.

Acceptance: generate/mock or upload → edit readable overlay → export exact PNG/JPEG → save library/post; tests pass; assets remain tenant private. No Meta call. STOP.

### Cursor execution contract (applies to this prompt)
- Read `AGENTS.md`, `docs/UI_DESIGN_SPEC.md`, `docs/SAFETY_AND_RELEASE_GATES.md`, the reference image and the relevant source PRD/API/SQL portions first. Preserve approved visual language. If a prerequisite stage is unfinished, STOP and report it.
- First provide a short plan and file changes, then implement only THIS stage. Do not combine stages, rush ahead, or silently omit functionality. Prefer real, maintainable code to placeholder claims.
- Keep `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, and `ENABLE_STRIPE_LIVE=false` unless this stage explicitly says otherwise and human approval is recorded. Never run destructive production DB operations.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` (plus relevant Playwright, DB and safety checks). Report actual commands and results; never assert pass without executing.
- At the end, output: (1) changed files, (2) working functionality, (3) tests and screenshots, (4) security/cost implications, (5) unresolved blockers, (6) exact next stage. Update `docs/STAGE_STATUS.md`. **STOP; do not start another stage.**
