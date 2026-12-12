import { readFileSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const owner = "00000000-0000-4000-8000-0000000000d1";
const viewer = "00000000-0000-4000-8000-0000000000d2";
const other = "00000000-0000-4000-8000-0000000000d3";
const envelope = "v1.aaaa.bbbb.cccc";
const hash = "a".repeat(64);
const otherHash = "b".repeat(64);
const crossHash = "c".repeat(64);

let db: PGlite;
let brandId = "";
let otherBrandId = "";

async function asUser<T>(userId: string, sql: string, params: unknown[] = []) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [userId]);
  await db.query(`select set_config('request.jwt.claim.role', 'authenticated', false)`);
  await db.exec("set role authenticated");
  try {
    return await db.query<T>(sql, params);
  } finally {
    await db.exec("reset role");
  }
}

async function fails(userId: string, sql: string, params: unknown[] = []) {
  try {
    await asUser(userId, sql, params);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error("expected the database call to fail");
}

function future() {
  return new Date(Date.now() + 10 * 60 * 1000).toISOString();
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create schema if not exists auth;
    create table auth.users (id uuid primary key);
    create or replace function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
    $$;
    do $$ begin create role anon; exception when duplicate_object then null; end $$;
    do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
    do $$ begin create role service_role; exception when duplicate_object then null; end $$;
  `);
  const foundation = readFileSync("supabase/migrations/20261207120000_tenant_foundation.sql", "utf8").replace(
    "create extension if not exists pgcrypto;",
    "select 1;",
  );
  await db.exec(foundation);
  await db.exec(readFileSync("supabase/migrations/20261207140000_content_approval.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/20261207200000_meta_connection.sql", "utf8"));
  await db.exec(`insert into auth.users (id) values ('${owner}'), ('${viewer}'), ('${other}');`);
  const created = await asUser<{ create_organization: string }>(
    owner,
    "select public.create_organization($1, 'UTC') as create_organization",
    ["Northwind Meta"],
  );
  const orgId = created.rows[0]?.create_organization ?? "";
  const brand = await asUser<{ create_brand: string }>(
    owner,
    "select public.create_brand($1, 'PULSE', '', '', '', 'UTC', '{}'::jsonb, '{}') as create_brand",
    [orgId],
  );
  brandId = brand.rows[0]?.create_brand ?? "";
  await db.query(
    "insert into public.organization_members (organization_id, user_id, role) values ($1, $2, 'viewer')",
    [orgId, viewer],
  );
  const otherOrg = await asUser<{ create_organization: string }>(
    other,
    "select public.create_organization($1, 'UTC') as create_organization",
    ["Other Meta"],
  );
  const otherBrand = await asUser<{ create_brand: string }>(
    other,
    "select public.create_brand($1, 'Other', '', '', '', 'UTC', '{}'::jsonb, '{}') as create_brand",
    [otherOrg.rows[0]?.create_organization],
  );
  otherBrandId = otherBrand.rows[0]?.create_brand ?? "";
}, 30000);

describe("meta connection", () => {
  it("rejects a viewer, a tampered state, a replay, and an expired state", async () => {
    expect(await fails(viewer, "select public.begin_meta_oauth($1, $2, $3)", [brandId, hash, future()])).toContain(
      "forbidden",
    );
    const started = await asUser(owner, "select public.begin_meta_oauth($1, $2, $3)", [brandId, hash, future()]);
    expect(started.rows).toHaveLength(1);
    expect(await fails(other, "select public.open_meta_oauth($1)", [hash])).toContain("state_mismatch");
    const opened = await asUser<{ open_meta_oauth: { brandId: string } }>(
      owner,
      "select public.open_meta_oauth($1) as open_meta_oauth",
      [hash],
    );
    expect(opened.rows[0]?.open_meta_oauth.brandId).toBe(brandId);
    expect(await fails(owner, "select public.open_meta_oauth($1)", [hash])).toContain("state_replayed");
    expect(await fails(owner, "select public.open_meta_oauth($1)", ["d".repeat(64)])).toContain("state_not_found");

    await asUser(owner, "select public.begin_meta_oauth($1, $2, $3)", [brandId, otherHash, future()]);
    await db.query("update public.meta_oauth_states set expires_at = now() - interval '1 minute' where state_hash = $1", [
      otherHash,
    ]);
    expect(await fails(owner, "select public.open_meta_oauth($1)", [otherHash])).toContain("state_expired");
  });

  it("refuses a raw token, a page without create content, and a page another organization already holds", async () => {
    expect(
      await fails(owner, "select public.save_meta_candidates($1, $2)", [hash, "EAA-raw-token"]),
    ).toContain("token_refused");
    await asUser(owner, "select public.save_meta_candidates($1, $2)", [hash, envelope]);
    const stored = await asUser<{ read_meta_candidates: string }>(
      owner,
      "select public.read_meta_candidates($1) as read_meta_candidates",
      [hash],
    );
    expect(stored.rows[0]?.read_meta_candidates).toBe(envelope);
    expect(await fails(other, "select public.read_meta_candidates($1)", [hash])).toContain("state_not_found");

    expect(
      await fails(
        owner,
        "select public.select_meta_page($1, $3, '12345', 'PULSE', '[\"ANALYZE\"]'::jsonb, '[]'::jsonb, $2, null)",
        [hash, envelope, brandId],
      ),
    ).toContain("insufficient_page_task");

    const page = await asUser<{ select_meta_page: string }>(
      owner,
      "select public.select_meta_page($1, $3, '12345', 'PULSE', '[\"CREATE_CONTENT\"]'::jsonb, '[\"pages_show_list\"]'::jsonb, $2, null) as select_meta_page",
      [hash, envelope, brandId],
    );
    expect(page.rows[0]?.select_meta_page).toBeTruthy();
    expect(
      await fails(
        owner,
        "select public.select_meta_page($1, $3, '12345', 'PULSE', '[\"CREATE_CONTENT\"]'::jsonb, '[]'::jsonb, $2, null)",
        [hash, envelope, brandId],
      ),
    ).toContain("state_replayed");

    await asUser(other, "select public.begin_meta_oauth($1, $2, $3)", [otherBrandId, crossHash, future()]);
    await asUser(other, "select public.open_meta_oauth($1)", [crossHash]);
    expect(
      await fails(
        other,
        "select public.select_meta_page($1, $3, '12345', 'Taken', '[\"CREATE_CONTENT\"]'::jsonb, '[]'::jsonb, $2, null)",
        [crossHash, envelope, otherBrandId],
      ),
    ).toContain("page_unavailable");

    const org = await asUser<{ organization_id: string }>(
      owner,
      "select organization_id from public.brands where id = $1",
      [brandId],
    );
    const second = await asUser<{ create_brand: string }>(
      owner,
      "select public.create_brand($1, 'Second', '', '', '', 'UTC', '{}'::jsonb, '{}') as create_brand",
      [org.rows[0]?.organization_id],
    );
    const secondId = second.rows[0]?.create_brand ?? "";
    const secondHash = "e".repeat(64);
    await asUser(owner, "select public.begin_meta_oauth($1, $2, $3)", [secondId, secondHash, future()]);
    await asUser(owner, "select public.open_meta_oauth($1)", [secondHash]);
    expect(
      await fails(
        owner,
        "select public.select_meta_page($1, $3, '67890', 'Second', '[\"CREATE_CONTENT\"]'::jsonb, '[]'::jsonb, $2, null)",
        [secondHash, envelope, secondId],
      ),
    ).toContain("one_page_only");

    await db.exec("set role authenticated");
    const hidden = await db.query("select has_table_privilege('authenticated', 'public.meta_page_secrets', 'select') as allowed");
    await db.exec("reset role");
    expect(hidden.rows[0]?.allowed).toBe(false);

    const visible = await asUser<{ token_secret_ref?: string; name: string }>(
      owner,
      "select name from public.facebook_pages where brand_id = $1",
      [brandId],
    );
    expect(visible.rows[0]?.name).toBe("PULSE");
    expect(visible.rows[0]?.token_secret_ref).toBeUndefined();

    await asUser(owner, "select public.disconnect_meta_page($1)", [brandId]);
    const after = await asUser<{ connection_state: string; token_secret_ref: string | null }>(
      owner,
      "select connection_state from public.facebook_pages where brand_id = $1",
      [brandId],
    );
    expect(after.rows[0]?.connection_state).toBe("revoked");
  });
});
