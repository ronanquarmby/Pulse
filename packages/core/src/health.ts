import type { ServerEnv } from "./env";

export type HealthReport = {
  status: "ok";
  service: "pulse-web";
  publishMode: ServerEnv["publishMode"];
  metaGraphVersion: string;
  externalWrites: {
    metaPublish: boolean;
    billableAi: boolean;
    stripeLive: boolean;
  };
  caps: {
    projectCashUsd: number;
    aiTestTotalUsd: number;
    aiDailyUsd: number;
    perOrgDailyUsd: number;
  };
};

export function buildHealthReport(env: ServerEnv): HealthReport {
  return {
    status: "ok",
    service: "pulse-web",
    publishMode: env.publishMode,
    metaGraphVersion: env.metaGraphVersion,
    externalWrites: {
      metaPublish: env.enableMetaPublish,
      billableAi: env.enableBillableAi,
      stripeLive: env.enableStripeLive,
    },
    caps: {
      projectCashUsd: env.projectCashCapUsd,
      aiTestTotalUsd: env.aiTestTotalCapUsd,
      aiDailyUsd: env.aiDailyCapUsd,
      perOrgDailyUsd: env.perOrgDailyCapUsd,
    },
  };
}
