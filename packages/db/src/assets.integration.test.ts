import { readFileSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const owner = "00000000-0000-4000-8000-0000000000c1";
const viewer = "00000000-0000-4000-8000-0000000000c2";
const other = "00000000-0000-4000-8000-0000000000c3";

let db: PGlite;
let orgId = "";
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

function key(brand: string, sha: string) {
  return `org/${orgId}/brand/${brand}/${sha}.png`;
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create schema if not exists auth;
    create table auth.users (id uuid primary key);
    create or replace function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
    $$;
    create or replace function auth.role() returns text language sql stable as $$
      select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon');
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
  await db.exec(readFileSync("supabase/migrations/20261207160000_generation_credits.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/20261207180000_asset_library.sql", "utf8"));
  await db.exec(`insert into auth.users (id) values ('${owner}'), ('${viewer}'), ('${other}');`);
  const created = await asUser<{ create_organization: string }>(
    owner,
    "select public.create_organization($1, $2) as create_organization",
    ["Northwind Library", "UTC"],
  );
  orgId = created.rows[0]?.create_organization ?? "";
  const brand = await asUser<{ create_brand: string }>(
    owner,
    "select public.create_brand($1, 'PULSE', '', '', '', 'UTC', '{}'::jsonb, '{}') as create_brand",
    [orgId],
  );
  brandId = brand.rows[0]?.create_brand ?? "";
  const second = await asUser<{ create_brand: string }>(
    owner,
    "select public.create_brand($1, 'Other', '', '', '', 'UTC', '{}'::jsonb, '{}') as create_brand",
    [orgId],
  );
  otherBrandId = second.rows[0]?.create_brand ?? "";
  await db.query(
    "insert into public.organization_members (organization_id, user_id, role) values ($1, $2, 'viewer')",
    [orgId, viewer],
  );
}, 30000);

describe("asset library", () => {
  it("stores one upload for a repeated hash and keeps the overlay text exact", async () => {
    const sha = "a".repeat(64);
    const first = await asUser<{ register_asset: { id: string; reused: boolean } }>(
      owner,
      "select public.register_asset($1, $2, 'image/png', 1080, 1350, $3, 120, true) as register_asset",
      [brandId, key(brandId, sha), sha],
    );
    const again = await asUser<{ register_asset: { id: string; reused: boolean } }>(
      owner,
      "select public.register_asset($1, $2, 'image/png', 1080, 1350, $3, 120, true) as register_asset",
      [brandId, key(brandId, sha), sha],
    );
    expect(again.rows[0]?.register_asset).toEqual({ id: first.rows[0]?.register_asset.id, reused: true });
    const assetId = first.rows[0]?.register_asset.id;
    const overlay = { aspect: "4:5", title: "Café ✨", footer: "Open today", margin: 64 };
    const saved = await asUser<{ save_asset_overlay: { title: string; footer: string; overlayRevision: number } }>(
      owner,
      "select public.save_asset_overlay($1, $2::jsonb, $3, 'image/png', $4, true) as save_asset_overlay",
      [assetId, JSON.stringify(overlay), key(brandId, `${sha}-export`), "b".repeat(64)],
    );
    expect(saved.rows[0]?.save_asset_overlay.title).toBe("Café ✨");
    expect(saved.rows[0]?.save_asset_overlay.footer).toBe("Open today");
    expect(saved.rows[0]?.save_asset_overlay.overlayRevision).toBe(1);

    const post = await asUser<{ create_post: { id: string; revision: number } }>(
      owner,
      "select public.create_post($1, null, 'Shop hours', null) as create_post",
      [brandId],
    );
    const linked = await asUser<{ link_post_asset: { revision: number; state: string } }>(
      owner,
      "select public.link_post_asset($1, $2, $3) as link_post_asset",
      [post.rows[0]?.create_post.id, assetId, post.rows[0]?.create_post.revision],
    );
    expect(linked.rows[0]?.link_post_asset.revision).toBe(2);
    const revision = await db.query<{ overlay: { title: string } }>(
      "select overlay from public.post_revisions where post_id = $1 and revision = 2",
      [post.rows[0]?.create_post.id],
    );
    expect(revision.rows[0]?.overlay.title).toBe("Café ✨");
  });

  it("blocks a viewer, a missing rights check, and a cross-brand asset", async () => {
    const sha = "c".repeat(64);
    expect(
      await fails(viewer, "select public.register_asset($1, $2, 'image/png', 100, 100, $3, 10, true)", [
        brandId,
        key(brandId, sha),
        sha,
      ]),
    ).toContain("forbidden");
    expect(
      await fails(other, "select public.register_asset($1, $2, 'image/png', 100, 100, $3, 10, true)", [
        brandId,
        key(brandId, sha),
        sha,
      ]),
    ).toContain("forbidden");
    expect(
      await fails(owner, "select public.register_asset($1, $2, 'image/png', 100, 100, $3, 10, false)", [
        brandId,
        key(brandId, sha),
        sha,
      ]),
    ).toContain("rights_required");
    expect(await fails(owner, "select public.attach_generated_file($1, $2, $3, 'image/png', 10, 10, 10)", [
      "00000000-0000-4000-8000-0000000000d1",
      key(brandId, sha),
      sha,
    ])).toContain("permission denied");

    const otherSha = "d".repeat(64);
    const otherAsset = await asUser<{ register_asset: { id: string } }>(
      owner,
      "select public.register_asset($1, $2, 'image/png', 100, 100, $3, 10, true) as register_asset",
      [otherBrandId, key(otherBrandId, otherSha), otherSha],
    );
    const post = await asUser<{ create_post: { id: string; revision: number } }>(
      owner,
      "select public.create_post($1, null, 'Draft', null) as create_post",
      [brandId],
    );
    expect(
      await fails(owner, "select public.link_post_asset($1, $2, $3)", [
        post.rows[0]?.create_post.id,
        otherAsset.rows[0]?.register_asset.id,
        post.rows[0]?.create_post.revision,
      ]),
    ).toContain("cross_brand_asset");
  });
});
