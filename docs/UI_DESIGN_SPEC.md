# PULSE UI design specification — locked v1

**Status:** implementation baseline for the Facebook-first lean MVP, 6 December 2026.
**Source of visual truth:** `reference/pulse-approved-concept.png` supplied with this pack (and the image the owner attaches to Cursor). The **top portion** of that concept is the public homepage. The five miniature dashboards **below the top homepage** are previews of **separate app pages**, not content to append below the homepage. The reference photo of candles is visual composition guidance only: do not copy or reuse candle-brand identity, text, footage, packaging or other third-party creative assets. Build original PULSE visual/demo assets.

## A. Visual design principles

1. Premium editorial, warm/off-white, restrained, rounded and minimal. A striking media-led home screen, not a data-heavy SaaS landing page.
2. Same visual language across all routes: same type scale, colour system, cards, border radii, controls, icon weight, motion and spacing. Do not let AI Studio or Analytics become a different template/theme.
3. Marketing landing page = **one viewport / no document vertical scroll** at supported default desktop and mobile viewport sizes. App pages **can** scroll internally and must not hide functionality at smaller sizes. Never apply global overflow:hidden to `/app` routes.
4. Functional over decorative: never show fabricated analytics as real, a non-working playback control, inaccessible menu links, fake free-trial promises or real publishing with mock states.
5. Use one consistent line-icon set (Lucide), one typography family (Manrope) and original PULSE wordmark + ECG/wave icon built as inline/local SVG.

## B. Exact proposed design tokens (implement once in CSS variables)

```css
:root {
  --pulse-canvas: #FCFAFB;
  --pulse-surface: #FFFFFF;
  --pulse-surface-soft: #FBF5F9;
  --pulse-sidebar: #191A21;
  --pulse-ink: #1B1720;
  --pulse-muted: #716A75;
  --pulse-border: #EAE3E9;
  --pulse-border-strong: #D8CFD8;
  --pulse-pink: #E855AE;
  --pulse-pink-soft: #FBE1F1;
  --pulse-plum: #823292;
  --pulse-plum-hover: #6D247C;
  --pulse-success: #157D56;
  --pulse-warning: #A76216;
  --pulse-danger: #C33951;
  --pulse-info: #2869BA;
  --pulse-focus: #7335BC;
  --pulse-shadow: 0 8px 30px rgb(34 20 42 / 7%);
  --pulse-ease: cubic-bezier(.2,.8,.2,1);
}
```

Pink is an **accent**, not default body-text colour. Use solid plum with white for primary interactive buttons to meet contrast targets; pink-to-plum gradient is permitted only where text contrast is tested. Use white and neutral UI elsewhere. Never convey state through colour alone.

**Spacing (4px scale):** `2,4,8,12,16,20,24,32,40,48,64` px. Standard card padding 20/24px; page padding 24/32px; form control 44px tall; gaps 8–16px; top-level sections 24–32px. **Radii:** 8px small chip, 12px input/button, 18px cards, 24px panels, 30px prominent landing hero. **Borders:** 1px subtle neutral. **Shadows:** one soft tier only, not exaggerated neumorphism.

**Typography:** Manrope 400/500/600/700/800 with fallback `ui-sans-serif, system-ui, sans-serif`. Display 44/52 at >=1440px (decrease at smaller widths), h1 36/44, h2 28/36, h3 20/28, body 15/24, compact 13/20, label 12/16. Prefer `clamp()` on marketing headlines. Letter spacing headings -0.025em, uppercase eyebrow +0.12em. Body max line-length 65ch. All browser-rendered text must remain actual text, not flattened images.

**Icons:** Lucide 18px regular navigation, 20px actions, 24px features, stroke ~1.8. Use `aria-hidden` when accompanied by text.

## C. Public landing homepage `/` — one screen, no page scrolling

- Root marketing layout `height: 100dvh; min-height: 0; overflow: clip;` (not the global `html`, `body`, or app layout).
- Page padding: 24px desktop; 16px tablet; 12px mobile. Header height: 64px desktop, 56px mobile. Main region occupies remaining available height with 16–24px gap.
- Desktop at >=1280px: header logo left, compact nav center (Home, AI Studio, Calendar, Publishing, Analytics, Pricing), right actions Login + Start Free/Join Beta. Hero is visually split into **large left media (~64–68%)**, a narrow **three-thumbnail rail (~96px)** and right **copy/benefits/CTA (~280–350px)**. Float two small rounded cards partially over the media: bottom-left promise and bottom-right concise value card. Keep a 20–24px gutter.
- Hero is a rounded original PULSE media panel with an image or actual playable product demo only after media exists. Otherwise show an original still/mock product screenshot with a **working** “View demo screens” control. Avoid dead play icons; do not show footage of an unrelated candle brand.
- Right panel: small wave mark + PULSE, headline "AI content for your Facebook Page", short subhead, exactly 4 live-MVP benefits (image generation; editable captions/overlays; content calendar & scheduling; Facebook Page publishing/engagement), one prominent CTA, and clear beta/trial wording that matches actual availability.
- Three miniature media thumbnails are optional at desktop only; each changes the main media and accessible title/description. Side dot controls for carousel must have keyboard functionality and useful labels, or omit them. Don't imitate a video timeline before video is supported.
- Do NOT place the five dashboard preview cards or design-component strip from the bottom of the concept below the landing hero; they are reference samples for the logged-in app pages.
- No scrollbars in public homepage at default supported widths/heights: 1440x900, 1280x720, 1024x768, 390x844 and 360x640. For short heights, hide thumbnail rail, supporting cards, extra benefit rows and reduce media height *before* allowing clipping of headline/primary CTA. At browser zoom 200% and accessibility text scaling, preserve access to navigation and CTA even if an internal overflow fallback is required—accessibility outranks the cosmetic no-scroll rule.
- Navigation links may visit dedicated short product preview routes or scroll-independent modal previews; don't introduce long landing sections. Any secondary public routes share header/theme and may scroll as needed.

## D. Logged-in product shell

- Desktop: persistent dark sidebar width `232px`; optional collapse to `72px`. App header height `64px`; content workspace panel on off-white canvas. Sidebar background `--pulse-sidebar`, white text; active destination uses soft pink or dark plum fill, with clear focus state. Logo at top. Sidebar order: Overview, AI Studio, Content Library, Calendar, Publishing Queue, Facebook Analytics, Brand DNA, Settings & Billing. `Operations` only for explicitly authorized admins.
- Top bar contains current brand selector (when multiple brands allowed), Page connection status, compact credit balance, account menu; use a status label and never imply connected when not verified.
- `min-width:0` on grids and panels to prevent horizontal overflow. App content `overflow-y:auto` as needed; avoid nested scroll traps. Sticky app header optional.
- Tablet 768–1023: collapsed left rail (72px), expandable menu on click, main content two-column where feasible.
- Mobile <768: top bar 56px, accessible menu sheet with a visible close action, one-column primary canvas, fixed bottom action only where it does not hide editors; scrolling allowed inside app. Do not squeeze desktop sidebar into 360px.

## E. App routes and required UI states

**Canonical routes** (frontend; legacy source PRD route names may be normalized to these via redirects):

- `/login`, `/onboarding`: branded login/signup, create brand, audience/niche/timezone; no real Page connection implied before OAuth.
- `/app/overview`: Page/brand selector, post counts, published/scheduled/failed counts, next due posts, actionable empty state; never invent reach numbers.
- `/app/studio`: prompt textarea, topic/format templates, caption editor, cost estimate/remaining credits, generate button, job state, image preview, editable text overlay controls, save as draft. In mock stages all results are clearly sample/demo.
- `/app/library`: masonry or uniform image cards, uploaded/generated labels, status, filter/search, owned asset details, archive; responsive cards and empty state.
- `/app/calendar`: week/month, local timezone prominently displayed, day cards/post thumbnails, states, keyboard-friendly scheduling edit; mobile agenda layout.
- `/app/posts/[postId]`: image/caption preview, Page selection, edit/revise, request review/approve, schedule/cancel and actual publish only after enable flag. Editing approved content invalidates approval.
- `/app/queue`: scheduled, processing, published, failed, needs-review; retry only when permitted by worker safety state.
- `/app/analytics`: supported post interactions (reactions/comments/shares), comparisons and support flags; views/reach labelled unavailable if unsupported; no fabricated metrics or fake positive growth indicators.
- `/app/brand`: Brand DNA controls (name, niche, audience, tone, timezone, overlay style, character limits, banned words, defaults); server-authorized writes once backend ready.
- `/app/settings`: Facebook connection/reconnect, usage/credits, billing, account controls, privacy/delete actions.
- `/app/operations`: privileged health view and manual reconciliation, hidden for ordinary users.

Each page must implement `loading`, `empty`, `error`, `success`, and `offline/disconnected` as applicable. Keep consistent page header (`eyebrow`, `h1`, optional action), card density, form affordances, skeleton animation and keyboard focus. Any analytics UI with demo data must say “Demo data” prominently.

## F. Component inventory

Shared components `PulseLogo`, `AppSidebar`, `AppTopbar`, `PublicHeader`, `PageHeader`, `Button`, `IconButton`, `Input`, `Textarea`, `Select`, `Tabs`, `Badge`, `StatusPill`, `Toast`, `Dialog`, `EmptyState`, `ErrorState`, `Skeleton`, `MetricCard`, `ContentCard`, `AssetGrid`, `CaptionEditor`, `ImageStage`, `OverlayControls`, `PostPreview`, `SchedulePicker`, `CalendarWeekGrid`, `CalendarMonthGrid`, `QueueTable`, `AnalyticsChart`, `BrandForm`, `CreditCounter`, `ConnectFacebookCard`.

Statuses: `draft` neutral, `review` amber, `approved` plum, `scheduled` blue, `publishing` spinner, `published` green, `failed` red, `needs_review` amber, `cancelled` neutral. Include status text + icon, never colour only.

Buttons: primary plum solid with white, secondary white outline dark text, tertiary ghost dark text, destructive red with dialog. Inputs h44, medium radius, labelled, error slot, focus ring >=2px; min touch targets 44px. Overlays use deterministic vector or image renderer; text editable, not baked into an opaque AI image.

## G. Design QA & screenshot acceptance

Use Playwright screenshots at 1440x900, 1280x720, 1024x768, 390x844, 360x640; capture homepage and each dashboard view. Check no homepage document scroll, CTA and navigation accessible, text not overlapping images, content is legible, header and dialog keyboard operation, visible focus rings, reduced-motion support, no unjustified page-specific styles. Produce a `docs/design/visual-qa.md` with screenshots, differences from reference, and explicit passes/fails. Mock sample numbers must be clearly labelled and removed or replaced before production.
