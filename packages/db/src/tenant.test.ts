import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { assertMemberRole, redactSecrets, roleAllows, supabaseProjectRef } from "./index";

const migration = readFileSync("supabase/migrations/20261207120000_tenant_foundation.sql", "utf8").toLowerCase();

describe("tenant foundation migration", () => {
  it("pins the chosen project and keeps the starter file unused", () => {
    const config = readFileSync("supabase/config.toml", "utf8");
    expect(config).toContain(supabaseProjectRef);
    expect(supabaseProjectRef).toBe("gekfkcocszqqnckyrzsf");
    const starter = readFileSync("reference/PULSE_schema.sql", "utf8");
    expect(starter).toContain("Deliberately no browser-client INSERT/UPDATE/DELETE policies.");
  });

  it("denies browser writes and hides the page token", () => {
    expect(migration).toContain("force row level security");
    expect(migration).not.toContain("for insert to authenticated");
    expect(migration).not.toContain("for update to authenticated");
    expect(migration).not.toContain("for delete to authenticated");
    expect(migration).toContain("revoke select (token_secret_ref)");
    expect(migration).toContain("foreign key (asset_id, brand_id)");
    expect(migration).toContain("create_organization");
    expect(migration).toContain("credit changes are server-only");
  });
});

describe("membership checks", () => {
  it("lets an owner do editor work and blocks a viewer", () => {
    expect(roleAllows("owner", "editor")).toBe(true);
    expect(roleAllows("editor", "editor")).toBe(true);
    expect(roleAllows("viewer", "editor")).toBe(false);
    expect(assertMemberRole("viewer", "owner").ok).toBe(false);
    expect(assertMemberRole(null, "viewer").ok).toBe(false);
    expect(assertMemberRole("editor", "viewer").ok).toBe(true);
  });

  it("removes secret fields from a client row", () => {
    const row = redactSecrets({
      id: "page-1",
      name: "Sample",
      token_secret_ref: "vault://page",
      access_token: "should-not-pass",
    });
    expect(row).toEqual({ id: "page-1", name: "Sample" });
  });
});
