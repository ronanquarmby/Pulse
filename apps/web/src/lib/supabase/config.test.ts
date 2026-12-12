import { describe, expect, it } from "vitest";

import { isAuthConfigured, supabaseProjectRef } from "./config";

describe("supabase project config", () => {
  it("accepts only the chosen project or a local host", () => {
    expect(supabaseProjectRef).toBe("gekfkcocszqqnckyrzsf");
    expect(
      isAuthConfigured({
        NEXT_PUBLIC_SUPABASE_URL: "https://gekfkcocszqqnckyrzsf.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "public-anon",
      }),
    ).toBe(true);
    expect(
      isAuthConfigured({
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "local-anon",
      }),
    ).toBe(true);
    expect(
      isAuthConfigured({
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "other",
      }),
    ).toBe(false);
    expect(isAuthConfigured({})).toBe(false);
  });
});
