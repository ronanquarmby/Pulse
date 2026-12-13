# What is left before production

**Updated:** 11 December 2026. This is the remaining work before a customer can pay for a monthly plan or a top-up, spend those credits on a generation, schedule it, publish it, and have Mirevana learn from the Page they connected.

Stripe is one of these gates. It is not the only one. Nothing in this file turns on Facebook publishing, paid models, or live charges. Repository defaults stay `ENABLE_META_PUBLISH=false`, `ENABLE_BILLABLE_AI=false`, `ENABLE_STRIPE_LIVE=false`, and `PUBLISH_MODE=mock`.

What is already built is `docs/BUILD_RECORD.md`.

## The path a paying customer still needs

1. **Credits from a payment.** Signup creates a wallet at 0. Plans and top-ups are priced and displayed, and the page cannot collect a card. Stripe test Checkout has to grant the plan or top-up credits once, ignore duplicate webhooks, and expire or cancel cleanly. Live Stripe stays off until that test path is proven and the owner turns it on. A discount still has to stay above provider cost. With 2× markup the deepest published pack cut is 49%. Do not grant credits by hand unless the owner asks.
2. **A live generation that spends those credits.** Studios quote a price and enqueue a hold. When `ENABLE_BILLABLE_AI` is on and the operator confirmation is set, the worker sends one priced image, keeps the same idempotency key if the result is unclear, and captures the quoted hold. The flag stays off in the repository, so the worker still uses the mock image. Video files, reference images, batches, character training, and ChatGPT Image are not sent. Combinations with no published price stay unlisted. The wallet is still 0 until a payment or an owner grant adds credits. A person still approves a draft before it can be scheduled or published.
3. **Approval, then a real schedule.** This is in place for mock mode. An approved post can take a date and time in the brand timezone, including a refusal when daylight-saving time is missing or repeated. The queue shows the real job. The worker claims a due job once, recovers an expired lease, and in mock mode marks the post published without calling Facebook. An unclear result stays in needs review and is not retried. Editing the caption clears the approval. The automatic-posting switch still does not send a post.
4. **Publish from the product.** One photo was posted once to Calls Network from outside the app. An approved post can now be sent once from the product: one image and its caption, only for a Page the organization owns, and only when the server is in test-page mode and the Page id matches. A timeout after the request is sent stays in needs review and is not posted again. Production publishing stays off. Reels, multi-photo posts, and video posts stay out of this publisher. The worker still does not call Facebook.
5. **Learn from the connected Page’s own posts.** Done as one summary row per organization. Topics are hashtags from that Page’s own posts. Tone stays empty because a model is not called. Pace and the image/video mix are saved only from fields Graph returned. An unchanged Page is not rewritten and does not call a model. A later create adds that summary to the brand rules. No credits are reserved because no model is called. Audience and age stay empty: this login does not request `read_insights`, and those values are not invented. The summary does not scrape other accounts, reply to comments, or publish.
6. **Instagram and Threads after Facebook publishing works.** Settings can see a linked Instagram account and can start a Threads login. Calls Network has no linked Instagram account, and no Threads account is connected. Publishing to either network needs a real account, a public image URL Meta can fetch, and the publishing permission that is intentionally not requested today. The 15-minute private storage links cannot be that image URL. Do this after the Facebook publisher and the credit path work.
7. **Privacy, review, and a real domain.** Account export and deletion are still a later stage. Disconnect exists for Facebook and Threads. Meta development mode only allows people with a role on the app. A production callback cannot stay on `https://localhost:3107`. App Review has to cover the Page scopes already used, and any later Instagram, Threads, or insights scopes, before a stranger can connect. Privacy, terms, and a data-deletion URL have to exist for that review.
8. **Deploy, then invite.** Web, database, one worker, and the private media bucket need separate production secrets. The cash ceiling stays $500 excluding labor. AI testing stays $120 total and $4 a day unless the owner raises the server budget row. The first launch is an invite, after a signed-in path can pay in test mode, generate within the cap, approve, schedule, and publish one test-Page photo exactly once.

## Enforcement that is still missing

- A customer monthly credit ceiling, stored per organization and checked when a job is queued. The project caps still win if they are lower.
- A daily post plan: how many posts, and how many are images versus videos. Zero is a valid choice. The plan is checked on the server.
- The plans page advertises 1, 2, 4, or unlimited Facebook, Instagram, and Threads accounts. The product still connects one Facebook Page and one Threads login. Enforcement of those allowances waits until more than one account can be stored.

## Order

Do not start these in one session. The owner picks the next stage.

Suggested order from here: Stripe test billing, then privacy and the production domain. The saved Page summary is in place and has not called a model. The live image path exists and has not called a model. Instagram and Threads publishing stay behind Facebook publishing and a real account to test with. Scheduling already runs in mock mode. The test-Page photo button exists and has not sent a second photo.
