# Visual QA

## Stage 05 — mock workspace routes

**Date:** 7 December 2026.  
**Routes:** studio, library, calendar, queue, analytics, brand, settings, operations, and `/app/posts/sample-scheduled`, after “Open demo workspace”.

Every route carries a Demo data badge, a disconnected-Page banner, and Demo / Loading / Empty / Error states. Playwright checked horizontal overflow at 1440×900, 390×844, and 360×640. Screenshots are the viewport.

| Route | Desktop | Mobile |
| --- | --- | --- |
| AI Studio | `apps/web/e2e/screenshots/studio-1440x900.png` | `apps/web/e2e/screenshots/studio-390x844.png` |
| Content Library | `apps/web/e2e/screenshots/library-1440x900.png` | `apps/web/e2e/screenshots/library-390x844.png` |
| Calendar | `apps/web/e2e/screenshots/calendar-1440x900.png` | `apps/web/e2e/screenshots/calendar-390x844.png` |
| Publishing Queue | `apps/web/e2e/screenshots/queue-1440x900.png` | `apps/web/e2e/screenshots/queue-390x844.png` |
| Facebook Analytics | `apps/web/e2e/screenshots/analytics-1440x900.png` | `apps/web/e2e/screenshots/analytics-390x844.png` |
| Brand DNA | `apps/web/e2e/screenshots/brand-1440x900.png` | `apps/web/e2e/screenshots/brand-390x844.png` |
| Settings | `apps/web/e2e/screenshots/settings-1440x900.png` | `apps/web/e2e/screenshots/settings-390x844.png` |
| Operations | `apps/web/e2e/screenshots/operations-1440x900.png` | `apps/web/e2e/screenshots/operations-390x844.png` |
| Post | `apps/web/e2e/screenshots/post-1440x900.png` | `apps/web/e2e/screenshots/post-390x844.png` |

Phone calendar uses an agenda. Desktop week view uses seven columns. Analytics labels reach, views, and monetization Unavailable. The reaction chart is marked Demo count.

## Homepage visual correction — light blue

**Date:** 7 December 2026.  
**Route:** `/` on the Playwright server at `http://127.0.0.1:3107`.  
**Source:** the attached Facebook Content Hub mockup. Only the top homepage composition is implemented. The five dashboard panels and the component strip are not stacked under the homepage.

Desktop viewports assert `scrollHeight <= innerHeight` and no horizontal overflow. Phone viewports may scroll so the CTA stays reachable. `html` and `body` stay `overflow: visible`.

| Viewport | Document scroll | Headline | CTA | Screenshot |
| --- | --- | --- | --- | --- |
| 1632×958 | None | Inside the viewport | Join beta visible | `apps/web/e2e/screenshots/home-1632x958.png` |
| 1440×900 | None | Inside the viewport | Join beta visible | `apps/web/e2e/screenshots/home-1440x900.png` |
| 1280×720 | None | Inside the viewport | Join beta visible | `apps/web/e2e/screenshots/home-1280x720.png` |
| 390×844 | Scroll allowed | Visible | Join beta visible | `apps/web/e2e/screenshots/home-390x844.png` |
| 375×667 | Scroll allowed | Visible | Join beta visible | `apps/web/e2e/screenshots/home-375x667.png` |
| 360×640 | Scroll allowed | Visible | Join beta visible | `apps/web/e2e/screenshots/home-360x640.png` |

Two screenshot passes at 1632×958: the first pass left the feature card tight against the thumbnail rail and the play controls smaller than the mockup. The second pass enlarged the play and seek controls at 1440px and taller, and pulled the feature card inward. Desktop tests still report no document scroll.

Kept on purpose, against the mockup wording: “Join beta” instead of “Start Free Trial”, “Invite only • You approve before publish” instead of “No credit card required”, and approval wording instead of “publish automatically”. The play control opens a Preview dialog. It does not play or seek a video, so the mockup’s “5” badges are omitted. There are three carousel pills, one per still. The mockup draws two. Hero photos are original stand-ins in `apps/web/public/home/`, not the mockup file.

## Stage 04 — workspace shell and overview

**Date:** 6 December 2026.  
**Route:** `/app/overview` after choosing “Open demo workspace”.

The app is allowed to scroll. Playwright checked horizontal overflow only. Every listed viewport was within 1px. Screenshots are the viewport, so content below the fold is reached by scrolling.

| Viewport | Horizontal overflow | Shell | Screenshot |
| --- | --- | --- | --- |
| 1440×900 | Pass | Full sidebar, 232px | `apps/web/e2e/screenshots/overview-1440x900.png` |
| 1280×720 | Pass | Full sidebar. The lower cards continue below the viewport | `apps/web/e2e/screenshots/overview-1280x720.png` |
| 1024×768 | Pass | Full sidebar. This width is the desktop breakpoint | `apps/web/e2e/screenshots/overview-1024x768.png` |
| 390×844 | Pass | Menu button, no sidebar | `apps/web/e2e/screenshots/overview-390x844.png` |
| 360×640 | Pass | Status sits on a second header row. No overlapping controls | `apps/web/e2e/screenshots/overview-360x640.png` |

At 800px wide the sidebar measures under 90px and “Open navigation” opens the menu. Escape closes it. At 1440px, Collapse sidebar narrows the rail and Expand sidebar restores it.

The overview counts are labeled Demo count. The Page badge says “Not connected”. Credits say “Credits not issued”. Sample states Demo data, Loading, Empty, and Error all render. The other workspace routes show “Coming in next stage” and do not pretend to edit, publish, or chart results.

UX note: before the demo is opened, the page heading is “Demo workspace” while the browser tab still uses the route title, such as “Overview”.

## Stage 03 — public homepage

**Date:** 6 December 2026.  
**Route:** `/` on the Playwright server at `http://127.0.0.1:3107`.

Playwright asserted `documentElement.scrollHeight <= innerHeight` and `scrollWidth <= innerWidth`, a visible Join beta link, a visible Log in link, and a headline box inside the viewport. A browser pass then switched the hero, opened Explore product, followed Facebook Publishing, opened Join beta, opened Log in, and opened the phone menu.

| Viewport | Document scroll | Headline | CTA | Screenshot |
| --- | --- | --- | --- | --- |
| 1440×900 | None | Inside the viewport | Join beta visible | `apps/web/e2e/screenshots/home-1440x900.png` |
| 1280×720 | None | Inside the viewport | Join beta visible | `apps/web/e2e/screenshots/home-1280x720.png` |
| 1024×768 | None | Inside the viewport | Join beta visible | `apps/web/e2e/screenshots/home-1024x768.png` |
| 390×844 | None | Inside the viewport | Join beta visible | `apps/web/e2e/screenshots/home-390x844.png` |
| 360×640 | None. Measured scrollHeight 640 | Inside the viewport. Bottom at 528px | Join beta visible | `apps/web/e2e/screenshots/home-360x640.png` |

At 1440×900 the layout is media, a 96px thumbnail rail, and the copy column. The rail labels are Studio, Week, and Queue. Pressing Week replaces the main sample with the week layout. The two floating cards read “Create. Approve. Schedule.” and the approval sentence. They are hidden below 1280px or below 860px tall, which is why 1280×720 has no rail and no floats.

At 1024×768 and 390×844 the header keeps the logo, Log in, and the menu. The four benefits and the invite note stay. At 360×640 those extras and Explore product are hidden so the headline and Join beta stay fully on screen. The menu still opens, closes with Escape, and links to Facebook Publishing.

`html` and `body` stay `overflow: visible`. Only `.home-screen` uses `height: 100dvh` and `overflow: clip`. `/app` does not use that shell, so the product page can scroll.

Differences from the concept, kept on purpose: no candle art, no Fishing Tips name, no play icon, no “Start Free Trial”, no “No credit card required”, no reach or revenue figure, and no connected-Page badge. The hero is an original sample layout. Signup is not open, so the action is Join beta and the invite page says so.

## Stage 02 — component catalogue

**Date:** 6 December 2026.  
**Route:** `/design-system` on the Playwright server, with `PULSE_DESIGN_CATALOGUE=1`.

The homepage and dashboard screenshots in the design spec belong to Stages 03–05. This pass covers the component catalogue.

| Viewport | Horizontal overflow | Result | Screenshot |
| --- | --- | --- | --- |
| 1440×900 | 0 | Pass | `apps/web/e2e/screenshots/design-system-1440x900.png` |
| 1280×720 | 0 | Pass | `apps/web/e2e/screenshots/design-system-1280x720.png` |
| 1024×768 | 0 | Pass | `apps/web/e2e/screenshots/design-system-1024x768.png` |
| 390×844 | 0 | Pass | `apps/web/e2e/screenshots/design-system-390x844.png` |
| 360×640 | 0 | Pass | `apps/web/e2e/screenshots/design-system-360x640.png` |

At 360px the swatches, buttons, and status pills wrap. The heading and primary actions stay on screen. The catalogue is allowed to scroll vertically. The one-screen rule applies to the future homepage, not this page.

Keyboard check: opening Destructive shows the dialog “Delete this draft?”. Escape closes it. The Playwright test passed.

Production check: `next start` on port 3108 without `PULSE_DESIGN_CATALOGUE` returned **404** for `/design-system` and **200** for `/`.

No sample reach, revenue, or connected-Page numbers are shown.
