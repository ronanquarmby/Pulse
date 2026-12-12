import { readFileSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const owner = "00000000-0000-4000-8000-0000000000b1";
const viewer = "00000000-0000-4000-8000-0000000000b2";
const outsider = "00000000-0000-4000-8000-0000000000b3";

let db: PGlite;
let orgId = "";
let brandId = "";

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

async function asService<T>(sql: string, params: unknown[] = []) {
  await db.query(`select set_config('request.jwt.claim.role', 'service_role', false)`);
  await db.exec("set role service_role");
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

async function resetWallet(balance: number) {
  await db.query("delete from public.generation_jobs where brand_id = $1", [brandId]);
  await db.query(
    "update public.credit_wallets set credit_balance = $2, credits_reserved = 0 where organization_id = $1",
    [orgId, balance],
  );
  await db.exec(`
    update public.ai_budget
    set killed = false,
        total_cap_usd = 120,
        daily_cap_usd = 4,
        org_daily_cap_usd = 2,
        monthly_cap_usd = 120,
        requests_per_minute = 6
    where id = 1
  `);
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
  await db.exec(`insert into auth.users (id) values ('${owner}'), ('${viewer}'), ('${outsider}');`);
  const created = await asUser<{ create_organization: string }>(
    owner,
    "select public.create_organization($1, $2) as create_organization",
    ["Northwind AI", "UTC"],
  );
  orgId = created.rows[0]?.create_organization ?? "";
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
}, 30000);

describe("generation credits", () => {
  it("refuses the migration text to grant browser writes", () => {
    const sql = readFileSync("supabase/migrations/20261207160000_generation_credits.sql", "utf8");
    expect(sql).toContain("for update of j skip locked");
    expect(sql).toContain("grant execute on function public.claim_generation_service() to service_role");
    expect(sql).toContain("kill_switch");
    expect(sql).toContain("monthly_cap");
    expect(sql).not.toMatch(/grant\s+(insert|update|delete)/i);
  });

  it("reserves once for a duplicate request key and blocks a second spend of the last credits", async () => {
    await resetWallet(20);
    const first = await asUser<{ enqueue_generation: { id: string; reused: boolean } }>(
      owner,
      "select public.enqueue_generation($1, 'image', 'a shop front', 'request-image-1') as enqueue_generation",
      [brandId],
    );
    const again = await asUser<{ enqueue_generation: { id: string; reused: boolean } }>(
      owner,
      "select public.enqueue_generation($1, 'image', 'a shop front', 'request-image-1') as enqueue_generation",
      [brandId],
    );
    expect(again.rows[0]?.enqueue_generation.id).toBe(first.rows[0]?.enqueue_generation.id);
    expect(again.rows[0]?.enqueue_generation.reused).toBe(true);
    const wallet = await db.query<{ credit_balance: number; credits_reserved: number }>(
      "select credit_balance, credits_reserved from public.credit_wallets where organization_id = $1",
      [orgId],
    );
    expect(wallet.rows[0]).toEqual({ credit_balance: 0, credits_reserved: 20 });
    expect(
      await fails(owner, "select public.enqueue_generation($1, 'image', 'another', 'request-image-2')", [brandId]),
    ).toContain("insufficient_credits");
    const reserves = await db.query(
      "select 1 from public.credit_ledger where idempotency_key = 'reserve:request-image-1'",
    );
    expect(reserves.rows).toHaveLength(1);
  });

  it("blocks a viewer, another organization, the kill switch, and the monthly cap", async () => {
    await resetWallet(40);
    expect(
      await fails(viewer, "select public.enqueue_generation($1, 'caption', 'hello there', 'request-view')", [brandId]),
    ).toContain("forbidden");
    expect(
      await fails(outsider, "select public.enqueue_generation($1, 'caption', 'hello there', 'request-out')", [brandId]),
    ).toContain("forbidden");
    expect(await fails(owner, "select public.claim_generation_service()")).toContain("permission denied");

    await db.exec("update public.ai_budget set killed = true where id = 1");
    expect(
      await fails(owner, "select public.enqueue_generation($1, 'caption', 'hello there', 'request-kill')", [brandId]),
    ).toContain("kill_switch");

    await db.exec("update public.ai_budget set killed = false, monthly_cap_usd = 0.01 where id = 1");
    expect(
      await fails(owner, "select public.enqueue_generation($1, 'caption', 'hello there', 'request-month')", [brandId]),
    ).toContain("monthly_cap");
  });

  it("releases a mock success, records a billed failure, and stops after one timeout retry", async () => {
    await resetWallet(40);
    const queued = await asUser<{ enqueue_generation: { id: string } }>(
      owner,
      "select public.enqueue_generation($1, 'caption', 'pouring light', 'request-caption') as enqueue_generation",
      [brandId],
    );
    const jobId = queued.rows[0]?.enqueue_generation.id;
    const claimed = await asUser<{ claim_generation: { id: string; attemptCount: number } | null }>(
      owner,
      "select public.claim_generation() as claim_generation",
    );
    expect(claimed.rows[0]?.claim_generation?.id).toBe(jobId);
    await asService(
      "select public.settle_generation($1, 'succeeded', 0, 'Mock caption. No model was called.', null)",
      [jobId],
    );
    const restored = await db.query<{ credit_balance: number; credits_reserved: number }>(
      "select credit_balance, credits_reserved from public.credit_wallets where organization_id = $1",
      [orgId],
    );
    expect(restored.rows[0]).toEqual({ credit_balance: 40, credits_reserved: 0 });

    const image = await asUser<{ enqueue_generation: { id: string } }>(
      owner,
      "select public.enqueue_generation($1, 'image', 'a labeled candle', 'request-billed') as enqueue_generation",
      [brandId],
    );
    const imageId = image.rows[0]?.enqueue_generation.id;
    await asUser(owner, "select public.claim_generation()");
    await asService("select public.settle_generation($1, 'billed_failure', 0.05, null, null)", [imageId]);
    const afterBill = await db.query<{ credit_balance: number; actual_cost_usd: string; status: string }>(
      `select w.credit_balance, j.actual_cost_usd::text, j.status
       from public.credit_wallets w
       join public.generation_jobs j on j.id = $2
       where w.organization_id = $1`,
      [orgId, imageId],
    );
    expect(afterBill.rows[0]?.credit_balance).toBe(35);
    expect(afterBill.rows[0]?.status).toBe("needs_review");
    expect(Number(afterBill.rows[0]?.actual_cost_usd)).toBeCloseTo(0.05);

    await resetWallet(40);
    const timing = await asUser<{ enqueue_generation: { id: string } }>(
      owner,
      "select public.enqueue_generation($1, 'caption', 'try twice', 'request-timeout') as enqueue_generation",
      [brandId],
    );
    const timeoutId = timing.rows[0]?.enqueue_generation.id;
    await asUser(owner, "select public.claim_generation()");
    const retry = await asService<{ settle_generation: { status: string } }>(
      "select public.settle_generation($1, 'timeout', 0, null, null) as settle_generation",
      [timeoutId],
    );
    expect(retry.rows[0]?.settle_generation.status).toBe("retry");
    await db.query("update public.generation_jobs set next_attempt_at = now() - interval '1 second' where id = $1", [timeoutId]);
    await asUser(owner, "select public.claim_generation()");
    await asService("select public.settle_generation($1, 'timeout', 0, null, null)", [timeoutId]);
    const dead = await db.query<{ status: string }>("select status from public.generation_jobs where id = $1", [timeoutId]);
    expect(dead.rows[0]?.status).toBe("dead");
    const released = await db.query<{ credit_balance: number }>(
      "select credit_balance from public.credit_wallets where organization_id = $1",
      [orgId],
    );
    expect(released.rows[0]?.credit_balance).toBe(40);
  });

  it("stops when the provider is unavailable and when the org is over its request rate", async () => {
    await resetWallet(40);
    const queued = await asUser<{ enqueue_generation: { id: string } }>(
      owner,
      "select public.enqueue_generation($1, 'caption', 'shop hours', 'request-down') as enqueue_generation",
      [brandId],
    );
    await asUser(owner, "select public.claim_generation()");
    await asService("select public.settle_generation($1, 'unavailable', 0, null, null)", [queued.rows[0]?.enqueue_generation.id]);
    const job = await db.query<{ status: string; error: string }>(
      "select status, error from public.generation_jobs where id = $1",
      [queued.rows[0]?.enqueue_generation.id],
    );
    expect(job.rows[0]).toEqual({ status: "dead", error: "unavailable" });

    await db.exec("update public.ai_budget set requests_per_minute = 1 where id = 1");
    expect(
      await fails(owner, "select public.enqueue_generation($1, 'caption', 'too soon', 'request-rate')", [brandId]),
    ).toContain("rate_limited");
  });
});
