# Meta app checklist

Stage 10 checked the Graph API changelog on 7 December 2026. The current version is **v27.0**. PULSE pins `v27.0`. `is_ai_generated` on post edit is a later stage and is not used here.

Repository defaults keep `ENABLE_META_PUBLISH=false` and `PUBLISH_MODE=mock`. Publish once on an approved post sends one image only in test-page mode when the Page id matches. Production publishing stays off. One approved photo was posted once to the connected Page from outside the app, and that photo was not sent again. Calls Network is connected. Instagram is not linked. Threads login exists and no Threads account is connected. Analytics may read the Page feed. Reach and views stay unavailable.

## App setup

1. Create a Meta app that can use Facebook Login and Pages.
2. Add the Facebook Login product. A Login for Business configuration is optional.
3. Register this exact callback URL on the app:

   `{APP_URL}/api/meta/callback`

   Facebook, Instagram, and Threads share one callback because the Meta app keeps a single redirect URI. On this machine that URL is `https://localhost:3107/api/meta/callback`. Instagram is read from the Facebook login, and a Threads login is recognized by its state on the same address. `META_REDIRECT_URI` must match it exactly. Meta rejects `127.0.0.1`. The example app URL in `.env.example` stays `http://localhost:3000`. Set `META_REDIRECT_URI` when the public URL differs from `NEXT_PUBLIC_APP_URL`.
4. Leave these commented in `.env.example`. Put real values only in untracked server environment files:

   - `META_APP_ID`
   - `META_APP_SECRET`
   - `META_TOKEN_ENCRYPTION_KEY` — 32 bytes, 64 hex characters or base64url. Generate it locally. Do not commit it and do not store it in Postgres.
   - `META_LOGIN_CONFIG_ID` — optional. When set, the login URL sends `config_id` and does not send `scope`.

5. Scopes when no login configuration id is set: `pages_show_list`, `pages_manage_posts`, `pages_read_engagement`, `pages_read_user_content`, and `read_insights`. `pages_read_user_content` is requested only so comment counts on the Page's own posts can be read. `instagram_basic` is not requested. Facebook Login on this app rejects that scope and blocks the dialog. A linked professional Instagram account is still read from the Page when Facebook returns it. `read_insights` is requested so view counts, reaction counts, and follower country and city can be read. Facebook does not return Page age or gender. A missing breakdown stays unavailable. The current Page token does not include a new scope until Facebook is connected again. Do not request `instagram_content_publish` or `threads_content_publish`. Threads uses its own app id and `threads_basic` only, and it returns to the same callback as Facebook.
6. The Page must include the task `CREATE_CONTENT`. PULSE lists Pages that lack it and refuses to select them.
7. Development mode only allows people with a role on the app to connect. App Review is an external blocker. Do not assume every creator can connect.
8. One Page per organization. Disconnect revokes the stored row and deletes its secret. Reconnect on the same brand replaces the previous Page.

## What the server does

1. `POST /api/meta/connect` stores the SHA-256 of a random state for 10 minutes, bound to the signed-in user, organization, and brand, then returns the Facebook dialog URL. The URL does not contain the app secret.
2. `GET /api/meta/callback` exchanges the code on the server, exchanges that user token for a long-lived token, and reads `GET /v27.0/me/accounts?fields=id,name,access_token,tasks`.
3. Page tokens are encrypted before they are written. The browser receives page id, name, tasks, and whether the Page can be selected.
4. `POST /api/meta/pages` stores the chosen Page token as ciphertext. `token_secret_ref` is the id of that secret row.
5. `POST /api/meta/disconnect` deletes the secret and marks the Page revoked.

If the app id, app secret, or encryption key is missing, the settings screen says Facebook connection is not set up. With those values set, Settings shows the connected Page. Calls Network is connected on this project.

The migration `supabase/migrations/20261207200000_meta_connection.sql` was applied in the Pulse SQL editor on 11 December 2026. `meta_oauth_states`, `meta_page_secrets`, and `begin_meta_oauth` exist. The Threads migration `supabase/migrations/20261211160000_threads_connection.sql` was applied the same day. `POST /api/posts/[postId]/publish` is the test-Page photo route. It does not run unless the server flags and the exact test Page allow it.
