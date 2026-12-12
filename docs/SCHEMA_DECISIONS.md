# Schema decisions — Stage 06

**Date:** 7 December 2026.  
**Migration:** `supabase/migrations/20261207120000_tenant_foundation.sql`.  
**Project ref:** `gekfkcocszqqnckyrzsf`.  
**Status:** written locally. Not applied to the remote database.

`reference/PULSE_schema.sql` is unchanged and must not be executed.

| Defect | Decision |
| --- | --- |
| Service role bypasses RLS | Browser roles get SELECT policies only. Inserts, updates, and deletes have no browser policy. `FORCE ROW LEVEL SECURITY` is on. Credit movement is a `service_role` function. |
| Page token visible to members | `token_secret_ref` is not granted to `authenticated` or `anon`. It may be null until a Page is connected. |
| Cross-tenant asset or Page | Composite foreign keys tie an idea, asset, Page, and post to the same brand. A revision copies the post's brand before insert. |
| Owner not required to be a member | A deferred constraint requires the owner row to be an owner member. `create_organization` inserts the org, owner membership, empty wallet, and audit row in one transaction. |
| Unique Page id blocks a revoked connection | Uniqueness applies only while `connection_state` is not `revoked`. |
| Deleting an asset clears a published post | The post's asset foreign key is `ON DELETE RESTRICT`. |
| Deleting an organization deletes audit | Audit and ledger rows use `ON DELETE RESTRICT`. |
| A generation job cannot exist before its asset | `generation_jobs.asset_id` is nullable. When set, it must belong to the same brand. |
| One publish job forever per post | Only one `queued`, `running`, or `retry` job may exist per post. Older finished jobs can remain. |
| Ambiguous publish can be marked retry | Job states include `needs_review` and `cancelled`. Attempt outcome is a closed list: `sent`, `ambiguous`, `failed`, `needs_review`, `reconciled`. Attempts are capped at 5. |
| Approved caption can change in place | An update that changes the caption or asset and leaves the state approved, scheduled, publishing, or published is rejected. |
| Credits can be applied twice | Ledger idempotency is unique. Reserve, capture, release, and adjustment update the wallet in the same transaction and refuse a negative balance or reserved count. A new organization starts at zero credits. |
| `updated_at` never moves | Page, post, publish job, and wallet updates set `updated_at`. |
| Membership lookup | `organization_members(user_id)` is indexed. |
| Timezone | Brand and organization timezones must match a simple IANA-like pattern, including `UTC`. |
| Audit visibility | Members can read audit rows only when their role is owner. |

Later stages still own overlay snapshots, the metrics window check, Stripe event ids, and storage bucket policy.
