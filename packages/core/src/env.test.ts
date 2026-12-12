import { describe, expect, it } from "vitest";

import { buildHealthReport } from "./health";
import { parseEnv, type ServerEnv } from "./env";

describe("parseEnv", () => {
  it("defaults external writes to off and keeps the cash ceilings", () => {
    const env = parseEnv({});

    expect(env.enableMetaPublish).toBe(false);
    expect(env.enableBillableAi).toBe(false);
    expect(env.enableStripeLive).toBe(false);
    expect(env.publishMode).toBe("mock");
    expect(env.metaGraphVersion).toBe("v27.0");
    expect(env.projectCashCapUsd).toBe(500);
    expect(env.aiTestTotalCapUsd).toBe(120);
    expect(env.aiDailyCapUsd).toBe(4);
    expect(env.perOrgDailyCapUsd).toBe(2);
    expect(env.metaTestPageId).toBeNull();
  });

  it("rejects ambiguous publish flags instead of coercing them", () => {
    expect(() => parseEnv({ ENABLE_META_PUBLISH: "yes" })).toThrow(
      "Environment validation failed for: ENABLE_META_PUBLISH",
    );
    expect(() => parseEnv({ ENABLE_META_PUBLISH: "1" })).toThrow(
      "Environment validation failed for: ENABLE_META_PUBLISH",
    );
  });

  it("rejects publishing while mode is mock", () => {
    expect(() =>
      parseEnv({ ENABLE_META_PUBLISH: "true", PUBLISH_MODE: "mock" }),
    ).toThrow("ENABLE_META_PUBLISH cannot be true while PUBLISH_MODE is mock");
  });

  it("requires an allowlisted page id before test-page publishing", () => {
    expect(() =>
      parseEnv({ ENABLE_META_PUBLISH: "true", PUBLISH_MODE: "test_page" }),
    ).toThrow("ENABLE_META_PUBLISH in test_page mode requires META_TEST_PAGE_ID");

    const env = parseEnv({
      ENABLE_META_PUBLISH: "true",
      PUBLISH_MODE: "test_page",
      META_TEST_PAGE_ID: "1234567890",
    });
    expect(env.enableMetaPublish).toBe(true);
    expect(env.metaTestPageId).toBe("1234567890");
  });

  it("requires a separate confirmation before production publishing, billable AI, or live Stripe", () => {
    expect(() =>
      parseEnv({ ENABLE_META_PUBLISH: "true", PUBLISH_MODE: "production" }),
    ).toThrow("Production publishing requires operator confirmation");
    expect(() => parseEnv({ ENABLE_BILLABLE_AI: "true" })).toThrow(
      "Billable AI requires operator confirmation",
    );
    expect(() => parseEnv({ ENABLE_STRIPE_LIVE: "true" })).toThrow(
      "Live Stripe requires operator confirmation",
    );

    const env = parseEnv({
      ENABLE_BILLABLE_AI: "true",
      PULSE_BILLABLE_AI_CONFIRMATION: "operator-approved",
    });
    expect(env.enableBillableAi).toBe(true);
    expect(env.enableMetaPublish).toBe(false);
  });

  it("rejects caps above the locked ceilings", () => {
    expect(() => parseEnv({ PULSE_PROJECT_CASH_CAP_USD: "501" })).toThrow(
      "500 USD project ceiling",
    );
    expect(() => parseEnv({ PULSE_AI_TEST_TOTAL_CAP_USD: "121" })).toThrow(
      "120 USD AI ceiling",
    );
    expect(() => parseEnv({ PULSE_AI_DAILY_CAP_USD: "5" })).toThrow(
      "4 USD daily ceiling",
    );
    expect(() => parseEnv({ PULSE_PER_ORG_DAILY_CAP_USD: "5" })).toThrow(
      "exceeds the daily AI ceiling",
    );
  });

  it("refuses secret-bearing NEXT_PUBLIC variables", () => {
    expect(() =>
      parseEnv({ NEXT_PUBLIC_META_APP_SECRET: "super-secret-value" }),
    ).toThrow("Refusing public environment variable NEXT_PUBLIC_META_APP_SECRET");
  });
});

describe("buildHealthReport", () => {
  it("returns status without page ids or secrets", () => {
    const env: ServerEnv = {
      ...parseEnv({}),
      metaTestPageId: "1234567890",
    };
    const report = buildHealthReport(env);
    const serialized = JSON.stringify(report);

    expect(report).toEqual({
      status: "ok",
      service: "pulse-web",
      publishMode: "mock",
      metaGraphVersion: "v27.0",
      externalWrites: {
        metaPublish: false,
        billableAi: false,
        stripeLive: false,
      },
      caps: {
        projectCashUsd: 500,
        aiTestTotalUsd: 120,
        aiDailyUsd: 4,
        perOrgDailyUsd: 2,
      },
    });
    expect(serialized.includes("1234567890")).toBe(false);
    expect(serialized.includes("secret")).toBe(false);
  });
});
