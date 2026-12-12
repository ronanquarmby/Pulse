import { readFileSync } from "node:fs";

import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

const owner = "00000000-0000-4000-8000-0000000000c1";

let db: PGlite;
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
  await db.exec(readFileSync("supabase/migrations/20261208140000_generation_quote.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/20261211180000_generation_draft.sql", "utf8"));
  await db.query("insert into auth.users (id) values ($1)", [owner]);
  const created = await asUser<{ create_organization: string }>(
    owner,
    "select public.create_organization($1, $2) as create_organization",
    ["Northwind AI", "UTC"],
  );
  const orgId = created.rows[0]?.create_organization ?? "";
  const brand = await asUser<{ create_brand: string }>(
    owner,
    "select public.create_brand($1, 'PULSE', '', '', '', 'UTC', '{}'::jsonb, '{}') as create_brand",
    [orgId],
  );
  brandId = brand.rows[0]?.create_brand ?? "";
}, 30000);

describe("draft_from_generation", () => {
  it("saves one draft for a succeeded image and returns the same draft again", async () => {
    const asset = await db.query<{ id: string }>(
      "insert into public.assets (brand_id, state, mime_type, origin) values ($1, 'ready', 'image/svg+xml', 'generated') returning id",
      [brandId],
    );
    const job = await db.query<{ id: string }>(
      `insert into public.generation_jobs
        (brand_id, asset_id, status, request_key, provider, model, kind, prompt, result_text, estimated_cost_usd)
       values ($1, $2, 'succeeded', 'draft-job-1', 'mock', 'mock', 'image', 'a storefront', 'Mock image. No model was called.', 0)
       returning id`,
      [brandId, asset.rows[0]?.id],
    );
    const jobId = job.rows[0]?.id;
    const first = await asService<{ draft_from_generation: { id: string; state: string; reused: boolean } }>(
      "select public.draft_from_generation($1) as draft_from_generation",
      [jobId],
    );
    const second = await asService<{ draft_from_generation: { id: string; revision: number; state: string; reused: boolean } }>(
      "select public.draft_from_generation($1) as draft_from_generation",
      [jobId],
    );
    expect(first.rows[0]?.draft_from_generation.state).toBe("draft");
    expect(first.rows[0]?.draft_from_generation.reused).toBe(false);
    expect(second.rows[0]?.draft_from_generation).toEqual({
      id: first.rows[0]?.draft_from_generation.id,
      revision: 1,
      state: "draft",
      reused: true,
    });
    await expect(asUser(owner, "select public.draft_from_generation($1)", [jobId])).rejects.toThrow(/permission denied/);
  });
});
