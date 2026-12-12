import { ZodError, z } from "zod";

const flagSchema = z.enum(["true", "false"]);
const moneySchema = z.string().regex(/^\d+(\.\d{1,2})?$/);
const confirmation = "operator-approved";

const rawEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z
    .string()
    .default("http://localhost:3000")
    .refine((value) => {
      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    }),
  ENABLE_META_PUBLISH: flagSchema.default("false"),
  ENABLE_BILLABLE_AI: flagSchema.default("false"),
  ENABLE_STRIPE_LIVE: flagSchema.default("false"),
  PUBLISH_MODE: z.enum(["mock", "test_page", "production"]).default("mock"),
  META_GRAPH_VERSION: z
    .string()
    .regex(/^v\d+\.\d+$/)
    .default("v27.0"),
  PULSE_PROJECT_CASH_CAP_USD: moneySchema.default("500"),
  PULSE_AI_TEST_TOTAL_CAP_USD: moneySchema.default("120"),
  PULSE_AI_DAILY_CAP_USD: moneySchema.default("4"),
  PULSE_PER_ORG_DAILY_CAP_USD: moneySchema.default("2"),
  META_TEST_PAGE_ID: z
    .string()
    .regex(/^[0-9]{5,20}$/)
    .optional(),
  PULSE_PRODUCTION_PUBLISH_CONFIRMATION: z.string().optional(),
  PULSE_BILLABLE_AI_CONFIRMATION: z.string().optional(),
  PULSE_STRIPE_LIVE_CONFIRMATION: z.string().optional(),
});

export type PublishMode = "mock" | "test_page" | "production";

export type ServerEnv = {
  appUrl: string;
  enableMetaPublish: boolean;
  enableBillableAi: boolean;
  enableStripeLive: boolean;
  publishMode: PublishMode;
  metaGraphVersion: string;
  projectCashCapUsd: number;
  aiTestTotalCapUsd: number;
  aiDailyCapUsd: number;
  perOrgDailyCapUsd: number;
  metaTestPageId: string | null;
};

const leakedPublicKeys = [
  "NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_META_APP_SECRET",
  "NEXT_PUBLIC_THREADS_APP_SECRET",
  "NEXT_PUBLIC_OPENAI_API_KEY",
  "NEXT_PUBLIC_HF_API_KEY_ID",
  "NEXT_PUBLIC_HF_API_KEY_SECRET",
  "NEXT_PUBLIC_STRIPE_SECRET_KEY",
  "NEXT_PUBLIC_STRIPE_WEBHOOK_SECRET",
  "NEXT_PUBLIC_R2_SECRET_ACCESS_KEY",
  "NEXT_PUBLIC_ENABLE_META_PUBLISH",
  "NEXT_PUBLIC_ENABLE_BILLABLE_AI",
  "NEXT_PUBLIC_ENABLE_STRIPE_LIVE",
  "NEXT_PUBLIC_PUBLISH_MODE",
] as const;

function fail(message: string): never {
  throw new Error(message);
}

export function parseEnv(source: Record<string, string | undefined>): ServerEnv {
  for (const key of leakedPublicKeys) {
    const value = source[key];
    if (value !== undefined && value !== "") {
      fail(`Refusing public environment variable ${key}`);
    }
  }

  let raw: z.infer<typeof rawEnvSchema>;
  try {
    raw = rawEnvSchema.parse(source);
  } catch (error) {
    if (error instanceof ZodError) {
      const paths = [
        ...new Set(error.issues.map((issue) => issue.path.join("."))),
      ].filter((path) => path.length > 0);
      const label = paths.length > 0 ? paths.join(", ") : "environment";
      fail(`Environment validation failed for: ${label}`);
    }
    fail("Environment validation failed");
  }

  const projectCashCapUsd = Number(raw.PULSE_PROJECT_CASH_CAP_USD);
  const aiTestTotalCapUsd = Number(raw.PULSE_AI_TEST_TOTAL_CAP_USD);
  const aiDailyCapUsd = Number(raw.PULSE_AI_DAILY_CAP_USD);
  const perOrgDailyCapUsd = Number(raw.PULSE_PER_ORG_DAILY_CAP_USD);
  const enableMetaPublish = raw.ENABLE_META_PUBLISH === "true";
  const enableBillableAi = raw.ENABLE_BILLABLE_AI === "true";
  const enableStripeLive = raw.ENABLE_STRIPE_LIVE === "true";

  if (!Number.isFinite(projectCashCapUsd) || projectCashCapUsd > 500) {
    fail("PULSE_PROJECT_CASH_CAP_USD exceeds the 500 USD project ceiling");
  }
  if (!Number.isFinite(aiTestTotalCapUsd) || aiTestTotalCapUsd > 120) {
    fail("PULSE_AI_TEST_TOTAL_CAP_USD exceeds the 120 USD AI ceiling");
  }
  if (aiTestTotalCapUsd > projectCashCapUsd) {
    fail("AI test cap exceeds the project cash cap");
  }
  if (!Number.isFinite(aiDailyCapUsd) || aiDailyCapUsd > 4) {
    fail("PULSE_AI_DAILY_CAP_USD exceeds the 4 USD daily ceiling");
  }
  if (perOrgDailyCapUsd > aiDailyCapUsd) {
    fail("PULSE_PER_ORG_DAILY_CAP_USD exceeds the daily AI ceiling");
  }

  if (enableMetaPublish && raw.PUBLISH_MODE === "mock") {
    fail("ENABLE_META_PUBLISH cannot be true while PUBLISH_MODE is mock");
  }
  if (
    enableMetaPublish &&
    raw.PUBLISH_MODE === "test_page" &&
    raw.META_TEST_PAGE_ID === undefined
  ) {
    fail("ENABLE_META_PUBLISH in test_page mode requires META_TEST_PAGE_ID");
  }
  if (
    enableMetaPublish &&
    raw.PUBLISH_MODE === "production" &&
    raw.PULSE_PRODUCTION_PUBLISH_CONFIRMATION !== confirmation
  ) {
    fail("Production publishing requires operator confirmation");
  }
  if (enableBillableAi && raw.PULSE_BILLABLE_AI_CONFIRMATION !== confirmation) {
    fail("Billable AI requires operator confirmation");
  }
  if (enableStripeLive && raw.PULSE_STRIPE_LIVE_CONFIRMATION !== confirmation) {
    fail("Live Stripe requires operator confirmation");
  }

  return {
    appUrl: raw.NEXT_PUBLIC_APP_URL,
    enableMetaPublish,
    enableBillableAi,
    enableStripeLive,
    publishMode: raw.PUBLISH_MODE,
    metaGraphVersion: raw.META_GRAPH_VERSION,
    projectCashCapUsd,
    aiTestTotalCapUsd,
    aiDailyCapUsd,
    perOrgDailyCapUsd,
    metaTestPageId: raw.META_TEST_PAGE_ID ?? null,
  };
}
