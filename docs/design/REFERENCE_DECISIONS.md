# Design reference decisions

## Stage 05 — mock routes

**Date:** 7 December 2026.

- Studio, library, calendar, composer, queue, analytics, brand, settings, and operations are labeled demos. Buttons that look like publish, generate, upload, connect, or delete explain that the action is unavailable.
- A sample preview uses a local still. It does not call a model. The credit line says credits are not issued.
- Editing a scheduled or approved caption returns that sample to review. A sample time can be saved only after approval, and only in this tab.
- Queue rows include scheduled, processing, published, failed, and needs review. Retry is disabled. Needs review asks a person to keep the sample and does not send it again.
- Analytics interactions are demo counts. Reach, views, and monetization say Unavailable and have no number.
- Brand rules preview the caption limit and banned words. Settings repeats the invite facts and does not collect a card.
- Operations stays out of the public header and out of the main workspace list. The demo operator is the owner, so it remains under Owner.
- Harmless edits persist in `sessionStorage` for the tab. There is still no account.

## Homepage visual correction — light blue

**Date:** 7 December 2026. This is not a new stage.

- The attached mockup’s top section is the homepage. Dashboard previews underneath stay on their own routes.
- Active theme tokens are light blue: `#70C9F8`, `#DDF4FF`, `#398FD1`, `#EDF8FF`, canvas `#FAFCFE`. Primary buttons use dark text on `#70C9F8` because white on that blue fails WCAG AA. Pink and plum hexes are gone from the active token and shell styles. Historical Stage 02 notes still record the old plum values.
- Public CTAs say “Join beta”. Billing is not open, so the page does not say “Start Free Trial” or “No credit card required”.
- A person still approves a post before it can be scheduled or published. The feature card and the right-column lede say that.
- There is no demo video. Previous and next change the still. Play opens a Preview dialog that says the controls do not play footage.
- Thumbnail labels are the still names. They change the hero. The selected thumbnail uses the blue outline.
- Header links: Home `/`, Create menu to `/app/studio` and `/app/library`, Schedule `/app/calendar`, Analytics `/app/analytics`, Settings `/app/settings`, Log in `/login`, Join beta `/join`. Unauthenticated `/app` routes still show the Stage 04 demo gate. They do not yet redirect to `/login`.
- Below 1280px the center nav and the header trial pill hide. The hamburger menu and the column CTA remain. Below 768px the floating cards hide. Phone layouts may scroll.

## Stage 04 — workspace shell

**Date:** 6 December 2026.

- The workspace is a labeled demo. A visitor chooses “Open demo workspace” before any sample counts appear. Leaving the demo clears that choice for the tab. A query string cannot open it.
- The Page status is “Not connected”. Credits are “not issued”. There is no numeric balance and no connected badge.
- Overview counts are draft, review, scheduled, and failed samples. They do not include reach, views, or revenue.
- The demo operator is the owner, so Operations is in the menu. There is no separate admin role. The Operations screen is still only a placeholder.
- Stage 04 left studio, library, calendar, queue, analytics, brand, settings, and post pages as “Coming in next stage”. Stage 05 replaced those placeholders with labeled mock screens.
- The shell lives in `apps/web` with the routes. The shared package was not given those routes.
- Below 768px the sidebar is hidden and the menu sheet is used. From 768px to 1023px the rail is 72px. At 1024px and wider it is 232px, with a control to collapse it.

## Stage 03 — homepage

**Date:** 6 December 2026.

- The homepage headline is “AI content for your Facebook Page”. The four benefits are image generation, editable captions and overlays, the content calendar and scheduling, and Facebook Page publishing and engagement.
- Signup and billing are not available, so the action is “Join beta”. `/join` and `/pricing` state the invite pilot (10 generations, 1 Page, 14 days), Creator at US$19 per month when billing opens, and that Plus is not for sale. Neither page collects a card or creates an account. `/login` has no password form.
- There is no demo video, so the hero is a still sample and “Explore product” opens a dialog. The dialog links to `/preview/studio`, `/preview/calendar`, `/preview/publishing`, and `/preview/analytics`. Those pages may scroll. The homepage does not.
- Thumbnail buttons are labeled Studio, Week, and Queue. They change the main sample. They do not repeat the full card text inside a 96px column.
- The left float says “Create. Approve. Schedule.” The right float says a person checks the caption and image before queueing the approved revision.
- `PublicHeader` lives in `apps/web` because it knows these routes. The shared package still does not.
- The one-screen rule is only on `.home-screen`. `html` and `body` are not set to `overflow: hidden`.

## Stage 02 — tokens and components

**Stage:** 02, 6 December 2026.  
**Visual source:** `reference/pulse-approved-concept.png` and `docs/UI_DESIGN_SPEC.md`.

The top of the concept is the future homepage. The five small dashboards underneath are separate app pages. This stage builds the shared tokens and controls. It does not build the homepage or those dashboards.

## Matches

- Colours, spacing, radii, type sizes, shadow, focus colour, and icon sizes are the values in the UI spec. They live once in `packages/ui/src/styles/tokens.css`.
- Manrope 400–800 is loaded with `next/font`, with `ui-sans-serif, system-ui, sans-serif` as the fallback.
- Primary buttons are solid plum with white text. Secondary is a white outline. Tertiary is ghost. Destructive is red and is shown inside a dialog.
- Controls are at least 44px tall, with a 2px focus ring in `--pulse-focus`.
- Status pills include the status name and an icon. Colour is not the only signal.
- Pink is an accent swatch and a badge fill (`--pulse-pink-soft` with ink text). It is not body text.
- The wordmark is text plus an original ECG line. It is not a flattened image and it does not reuse the candle creative.

## Measured contrast

Ratios are from the token file. WCAG AA for normal text is 4.5:1.

| Pair | Ratio | Use |
| --- | --- | --- |
| White on plum | 7.45 | Primary button |
| White on plum hover | 9.57 | Primary hover |
| Ink on canvas | 16.98 | Body text |
| Muted on canvas | 5.03 | Eyebrows and secondary text |
| White on danger | 5.22 | Destructive button and error text |
| White on success | 5.12 | Available if a solid success button is needed later |
| White on warning | 4.77 | Available for solid warning buttons |
| White on info | 5.50 | Available for solid info buttons |
| White on sidebar | 17.34 | Future shell text |
| Pink on canvas | 3.19 | Accent shapes only |

A unit test reads `tokens.css` and fails if a required text pair drops below 4.5, or if body text stops using ink. Pink stays under 4.5 so it is not treated as a text colour.

## Deliberate differences from the concept

- No candle photography, Fishing Tips brand, play button, free-trial claim, “no credit card” line, automatic-publishing claim, or reach chart.
- Stage 02 left the public page as a scaffold. Stage 03 replaced that page with the homepage above.
- Sidebar, top bar, and the feature components in the spec inventory (calendar, charts, studio, library) wait for Stages 03–05. Token widths are reserved: sidebar 232px and 72px, headers 64px and 56px.
- Storybook is not installed. The catalogue at `/design-system` is the visual reference, which keeps the tool budget at zero.
- `/design-system` renders only when `NODE_ENV` is not `production`, or when the server variable `PULSE_DESIGN_CATALOGUE` is exactly `1`. A query string cannot open it. A production `next start` without that variable returns 404. Playwright sets the variable on its own server.

## Motion

Skeleton shimmer and the publishing spinner stop under `prefers-reduced-motion: reduce`. Focus rings remain.
