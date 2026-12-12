import { describe, expect, it } from "vitest";

import { appNav } from "./app-nav";
import {
  analyticsPosts,
  canSaveSampleTime,
  demoPosts,
  findBanned,
  queueStatuses,
  statusAfterCaptionChange,
  unavailableMetrics,
} from "./workspace-demo";

describe("workspace demo", () => {
  it("keeps analytics labeled and leaves reach, views, and monetization unavailable", () => {
    const blob = JSON.stringify({ analyticsPosts, unavailableMetrics }).toLowerCase();
    expect(blob).not.toContain("revenue");
    expect(unavailableMetrics).toEqual(["Reach", "Views", "Monetization"]);
    expect(analyticsPosts.every((post) => typeof post.reactions === "number")).toBe(true);
  });

  it("covers the queue states and keeps operations out of the main nav", () => {
    const statuses = new Set(demoPosts.map((post) => post.status));
    for (const status of queueStatuses) expect(statuses.has(status)).toBe(true);
    const hrefs: string[] = appNav.map((item) => item.href);
    expect(hrefs).not.toContain("/app/operations");
  });

  it("clears approval when an approved caption changes", () => {
    expect(statusAfterCaptionChange("scheduled", "Changed", "Original")).toBe("review");
    expect(statusAfterCaptionChange("approved", "Same", "Same")).toBe("approved");
    expect(statusAfterCaptionChange("failed", "Changed", "Original")).toBe("failed");
    expect(findBanned("This is guaranteed", "guaranteed, free money")).toBe("guaranteed");
    expect(canSaveSampleTime("review")).toBe(false);
    expect(canSaveSampleTime("approved")).toBe(true);
  });
});
