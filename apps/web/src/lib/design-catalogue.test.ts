import { describe, expect, it } from "vitest";

import { isDesignCatalogueEnabled } from "./design-catalogue";

describe("isDesignCatalogueEnabled", () => {
  it("stays available outside production", () => {
    expect(isDesignCatalogueEnabled({ NODE_ENV: "development" })).toBe(true);
    expect(isDesignCatalogueEnabled({ NODE_ENV: "test" })).toBe(true);
  });

  it("stays closed in production unless the server flag is exactly 1", () => {
    expect(isDesignCatalogueEnabled({ NODE_ENV: "production" })).toBe(false);
    expect(isDesignCatalogueEnabled({ NODE_ENV: "production", PULSE_DESIGN_CATALOGUE: "true" })).toBe(
      false,
    );
    expect(isDesignCatalogueEnabled({ NODE_ENV: "production", PULSE_DESIGN_CATALOGUE: "1" })).toBe(true);
  });
});
