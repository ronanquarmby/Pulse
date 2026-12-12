import { describe, expect, it } from "vitest";

import { parseEnv } from "@pulse/core";

import { buildWorkerStatus } from "./index";

describe("buildWorkerStatus", () => {
  it("stays idle with external writes disabled", () => {
    expect(buildWorkerStatus(parseEnv({}))).toEqual({
      service: "pulse-worker",
      state: "idle",
      publishMode: "mock",
      externalWrites: {
        metaPublish: false,
        billableAi: false,
        stripeLive: false,
      },
    });
  });
});
