import { describe, expect, it } from "vitest";

import { shortAccountLabel } from "./account-label";

describe("shortAccountLabel", () => {
  it("keeps a short first word and abbreviates a long multi-word name", () => {
    expect(shortAccountLabel("Calls Network")).toBe("Calls");
    expect(shortAccountLabel("International Development Bureau")).toBe("IDB");
    expect(shortAccountLabel("Mirevana")).toBe("Mirevana");
    expect(shortAccountLabel("  ")).toBe("Page");
  });
});