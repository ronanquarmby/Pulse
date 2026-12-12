import { describe, expect, it } from "vitest";

import { runMockPublish } from "./publish";

describe("mock publish worker", () => {
  it("marks one claimed job published and does not call Facebook", async () => {
    const settled: string[] = [];
    const outcome = await runMockPublish({
      realPublish: false,
      async claim() {
        return { id: "job-1", postId: "post-1", attempts: 1 };
      },
      async settle(jobId) {
        settled.push(jobId);
      },
    });
    expect(outcome).toEqual({ claimed: true, skipped: false, jobId: "job-1" });
    expect(settled).toEqual(["job-1"]);
  });

  it("does not claim a job when real Facebook publishing is enabled", async () => {
    let claimed = false;
    const outcome = await runMockPublish({
      realPublish: true,
      async claim() {
        claimed = true;
        return { id: "job-1", postId: "post-1", attempts: 1 };
      },
      async settle() {
        throw new Error("should not settle");
      },
    });
    expect(outcome).toEqual({ claimed: false, skipped: true });
    expect(claimed).toBe(false);
  });
});
