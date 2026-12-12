import { readFileSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const owner = "00000000-0000-4000-8000-0000000000c2";

let db: PGlite;
let brandId = "";

async function asUser<T>(sql: string, params: unknown[] = []) {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [owner]);
  await db.query(`select set_config('request.jwt.claim.role', 'authenticated', false)`);
  await db.exec("set role authenticated");
  try {
    return await db.query<T>(sql, params);
  } finally {
    await db.exec("reset role");
  }
}

async function asService<T>(sql: string, params: unknown[] = []) {
  await db.query(`select set_config('request.jwt.claim.role', 'service_role', false)`);
  await db.exec("set role service_role");
  try {
    return await db.query<T>(sql, params);
  } finally {
    await db.exec("reset role");
  }
}

async function approvedPost(caption: string) {
  const asset = await db.query<{ id: string }>(
    "insert into public.assets (brand_id, state, mime_type) values ($1, 'ready', 'image/png') returning id",
    [brandId],
  );
  const post = await db.query<{ id: string; revision: number }>(
    `insert into public.posts (brand_id, asset_id, caption, state, approved_at, approved_by)
     values ($1, $2, $3, 'approved', now(), $4) returning id, revision`,
    [brandId, asset.rows[0]?.id, caption, owner],
  );
  return { id: post.rows[0]?.id ?? "", revision: post.rows[0]?.revision ?? 0, assetId: asset.rows[0]?.id ?? "" };
}

async function schedule(postId: string, revision: number) {
  return asUser<{ schedule_post: { jobId: string; state: string } }>(
    "select public.schedule_post($1, $2, now() + interval '2 hours', 'Africa/Johannesburg') as schedule_post",
    [postId, revision],
  );
}

async function makeDue(postId: string) {
  await db.query("update public.publish_jobs set due_at = now() - interval '1 minute' where post_id = $1", [postId]);
  await db.query("update public.posts set scheduled_for = now() - interval '1 minute' where id = $1", [postId]);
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
  await db.exec(readFileSync("supabase/migrations/20261211200000_schedule_queue.sql", "utf8"));
  await db.query("insert into auth.users (id) values ($1)", [owner]);
  const created = await asUser<{ create_organization: string }>(
    "select public.create_organization($1, $2) as create_organization",
    ["Northwind AI", "Africa/Johannesburg"],
  );
  const orgId = created.rows[0]?.create_organization ?? "";
  const brand = await asUser<{ create_brand: string }>(
    "select public.create_brand($1, 'PULSE', '', '', '', 'Africa/Johannesburg', '{}'::jsonb, '{}') as create_brand",
    [orgId],
  );
  brandId = brand.rows[0]?.create_brand ?? "";
}, 30000);

describe("schedule queue", () => {
  it("schedules once, rejects a duplicate, and lets a cancel schedule again", async () => {
    const post = await approvedPost("Once");
    const first = await schedule(post.id, post.revision);
    expect(first.rows[0]?.schedule_post.state).toBe("scheduled");
    await expect(schedule(post.id, post.revision)).rejects.toThrow(/already_scheduled/);
    const cancelled = await asUser<{ cancel_schedule: { state: string } }>(
      "select public.cancel_schedule($1, $2) as cancel_schedule",
      [post.id, post.revision],
    );
    expect(cancelled.rows[0]?.cancel_schedule.state).toBe("approved");
    const again = await schedule(post.id, post.revision);
    expect(again.rows[0]?.schedule_post.state).toBe("scheduled");
  });

  it("drops approval when the caption changes, so the old time cannot stay scheduled", async () => {
    const post = await approvedPost("Before edit");
    await schedule(post.id, post.revision);
    const edited = await asUser<{ update_post: { state: string } }>(
      "select public.update_post($1, 'After edit', $2, $3) as update_post",
      [post.id, post.assetId, post.revision],
    );
    expect(edited.rows[0]?.update_post.state).toBe("draft");
    await expect(schedule(post.id, post.revision)).rejects.toThrow(/revision_conflict|not_approved/);
  });

  it("claims a due job once and refuses a second settle", async () => {
    const post = await approvedPost("Due once");
    const scheduled = await schedule(post.id, post.revision);
    const jobId = scheduled.rows[0]?.schedule_post.jobId ?? "";
    await makeDue(post.id);
    const first = await asService<{ claim_publish_service: { id: string } | null }>("select public.claim_publish_service() as claim_publish_service");
    const second = await asService<{ claim_publish_service: { id: string } | null }>("select public.claim_publish_service() as claim_publish_service");
    expect(first.rows[0]?.claim_publish_service?.id).toBe(jobId);
    expect(second.rows[0]?.claim_publish_service).toBeNull();
    await asService("select public.settle_publish_mock($1, 'published')", [jobId]);
    await expect(asService("select public.settle_publish_mock($1, 'published')", [jobId])).rejects.toThrow(/not_running/);
    const published = await db.query<{ state: string; meta_post_id: string | null }>("select state, meta_post_id from public.posts where id = $1", [post.id]);
    expect(published.rows[0]).toMatchObject({ state: "published", meta_post_id: null });
  });

  it("keeps an ambiguous result for review and does not claim it again", async () => {
    const post = await approvedPost("Unclear");
    const scheduled = await schedule(post.id, post.revision);
    const jobId = scheduled.rows[0]?.schedule_post.jobId ?? "";
    await makeDue(post.id);
    await asService("select public.claim_publish_service()");
    await asService("select public.settle_publish_mock($1, 'ambiguous')", [jobId]);
    const again = await asService<{ claim_publish_service: unknown }>("select public.claim_publish_service() as claim_publish_service");
    expect(again.rows[0]?.claim_publish_service).toBeNull();
    const row = await db.query<{ state: string }>("select state from public.posts where id = $1", [post.id]);
    expect(row.rows[0]?.state).toBe("needs_review");
  });

  it("recovers an expired lease without sending the post again after three attempts", async () => {
    const post = await approvedPost("Expired lease");
    const scheduled = await schedule(post.id, post.revision);
    const jobId = scheduled.rows[0]?.schedule_post.jobId ?? "";
    await makeDue(post.id);
    await asService("select public.claim_publish_service()");
    await db.query("update public.publish_jobs set lease_until = now() - interval '1 minute', attempts = 3 where id = $1", [jobId]);
    const again = await asService<{ claim_publish_service: unknown }>("select public.claim_publish_service() as claim_publish_service");
    expect(again.rows[0]?.claim_publish_service).toBeNull();
    const job = await db.query<{ status: string }>("select status from public.publish_jobs where id = $1", [jobId]);
    expect(job.rows[0]?.status).toBe("needs_review");
  });

  it("reclaims a job after the worker stops inside the lease", async () => {
    const post = await approvedPost("Restart");
    await schedule(post.id, post.revision);
    await makeDue(post.id);
    const first = await asService<{ claim_publish_service: { attempts: number } }>("select public.claim_publish_service() as claim_publish_service");
    expect(first.rows[0]?.claim_publish_service.attempts).toBe(1);
    await db.query(
      "update public.publish_jobs set lease_until = now() - interval '1 minute' where post_id = $1",
      [post.id],
    );
    const second = await asService<{ claim_publish_service: { attempts: number } }>("select public.claim_publish_service() as claim_publish_service");
    expect(second.rows[0]?.claim_publish_service.attempts).toBe(2);
  });

  it("waits before a retry-safe failure can be claimed again", async () => {
    const post = await approvedPost("Retry later");
    const scheduled = await schedule(post.id, post.revision);
    const jobId = scheduled.rows[0]?.schedule_post.jobId ?? "";
    await makeDue(post.id);
    await asService("select public.claim_publish_service()");
    await asService("select public.settle_publish_mock($1, 'retryable')", [jobId]);
    const waiting = await asService<{ claim_publish_service: unknown }>("select public.claim_publish_service() as claim_publish_service");
    expect(waiting.rows[0]?.claim_publish_service).toBeNull();
  });

  it("refuses a signed-in user from claiming the worker queue", async () => {
    await expect(asUser("select public.claim_publish_service()")).rejects.toThrow(/permission denied|unauthorized/);
  });
});
