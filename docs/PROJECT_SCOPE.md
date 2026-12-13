# PULSE project scope — locked at Stage 00

**Status:** locked for implementation on 6 December 2026. Stage 00 writes this boundary. It does not build the product.

**Product:** PULSE is a Facebook-Page workspace for solo and small-team operators. It helps them create original images and captions, apply a reusable brand profile, edit overlay text, approve a specific revision, schedule it, publish one photo post through the official Graph API, and read supported engagement counts.

**Cash ceiling:** US$500 total, excluding founder labor, for the two-month experiment. Category caps live in `docs/SAFETY_AND_RELEASE_GATES.md`. The AI testing portion is $120, with a $4/day default. The $500 figure is the whole project outlay.

**Source precedence**

1. `docs/SAFETY_AND_RELEASE_GATES.md` for flags, tenancy, publish safety, and money.
2. `docs/UI_DESIGN_SPEC.md` for routes, layout, tokens, and component behavior. `reference/pulse-approved-concept.png` supplies the visual composition of the homepage and the separate app-page examples.
3. `reference/PULSE_Facebook_Lean_MVP_PRD.docx` for product intent. `reference/PULSE_PRD_EXTRACTED.md` matches that DOCX word for word aside from its extraction header.
4. `reference/PULSE_api_contract.md` and `reference/PULSE_schema.sql` for the intended domain shape. Both are drafts. Schema defects in `docs/ARCHITECTURE_DECISIONS.md` stay unfixed until Stage 06.
5. Current official Meta, Supabase, and provider docs at the stage that integrates them. Graph API target pin: `v27.0`, verified against a real test Page before any publish claim.

## In scope for the lean MVP

- Supabase auth and one organization per operator, with `owner`, `editor`, and `viewer` stored for later use. The v0.1 product is a single operator. Organization creation must insert the owner membership and the credit wallet in one transaction.
- One brand and one Facebook Page per organization. Pilot and Creator tiers both allow one Page.
- Brand DNA: niche, audience, US English default, tone, caption length, hashtags, forbidden words, timezone, overlay style, safe margins, and 4:5 or 1:1 preference. Later generations and drafts must use the saved rules.
- Manual content ideas and captions, plus a caption and image assistant behind a mock provider until a human turns billing on.
- Image library: generated or uploaded PNG, JPEG, and WebP; private storage; SHA-256; provenance (`generated` or `uploaded`).
- Deterministic overlay text on 4:5 (1080×1350) and square (1080×1080) exports. Overlay text must match the approved string.
- Post lifecycle: `draft → review → approved → scheduled → publishing → published`, plus `failed`, `needs_review`, and `cancelled`. Approval stores actor, time, and revision. An edit of an approved or scheduled post clears approval and cancels queued work. Published posts stay immutable; a change is a new post.
- The operator picks the local time. The server stores UTC. The calendar shows the brand timezone and a UTC tooltip.
- PULSE's own queue publishes when due. Meta `scheduled_publish_time` is unused.
- One single-photo Page publish via `POST /{page-id}/photos`, storing the returned photo id, post id, and permalink after they are verified.
- Retry only for classified retry-safe failures (429 and transient 5xx), at most 3 attempts with backoff and jitter. Notify the owner if the post is still unresolved 15 minutes after it was due. A timeout after the publish request was sent is `needs_review`.
- Engagement snapshots at about 1 hour, 24 hours, and 7 days for reactions, comments, and shares when the API returns them. Missing values stay null and are labelled. CSV export of that table.
- Credits, a ledger, per-organization caps, a project USD spend record, and separate kill switches for generation and publishing.
- Audit events for security and content actions.
- Manual export of the image and caption when Meta App Review has not granted public publishing. The export control must not say the post was published.
- Invite pilot: 10 generations, 1 Page, 14 days. The plans page shows Creator at US$32/month for 3,200 credits and 1 Facebook Page, 1 Instagram, and 1 Threads, and Ultra at 5,000, 10,000, or 15,000 credits. Each credit is one cent of the 2× marked-up model price before a discount. Each Ultra step costs more. The running product still connects one Facebook Page. A yearly price is 35% less than that monthly price for the same credits. Monthly has no discount. Credit top-ups may discount the face value by up to 49% while the price stays above model cost. Uploaded-media scheduling stays inside a fair-use cap. Billing may be manual for the first pilots. Stripe stays in test mode until Stage 14 and live mode stays off.
- Privacy, terms, data-deletion instructions, disconnect, and a Meta review packet at Stage 14.

## Canonical routes

The UI spec is the route map. Older PRD paths are aliases to add only if a redirect is needed.

| Route | Purpose |
| --- | --- |
| `/` | One-screen public homepage |
| `/login`, `/onboarding` | Account and first brand |
| `/app/overview` | Counts, next posts, empty states |
| `/app/studio` | Idea, caption, image, overlay |
| `/app/library` | Upload, filter, reuse, archive |
| `/app/calendar` | Week, month, timezone |
| `/app/posts/[postId]` | Preview, revise, approve, schedule, cancel |
| `/app/queue` | Scheduled, publishing, published, failed, needs review |
| `/app/analytics` | Supported engagement and explicit gaps |
| `/app/brand` | Brand DNA |
| `/app/settings` | Page connection, credits, billing, privacy |
| `/app/operations` | Owner-only jobs and reconciliation |

Homepage navigation is Home, AI Studio, Calendar, Facebook Publishing, Analytics, Pricing, Login, and a beta CTA whose label matches whether signup exists.

App sidebar order is Overview, AI Studio, Content Library, Calendar, Publishing Queue, Facebook Analytics, Brand DNA, Settings & Billing. Operations stays off that list for ordinary members.

## Out of scope for v0.1

- Reels, automated video, talking avatars, and any other video pipeline.
- Instagram, TikTok, YouTube, X, and multi-network scheduling.
- Scraping, competitor intelligence, and trend radar.
- Unattended publishing, engagement replies, and AI that predicts or optimizes growth.
- Ads Manager, monetization reporting, revenue attribution, and unverified reach or impressions presented as facts.
- Whitelabel, client approval chains, enterprise SSO, and team features beyond the stored roles.
- Multi-photo posts, text-only feed posts as a launch requirement, and the Plus tier (3 Pages, 90 images, US$39).
- A 30-day idea calendar generator. The PRD inclusion table names it, and the priority list marks it P1. v0.1 ships manual ideas. The generator waits until P0 publish and cost controls are in place.
- Using the full $500 as an image budget.

## Success targets

These are beta targets from the PRD. Stage 00 has no users and no measurements.

| Target | Gate |
| --- | --- |
| Activation | At least 60% of invited testers connect one Page and publish one approved post |
| Reliability | At least 99% of approved due posts become published or explicitly flagged within 15 minutes, Meta outages aside |
| Duplicates | Zero confirmed duplicate Page posts caused by an automatic blind retry |
| Usefulness | Median approved-template image and caption queued within 5 minutes |
| Cost | Generation spend at or below 35% of subscription revenue for most paying testers, and never above the organization hard cap |
| Commercial | At least 10 paying customers or signed monthly commitments, plus 3 retention interviews |

## v0.1 product caps

- One organization, one brand, and one Page for Pilot and Creator.
- One image per generation request.
- At most one safe automatic retry for a generation.
- At most three retry-safe publish attempts, and zero automatic retries after an ambiguous send.
- Uploaded media needs an explicit rights confirmation. The product does not certify copyright or originality.
- Factual, news, and health claims require the operator's confirmation before approval.

## Stage 00 boundary

This stage records scope and conflicts. It does not scaffold the app, install packages, create accounts, call providers, publish to Facebook, or change production systems.

## Owner expansions after the lock

**Recorded:** 11 December 2026. The lock above stays the original boundary. Later owner decisions added work the lock had marked out of scope or left unspecified. The current completed list is `docs/BUILD_RECORD.md`. The remaining production list is `docs/PRODUCTION_PLAN.md`.

- The visible name is Mirevana. Packages, database names, routes, CSS tokens, and environment keys stay PULSE.
- Plans now price Creator, Studio, House, and Agency, plus credit top-ups. Account allowances on the plans page include Instagram and Threads as well as Facebook Pages. The running product still connects one Facebook Page.
- Image, video, cinema, ads, and marketing studios quote published model prices. Live calls stay off.
- Settings can show a linked Instagram account and can start a separate Threads login. Neither network can publish.
- Settings stores an automatic-posting choice. That choice does not send a post. A person still approves a post before schedule or publish until that switch is wired to a publisher and the owner turns the publisher on.
- Page learning is one saved summary of the connected Page’s own posts. It is not a scraper. Audience age is stored only when Graph returns it, and this login does not request that.
