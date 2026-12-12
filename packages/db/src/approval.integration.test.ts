import { readFileSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const owner = "00000000-0000-4000-8000-0000000000a1";
const viewer = "00000000-0000-4000-8000-0000000000a2";
const outsider = "00000000-0000-4000-8000-0000000000a3";

const rules = {
  captionLimit: 80,
  forbiddenWords: ["guaranteed"],
  aspectRatio: "4:5",
  overlayTemplate: "clean",
  overlayMargins: { top: 48, right: 48, bottom: 64, left: 48 },
  audienceRegion: "US",
};

let db: PGlite;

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
    do $$ begin
      create role anon;
    exception when duplicate_object then null;
    end $$;
    do $$ begin
      create role authenticated;
    exception when duplicate_object then null;
    end $$;
    do $$ begin
      create role service_role;
    exception when duplicate_object then null;
    end $$;
  `);
  const foundation = readFileSync("supabase/migrations/20261207120000_tenant_foundation.sql", "utf8").replace(
    "create extension if not exists pgcrypto;",
    "select 1;",
  );
  await db.exec(foundation);
  await db.exec(readFileSync("supabase/migrations/20261207140000_content_approval.sql", "utf8"));
  await db.exec(`
    insert into auth.users (id) values ('${owner}'), ('${viewer}'), ('${outsider}');
  `);
}, 30000);

describe("database-backed brand, ideas, and approval", () => {
  it("stores a brand, blocks a viewer and a forged organization, and writes an audit row", async () => {
    const created = await asUser<{ create_organization: string }>(
      owner,
      "select public.create_organization($1, $2) as create_organization",
      ["Northwind", "Africa/Johannesburg"],
    );
    const orgId = created.rows[0]?.create_organization;
    expect(orgId).toBeTruthy();

    const brand = await asUser<{ create_brand: string }>(
      owner,
      "select public.create_brand($1, $2, $3, $4, $5, $6, $7::jsonb, $8::text[]) as create_brand",
      [orgId, "PULSE", "candles", "new buyers", "warm", "Africa/Johannesburg", JSON.stringify(rules), ["#pulse"]],
    );
    const brandId = brand.rows[0]?.create_brand;
    expect(brandId).toBeTruthy();

    await db.exec(`
      insert into public.organization_members (organization_id, user_id, role)
      values ('${orgId}', '${viewer}', 'viewer');
    `);
    const other = await db.query<{ id: string }>(
      `with org as (
         insert into public.organizations (name, owner_user_id) values ('Other', $1) returning id
       ), member as (
         insert into public.organization_members (organization_id, user_id, role)
         select id, $1, 'owner' from org
         returning organization_id
       )
       select organization_id as id from member`,
      [outsider],
    );

    expect(await fails(viewer, "select public.create_brand($1, 'Nope', '', '', '', 'UTC', '{}'::jsonb, '{}')", [orgId])).toContain("forbidden");
    expect(await fails(owner, "select public.create_brand($1, 'Forged', '', '', '', 'UTC', '{}'::jsonb, '{}')", [other.rows[0]?.id])).toContain("forbidden");

    const audit = await db.query<{ action: string }>(
      "select action from public.audit_events where target_id = $1",
      [brandId],
    );
    expect(audit.rows.map((row) => row.action)).toContain("brand.created");

    const idea = await asUser<{ create_idea: string }>(
      owner,
      "select public.create_idea($1, $2, $3, $4) as create_idea",
      [brandId, "Pouring light", "Show the pour", "new buyers"],
    );
    expect(idea.rows[0]?.create_idea).toBeTruthy();
  });

  it("rejects forbidden words, a missing image, a cross-brand asset, and a stale revision", async () => {
    const org = await db.query<{ id: string }>("select id from public.organizations where name = 'Northwind'");
    const brand = await db.query<{ id: string }>("select id from public.brands where name = 'PULSE'");
    const orgId = org.rows[0]?.id;
    const brandId = brand.rows[0]?.id;
    const second = await asUser<{ create_brand: string }>(
      owner,
      "select public.create_brand($1, 'Second', 'tea', 'buyers', 'calm', 'UTC', $2::jsonb, '{}') as create_brand",
      [orgId, JSON.stringify(rules)],
    );
    const otherBrand = second.rows[0]?.create_brand;
    const asset = await db.query<{ id: string }>(
      `insert into public.assets (brand_id, mime_type, width, height, state)
       values ($1, 'image/jpeg', 1080, 1350, 'ready') returning id`,
      [otherBrand],
    );
    const foreignAsset = asset.rows[0]?.id;

    expect(
      await fails(owner, "select public.create_post($1, null, 'This result is guaranteed', null)", [brandId]),
    ).toContain("forbidden_words");

    const draft = await asUser<{ create_post: { id: string; revision: number } }>(
      owner,
      "select public.create_post($1, null, 'A calm candle caption', null) as create_post",
      [brandId],
    );
    const post = draft.rows[0]?.create_post;
    expect(post?.revision).toBe(1);
    expect(await fails(owner, "select public.approve_post($1, 1)", [post?.id])).toContain("asset_required");
    expect(await fails(owner, "select public.create_post($1, $2, 'Borrowed image', null)", [brandId, foreignAsset])).toContain(
      "cross_brand_asset",
    );

    const ready = await db.query<{ id: string }>(
      `insert into public.assets (brand_id, mime_type, width, height, state)
       values ($1, 'image/jpeg', 1080, 1350, 'ready') returning id`,
      [brandId],
    );
    const updated = await asUser<{ update_post: { revision: number; state: string } }>(
      owner,
      "select public.update_post($1, 'A calm candle caption, revised', $2, 1) as update_post",
      [post?.id, ready.rows[0]?.id],
    );
    expect(updated.rows[0]?.update_post.revision).toBe(2);
    expect(await fails(owner, "select public.update_post($1, 'Another edit', $2, 1)", [post?.id, ready.rows[0]?.id])).toContain(
      "revision_conflict",
    );

    const approved = await asUser<{ approve_post: { state: string; revision: number } }>(
      owner,
      "select public.approve_post($1, 2) as approve_post",
      [post?.id],
    );
    expect(approved.rows[0]?.approve_post.state).toBe("approved");
    expect(approved.rows[0]?.approve_post.revision).toBe(2);

    const revisions = await db.query<{ revision: number }>(
      "select revision from public.post_revisions where post_id = $1 order by revision",
      [post?.id],
    );
    expect(revisions.rows.map((row) => row.revision)).toEqual([1, 2]);
    const approvalAudit = await db.query(
      "select 1 from public.audit_events where action = 'post.approved' and target_id = $1",
      [post?.id],
    );
    expect(approvalAudit.rows.length).toBe(1);
  });

  it("turns an approved edit back into a draft, cancels queued work, and rejects the stale revision", async () => {
    const brand = await db.query<{ id: string }>("select id from public.brands where name = 'PULSE'");
    const brandId = brand.rows[0]?.id;
    const asset = await db.query<{ id: string }>(
      `insert into public.assets (brand_id, mime_type, width, height, state)
       values ($1, 'image/jpeg', 1080, 1350, 'ready') returning id`,
      [brandId],
    );
    const created = await asUser<{ create_post: { id: string } }>(
      owner,
      "select public.create_post($1, $2, 'Ready to queue', null) as create_post",
      [brandId, asset.rows[0]?.id],
    );
    const postId = created.rows[0]?.create_post.id;
    await asUser(owner, "select public.approve_post($1, 1)", [postId]);
    await db.query(
      `update public.posts set state = 'scheduled', scheduled_for = now() + interval '1 day' where id = $1`,
      [postId],
    );
    await db.query(
      `insert into public.publish_jobs (post_id, idempotency_key, status, due_at)
       values ($1, $2, 'queued', now() + interval '1 day')`,
      [postId, `job-${postId}`],
    );

    const edited = await asUser<{ update_post: { state: string; revision: number } }>(
      owner,
      "select public.update_post($1, 'Changed after approval', $2, 1) as update_post",
      [postId, asset.rows[0]?.id],
    );
    expect(edited.rows[0]?.update_post.state).toBe("draft");
    expect(edited.rows[0]?.update_post.revision).toBe(2);
    expect(
      await fails(owner, "select public.update_post($1, 'Also changed after approval', $2, 1)", [postId, asset.rows[0]?.id]),
    ).toContain("revision_conflict");

    const post = await db.query<{ state: string; approved_at: string | null }>("select state, approved_at from public.posts where id = $1", [
      postId,
    ]);
    expect(post.rows[0]?.state).toBe("draft");
    expect(post.rows[0]?.approved_at).toBeNull();
    const job = await db.query<{ status: string }>("select status from public.publish_jobs where post_id = $1", [postId]);
    expect(job.rows[0]?.status).toBe("cancelled");
  });
});
