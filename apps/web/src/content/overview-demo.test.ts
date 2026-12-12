import { describe, expect, it } from "vitest";

import { overviewDemo } from "./overview-demo";

describe("overview demo", () => {
  it("keeps the sample limited to post counts", () => {
    const blob = JSON.stringify(overviewDemo).toLowerCase();
    expect(blob).not.toContain("reach");
    expect(blob).not.toContain("views");
    expect(blob).not.toContain("revenue");
    expect(overviewDemo.pageConnected).toBe(false);
    expect(overviewDemo.creditsIssued).toBe(false);
    expect(overviewDemo.counts.map((count) => count.value)).toEqual([2, 1, 1, 1]);
  });
});
