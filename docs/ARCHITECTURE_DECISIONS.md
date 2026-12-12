# PULSE architecture decisions — Stage 00 audit

**Date:** 6 December 2026. **Status:** proposed stack locked; schema and API drafts not accepted as production code.

## Plan executed in this stage

1. Inspect the repository and keep the existing license and gitignore.
2. Bring the structured implementation pack into the repo. Ignore the scrambled copies that were sitting in the Temp directory under the wrong filenames.
3. Write the scope lock, this decision record, `AGENTS.md`, and `docs/STAGE_STATUS.md`.
4. Leave `reference/PULSE_schema.sql` unchanged. Record defects for Stage 06.
5. Do not scaffold, install, deploy, or call a paid API.

## Repository inventory before this stage

Git commit `9c2295d` ("Initial commit") contained only:

| Path | What it is |
| --- | --- |
| `LICENSE` | MIT License, copyright 2026 Ronan Quarmby |
| `.gitignore` | Node, Next.js, pnpm, Turbo, and Vite ignore rules |

Absent before this stage: `package.json`, lockfile, workspace, apps, packages, tests, CI, environment files, `AGENTS.md`, and any application source. Nothing in the tree points at a deployed host or a live database. `LICENSE` and `.gitignore` were left as they were.

## Source delivery defect

The structured pack under the Cursor implementation folder is the copy that was imported. Its DOCX, extracted PRD, schema, API contract, UI spec, safety gates, concept image, and master prompt book agree with each other on filenames.

The loose files in `%LOCALAPPDATA%\Temp` with the same names are shuffled. Examples found during the audit:

| Filename in Temp | Actual contents |
| --- | --- |
| `README_START_HERE.md` | Extracted PRD |
| `UI_DESIGN_SPEC.md` | Start-here guide |
| `SAFETY_AND_RELEASE_GATES.md` | DOCX zip bytes |
| `CURSOR_MASTER_PROMPTS.md` | Safety gates text |
| `PULSE_schema.sql` | Concept PNG |
| `PULSE_PRD_EXTRACTED.md` | API contract |
| `PULSE_Facebook_Lean_MVP_PRD.docx` | Schema SQL |
| `STAGE_00_audit_and_lock_scope.md` | Stage 03 prompt |

Later stages must read the copies in this repository.

The zip was also missing four prompt files that the master book already contains: Stages 01, 02, 04, and 08. Those four files were restored from `CURSOR_MASTER_PROMPTS.md` with the text unchanged. The twelve prompt files that were already in the zip match the master book.

The extracted PRD matches the DOCX. The only extra words in the markdown are the extraction header ("Faithful plain-text… The DOCX remains authoritative").

## Locked stack

| Layer | Choice |
| --- | --- |
| Web | Next.js App Router, TypeScript strict, React UI, Zod on every mutating request |
| Monorepo | pnpm. `apps/web`, `apps/worker`, `packages/db`, `packages/core`, `packages/meta`, `packages/creative`, `packages/ui`, `infra` |
| Auth and data | Supabase Auth and PostgreSQL. Browser sessions use the Supabase server client. RLS default-deny |
| Media | Cloudflare R2. Browser and Graph fetches use short-lived signed URLs |
| Worker | One Railway process (local process in development) polling with row leases |
| Hosting | Vercel for the web app, after Stage 15 and an operator account check |
| AI | Adapter interface plus a mock provider. A real model is chosen at Stage 08 from current docs and a later 20-image cost-per-usable-image check. GPT Image 1 is retired and must not be hard-coded |
| Facebook | Graph API pin stays `v27.0`. Stage 10 checked the official changelog on 7 December 2026 and kept that pin. Scopes are `pages_show_list`, `pages_manage_posts`, and `pages_read_engagement`. `read_insights` stays off until a metric test needs it |
| Payments | Manual or invite billing is enough for the first pilots. Stripe test mode is Stage 14. `ENABLE_STRIPE_LIVE` stays false |
| Flags | `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, `ENABLE_STRIPE_LIVE=false`, `PUBLISH_MODE=mock` |

UI actions never hold Meta, image-provider, Stripe, or service-role secrets. Generation and publishing run on the worker. A Vercel request handler must not call a long provider or Graph publish.

## Decisions that the PRD left open

| Topic | Decision for v0.1 |
| --- | --- |
| Image model | Unchosen. Mock until Stage 08 selects a current model and records price. No billable call in that stage unless a later, separate approval says so |
| Token storage | Stage 10 stores the Page token as an AES-256-GCM envelope (`v1.iv.tag.ciphertext`) in `meta_page_secrets`. `facebook_pages.token_secret_ref` is that row's id. The 32-byte key stays in server environment configuration and is absent from Postgres and the browser. Vault is not used, because decrypting inside Postgres would place the key next to the ciphertext. API responses omit the secret, the ciphertext, and every access token |
| Media URL for Meta | R2 signed HTTPS GET, or the local signed route when R2 is not configured. Lifetime is 900 seconds. Stage 11 checks that the test Page can fetch it |
| Stripe versus manual | Invite and manual payment are valid for the first pilots. Stripe Checkout in test mode arrives at Stage 14 |
| Page count | One Page per organization. The Plus tier is out of v0.1 |
| Teams | Stored roles stay in the schema so a later release can use them. v0.1 UI and operations are single-operator. Team approval is not a launch blocker. `/app/operations` is owner-only, because the schema has no `admin` role |

Wallet meaning for Stage 08: `credit_balance` is unreserved credits and `credits_reserved` is the held amount. Reserve decreases balance and increases reserved. Release does the opposite. Capture decreases reserved and records actual USD. Both counters stay at or above zero. The starter schema does not enforce this.

Publish safety for Stage 12: retry-safe Graph failures may be attempted at most three times. The owner alert still fires at 15 minutes of unresolved failure. The API contract's "30 minutes" is the outer bound for those three safe retries, and it must not delay the 15-minute alert. Ambiguous sends never enter that retry path.

OAuth for Stage 10: expiring CSRF `state` bound to the signed-in user, organization, and brand is required. The database stores the SHA-256 of the state. Meta's confidential authorization-code exchange does not use PKCE, so Stage 10 does not send it. When `META_LOGIN_CONFIG_ID` is set, the login URL sends `config_id` and omits `scope`.

## UI decisions that override the concept's marketing

The top of `reference/pulse-approved-concept.png` is the homepage composition: header, large rounded media, thumbnail rail, right-hand copy, four benefits, primary CTA, and two floating cards. The five small dashboards and the component strip below it are separate app-page samples.

These concept details are composition samples and must not ship as product claims:

| Concept detail | Locked behavior |
| --- | --- |
| Candle photography and "Fishing Tips" creative | Original PULSE media and demo copy |
| Play button and "Watch PULSE in action" | Still product mock plus a working "Explore product" or "View demo screens" control, until a real demo exists |
| "Start Free Trial" and "No credit card required" | Beta label that matches real signup. Pilot is an invite of 10 generations, one Page, and 14 days |
| "Publish automatically" / grow-engagement wording | Copy states that a person approves before schedule or publish |
| Reach, follower counts, and growth percentages | Demo screens say "Demo data". Production shows supported reactions, comments, and shares, or an explicit unavailable state |
| Green "Connected" badge | Connection status comes from a verified Page token and tasks |

Homepage benefits, in spec order: image generation, editable captions and overlays, content calendar and scheduling, Facebook Page publishing and engagement.

Tokens, type, radii, and the component inventory stay in `docs/UI_DESIGN_SPEC.md`. Stage 02 implements them and writes `docs/design/REFERENCE_DECISIONS.md`.

## Conflict register

Each item is a real disagreement in the supplied sources. Stage 00 does not change SQL or the API draft to "fix" them.

1. **Publish flag name.** Safety gates and every stage prompt use `ENABLE_META_PUBLISH` and `PUBLISH_MODE`. The API contract's config list says `ENABLE_PUBLISHING=false`. Implementation uses the safety names.
2. **Routes.** The PRD lists `/onboarding`, `/accounts`, `/brands/:id/settings`, `/studio`, `/library`, `/calendar`, `/posts/:id`, `/analytics`, `/settings/billing`, and `/operations`. The UI spec nests the product under `/app/...`, adds overview, queue, and login, and folds account connection and billing into settings. Canonical routes are in `docs/PROJECT_SCOPE.md`.
3. **30-day idea calendar.** The paid-beta inclusion table lists it. Priority `P1-01` and the twelve-week table do not give it a P0 week. v0.1 is manual ideas.
4. **Stripe.** The inclusion table allows Stripe or manual billing. `P1-03` is Stripe. Stage 14 owns test-mode Stripe. Live charges stay off.
5. **Text-only posts.** The API sequence includes `POST /{page-id}/feed`. The PRD calls text-only an optional fallback. Launch acceptance is one photo plus caption.
6. **Operations role.** The UI spec says admin. The PRD says admin and authorized owner. The schema roles are `owner`, `editor`, and `viewer`. v0.1 operations are owner-only.
7. **Homepage information architecture.** The concept nav is Home, Create, Schedule, Analytics, Settings. The UI spec and Stage 03 prompt use Home, AI Studio, Calendar, Facebook Publishing, Analytics, Pricing. The spec nav is the one to build.
8. **Alert timing versus retry window.** The PRD tells the owner after 15 minutes. The API contract allows three retries over 30 minutes. Both stand, with the rule in the decisions section above.
9. **Generation retry versus publish retry.** Image generation allows one safe automatic retry. Publish allows three retry-safe attempts. Those limits apply to different job types.
10. **Service-role writes versus tenant safety.** The schema enables RLS and then creates SELECT-only policies, with a comment that the service role performs writes. In Supabase the service role bypasses RLS. Cross-tenant safety therefore depends on application code the schema does not contain. See the starter-schema section.
11. **One job per post versus reschedule.** `publish_jobs` has `unique(post_id)`. The PRD also requires cancel and reschedule. A second schedule after cancel, failure, or dead-letter cannot insert another row while the first row exists.
12. **Secret reference visibility.** The PRD says secret references stay out of user-visible API responses. The SELECT policy on `facebook_pages` returns `token_secret_ref` to every member, including viewers.
13. **Credits versus USD.** The wallet is integer credits. Assets and generation jobs store USD. Safety gates also require a project USD ledger and daily caps. The schema has no project ledger, no daily-cap table, and no reserve/capture function.
14. **Concept analytics versus honest metrics.** The sample overview shows reach and growth. The PRD and UI spec forbid presenting unsupported reach as a real number.

`CREATE_CONTENT` is the Page task Stage 10 requires. `/me/accounts` returns that task name on Graph `v27.0`. A Page without it is listed and cannot be selected. The PRD says "sufficient permissions" and does not name the constant; the API contract and the Page `tasks` field do.

## Starter schema findings

`reference/PULSE_schema.sql` is a useful table sketch and a dangerous migration if applied as-is. Do not run it against a shared or production database. Stage 06 writes a new migration.

### What is worth keeping

- Tenant root: `organizations`, `organization_members`, `brands`.
- Enums for membership, asset state, post state, job state, and ledger kind.
- Post states that include `failed`, `needs_review`, and `cancelled`.
- `post_revisions` uniqueness on `(post_id, revision)`.
- Checks that approved-or-later rows have `approved_at`, and that `scheduled` rows have `scheduled_for`.
- `publish_due_idx` for queued and retry jobs, and `posts_brand_time_idx`.
- Unique idempotency keys on publish jobs, ledger rows, and generation request keys.
- Unique `meta_post_id` and unique `storage_key`.
- Comment that Page tokens are references, not plaintext.
- RLS enabled on every public table listed in the script, with SELECT policies scoped through `is_org_member`.
- `SECURITY DEFINER` helpers set `search_path` to empty and schema-qualify `public.organization_members`.

### Service-role write pattern

- There are no INSERT, UPDATE, or DELETE policies. The file states that privileged writes use the service role.
- A service-role client bypasses RLS, so a missed `WHERE` in server code is a cross-tenant write.
- `can_edit_org` is created and granted, and no policy calls it. Viewers and editors have the same SELECT rights.
- There is no SQL function for organization signup, credit movement, approval, or `FOR UPDATE SKIP LOCKED` job claim. Those transactions are described in the PRD and API contract and are absent here.
- `FORCE ROW LEVEL SECURITY` is absent. Table owners also bypass RLS.
- `is_org_member` and `can_edit_org` are executable by `authenticated`, which lets a signed-in user probe organization ids.
- `pgcrypto` is created and unused.

### Cross-brand foreign keys

These references do not require the same brand or the same organization:

- `assets.idea_id` → `content_ideas`
- `posts.facebook_page_id`, `posts.idea_id`, `posts.asset_id`
- `post_revisions.asset_id`
- `generation_jobs.brand_id` together with `generation_jobs.asset_id`

A service-role insert can attach one tenant's asset or Page to another tenant's post.

Related ownership gaps:

- `organizations.owner_user_id` does not have to appear in `organization_members`.
- `facebook_pages.meta_page_id` is unique across every tenant and every connection state. A revoked row still occupies the Page id. A unique violation reveals that some organization already stored that Page.
- `posts.asset_id` uses `ON DELETE SET NULL`, so deleting an asset clears the pointer on a published post.
- Organization delete cascades into `audit_events`. Stage 14 has to decide which audit and billing rows survive deletion.
- `generation_jobs.asset_id` is `NOT NULL` with default `RESTRICT`, so a job row cannot exist until an asset row does, and an asset with a job cannot be deleted.

### Revisions

- `posts.revision` is an integer. It does not reference `post_revisions`.
- A revision row stores caption, asset id, editor, and time. Overlay text, crop, aspect ratio, Page, and schedule are missing, so an overlay edit can change the rendered post while the revision row stays still.
- Nothing stops an update of `posts.caption`, `posts.asset_id`, or `post_revisions` after approval.
- `failed` and `needs_review` are outside the `approved_at` check, so those states can be stored with a null approval.

### Credits

- No check ties `credits_reserved` to `credit_balance`.
- No function posts a ledger row and updates the wallet in one transaction.
- Ledger `amount` must be positive for every kind, including `adjustment`. Sign is implied by `kind` and is easy to apply twice.
- Nothing requires a `capture` to match a prior `reserve`, or a `release` to match unused reserved credits.
- `job_ref` is free text. It does not reference `generation_jobs`.
- Integer credits and `numeric(12,6)` USD are both stored, with no rate table.
- No project-level USD ledger, no per-organization daily cap, and no kill-switch row. `P0-11` asks for a spend dashboard and a per-organization emergency stop.

### Secrets

- `token_secret_ref` is `NOT NULL` and is included in member SELECT.
- There is no vault table and no encryption in the migration. The comment is the only control.
- `publish_attempts.details`, `audit_events.details`, `permissions`, and `page_tasks` are open `jsonb`. A worker can persist a token or a raw Graph body there.
- Logs are outside SQL. The application still has to redact tokens, codes, and raw provider messages. The schema cannot do that by itself.

### Meta duplicate safety

- `unique(post_id)` prevents two job rows for one post, including a legitimate second schedule. It does not by itself prevent two workers from publishing once the row is claimable again.
- `job_state` is `queued`, `running`, `succeeded`, `retry`, and `dead`. There is no `needs_review` or `cancelled` job state. A worker can set `retry` after a timeout.
- The due index includes `queued` and `retry` only. A row left in `running` is excluded, which is the right default, as long as lease recovery does not move an ambiguous attempt back to `retry`.
- `meta_photo_id` is not unique. `meta_post_id` is unique, and PostgreSQL still allows many nulls, which is appropriate before publish.
- `attempts` has no maximum check. `publish_attempts.outcome` is free text.
- No column stores a content fingerprint or a reconciliation result. Meta photo publishing has no idempotency key the schema can rely on.
- Lease columns exist. The claim statement does not.

### Other gaps Stage 06 and later should add, in their own stages

- Provenance and a rights-confirmation flag on assets (Stage 09).
- Overlay snapshot columns on revisions (Stages 07 and 09).
- IANA timezone check on `brands.timezone`.
- Index on `organization_members(user_id)`.
- Snapshot slot for 1h / 24h / 7d, and a check that `views_count` is null when `views_supported` is false (Stage 13).
- Stripe event id uniqueness when Stripe is enabled (Stage 14). The PRD already says to add that later.
- `updated_at` maintenance. Columns exist on some tables and nothing updates them.
- Storage allow-list is application and bucket policy, not this SQL file.

## API contract notes for later stages

Keep the error shape `{ error: { code, message, request_id } }`, the route list, and the worker function names (`claimDuePublishJobs`, `publishPhotoPost`, `reconcileAmbiguousPublish`, `syncPostMetrics`, `debitGenerationCredits`).

Adjustments already locked:

- Flag names follow the safety gates.
- `POST /api/billing/checkout` and the Stripe webhook wait for Stage 14 and test mode.
- `POST /api/ideas/generate` and `POST /api/assets/generate` stay mock while `ENABLE_BILLABLE_AI=false`.
- `GET /api/jobs/:id` must say whether the id is a generation job or a publish job. Those tables are separate.
- The contract has no library upload or overlay route. Stage 09 adds them in the same style.
- Optimistic concurrency uses `expectedRevision` and returns 409 on a mismatch. The schema does not implement that check yet.

## Missing prerequisites

These are expected at Stage 00. They block later stages, and they do not block Stage 01's local scaffold.

| Prerequisite | First stage that needs it |
| --- | --- |
| Node, pnpm, and a local install | 01 |
| Local Supabase or another disposable Postgres | 06 |
| Supabase project, Vercel, Railway, R2, domain | 15, after operator approval |
| Meta app, redirect URI, privacy URL, test Page, and a human publish approval | 10 and 11 |
| Image-provider account and a model choice | 08 for the adapter; a paid call only with a separate approval |
| Vault or encryption-key decision confirmed on the real Supabase plan | 10 |
| Stripe test keys | 14 |
| Confirmation that Graph `v27.0` still matches the Page photos and engagement fields on the test Page | 10, 11, and 13 |

No Meta, OpenAI, Stripe, Supabase, R2, Vercel, or Railway call was made in this stage. The `v27.0` pin is copied from the pack dated 6 December 2026. It is not a live verification.

## Security and cost posture after Stage 00

Documents only. No secrets were added. No wallet, token, or publish path exists yet. The ceiling recorded for later code is $500 total, $120 of that for AI testing, and $4 per day until a human raises it. Per-organization daily default in the safety file is $2. Generation and publishing kill switches are specified and not implemented.
