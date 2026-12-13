# Mirevana build record

**Updated:** 11 December 2026. The visible product name is Mirevana. Packages, database names, routes, CSS tokens, and environment keys stay PULSE.

This file is what is already built. What is still required before customers can pay, generate, schedule, publish, and learn from a Page is `docs/PRODUCTION_PLAN.md`. Stage-by-stage status is `docs/STAGE_STATUS.md`.

Repository defaults stay `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, `ENABLE_STRIPE_LIVE=false`, and `PUBLISH_MODE=mock`. A client toggle or query string cannot turn a flag on.

## Database

Applied on PULSE project `gekfkcocszqqnckyrzsf` only:

| Migration | What it added |
| --- | --- |
| `20261207120000_tenant_foundation.sql` | Organizations, members, brands, Facebook Page rows, ideas, assets, posts, revisions, publish jobs, publish attempts, metric snapshot tables, wallets, the credit ledger, generation jobs, audit events. Access is default-deny. |
| `20261207140000_content_approval.sql` | Brand rules, drafts, numbered revisions, and approval. Editing an approved post clears approval. |
| `20261207160000_generation_credits.sql` | Credit holds, project budget row, and generation enqueue. New organizations start at 0 credits. |
| `20261207180000_asset_library.sql` | Asset registration and library helpers. |
| `20261207200000_meta_connection.sql` | Facebook Login state, encrypted Page tokens. Applied 11 December 2026. |
| `20261208140000_generation_quote.sql` | Priced generation enqueue. Applied 10 December 2026. |
| `20261211160000_threads_connection.sql` | Threads connection rows and save/disconnect functions. Applied 11 December 2026. |
| `20261211180000_generation_draft.sql` | A succeeded image job can be saved as one draft. Applied 11 December 2026. |

`publish_jobs` and `post_metric_snapshots` are tables only. No worker claims publish jobs, and no job writes metric snapshots.

## Accounts and the public site

- Sign-up and login work when Supabase auth is configured. Creating an account does not connect a Page, issue credits, or start billing.
- The homepage is one screen. The hero cutout plays `apps/web/public/home/homepage-hero.mp4`. Signed-in visitors keep the account chips on public pages: a short Page name, the credit balance, and a profile icon.
- Plans at `/pricing` and `/app/plans` list Creator US$32 / 3,200 credits and Ultra at 5,000 / 10,000 / 15,000 credits, plus top-ups from 100 to 100,000 credits with discounts up to 49%. Yearly is 35% off. Markup is 2× provider cost. The page says billing is off. It cannot start a subscription or collect a card.
- Account, settings, and the signed-in header use the light theme. Facebook, Instagram, and Threads sit in one Settings connections card.

## Brand, drafts, and library

- Brand DNA saves niche, audience, tone, timezone, hashtags, and rules, including the automatic-posting choice.
- A typed caption can be saved as a draft. A library image can be saved as a draft after a rights confirmation. Approval is `POST /api/posts/:id/approve` and requires the current revision and a ready image.
- The library stores JPEG, PNG, and WebP up to 8 MB in the private Supabase bucket `pulse-media` when the Supabase URL and service role are set. Keys are `org/{organization}/brand/{brand}/...`. Preview links last 15 minutes. Local disk is the fallback only when Supabase is not configured. Overlay export is 1080×1350 or 1080×1080.
- The overview for a signed-in account counts real post rows. With no drafts it shows an empty workspace and the connected Page name.

## Credits and studios

One credit is one cent of the marked-up provider price: `max(1, ceil(providerUsd × 2 × 100))`. The project caps are $120 total, $4 a day, and $2 a day per organization. A mock success settles at $0 and releases the hold. An empty wallet stops at not enough credits.

These studios quote a published price and can enqueue a priced job:

| Surface | Route |
| --- | --- |
| AI Studio home | `/app/studio` |
| Create image | `/app/studio/image` |
| Edit image | `/app/studio/edit` |
| Create character | `/app/studio/character` |
| Create video | `/app/studio/video` |
| Edit video and motion control | `/app/studio/video/edit` |
| Cinema Studio | `/app/studio/cinema` |
| Ads Studio | `/app/studio/ads` |
| Marketing Studio | `/app/studio/marketing` |

Uploaded pictures and clips for a job are stored under that organization and brand. With billable AI off, the worker settles jobs with the mock provider. With the flag and the operator confirmation on, one priced image is requested and the quoted hold is captured. A succeeded image job is saved as one draft on that brand. The draft still needs a person to approve it before it can be scheduled or published. A video job still has no file, so it does not become a draft. Character training stays in this browser under `pulse-characters` and is not a provider reference id. Plan counts use Recraft V4.1 Pro for an image post and Genjutsu motion transfer at 720p for a 5-second video post, each plus a caption hold. Those counts are examples of how the same credit balance can be spent.

## Facebook, Instagram, and Threads

- Facebook Login uses Graph `v27.0`. Scopes are `pages_show_list`, `pages_manage_posts`, `pages_read_engagement`, `pages_read_user_content`, and `read_insights`. `pages_read_user_content` is only for comment counts on the Page's own posts. `instagram_basic` is not requested because this app's Facebook Login rejects it. A linked Instagram account is still read from the Page when Facebook returns it. Insights cover view and reaction counts, plus follower country and city when Facebook returns them. Facebook does not return Page age or gender. The tone shown is the Brand DNA tone. A model is not called. `instagram_content_publish` and `threads_content_publish` are not requested. A Page connected before a scope was added does not return that data until it is connected again. Connecting a Page rewrites the saved summary for that Page. Recent posts show the picture or video Facebook returns. A model is not called to describe them.
- Calls Network is the connected Facebook Page. Settings shows it as connected, with reconnect and disconnect. Test-publishing copy appears only when the server process is in test-page mode.
- After a Page is connected, Settings asks Graph whether a professional Instagram account is linked. Calls Network has none, so Instagram shows “Not linked”. There is no separate Instagram disconnect.
- Threads uses its own login, `threads_basic` only, and its own token. Facebook, Instagram, and Threads share `https://localhost:3107/api/meta/callback`. No Threads account is connected. Connecting Threads does not disconnect Facebook and does not send a post.
- The product still stores one Facebook Page per organization, even though the plans page lists larger account allowances.
- Analytics reads the connected Page through Graph: name, about, category, followers when returned, and up to 15 posts with reactions, comments, and shares when the token can read them. Reach and views are labelled unavailable. If the token cannot read posts, the screen says to reconnect and allow reading the Page’s posts. Save Page summary stores one row for that organization: hashtags, pace, and image/video mix from those posts. It rewrites the row only when the newest post changes. Tone and audience age stay empty. A model is not called.
- One approved photo was posted once to Calls Network from outside the product, with the owner’s approval. That photo must not be posted again. An approved post now has Publish once. It uploads one image only when the server allows the test Page and the person confirms. `refuseMetaPublish` still rejects an unguarded publish call.

## What the screens still sample

The unsigned demo calendar, queue, post page, and operations stay labelled samples. Signed-in calendar and queue use real rows. An approved post can be published once when the server allows the test Page. The automatic-posting switch saves the brand choice and does not send a post. Homepage copy still says a person approves a post before it can be scheduled or published.
