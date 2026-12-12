import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const failures = [];

function fail(message) {
  failures.push(message);
}

function walk(directory, visit) {
  if (!existsSync(directory)) {
    return;
  }
  for (const entry of readdirSync(directory)) {
    if (entry === "node_modules" || entry === ".next" || entry === ".git") {
      continue;
    }
    const fullPath = join(directory, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      if (entry === "reference" || entry === "playwright-report" || entry === "test-results") {
        continue;
      }
      walk(fullPath, visit);
      continue;
    }
    visit(fullPath);
  }
}

const examplePath = join(root, ".env.example");
const example = readFileSync(examplePath, "utf8");
const requiredLines = [
  "ENABLE_META_PUBLISH=false",
  "ENABLE_BILLABLE_AI=false",
  "ENABLE_STRIPE_LIVE=false",
  "PUBLISH_MODE=mock",
];
for (const line of requiredLines) {
  if (!example.split(/\r?\n/).includes(line)) {
    fail(`.env.example is missing ${line}`);
  }
}

for (const line of example.split(/\r?\n/)) {
  const trimmed = line.trim();
  if (trimmed.startsWith("#") || trimmed.length === 0) {
    continue;
  }
  if (/^(SUPABASE_SERVICE_ROLE_KEY|META_APP_SECRET|OPENAI_API_KEY|STRIPE_SECRET_KEY|STRIPE_WEBHOOK_SECRET|R2_SECRET_ACCESS_KEY)=.+$/.test(trimmed)) {
    fail(`.env.example assigns a server secret: ${trimmed.split("=")[0]}`);
  }
  if (/^NEXT_PUBLIC_.+(SECRET|SERVICE_ROLE|API_KEY|TOKEN|PASSWORD|PRIVATE)/.test(trimmed)) {
    fail(`.env.example exposes a secret through NEXT_PUBLIC_: ${trimmed.split("=")[0]}`);
  }
}

const trackedEnv = execSync("git ls-files", { cwd: root, encoding: "utf8" })
  .split(/\r?\n/)
  .filter((file) => file.length > 0 && /(^|\/)\.env($|\.)/.test(file) && file !== ".env.example");
for (const file of trackedEnv) {
  fail(`tracked env file is not allowed: ${file}`);
}

if (process.env.ENABLE_META_PUBLISH === "true") {
  fail("check:safety process has ENABLE_META_PUBLISH=true");
}
if (process.env.ENABLE_BILLABLE_AI === "true") {
  fail("check:safety process has ENABLE_BILLABLE_AI=true");
}
if (process.env.ENABLE_STRIPE_LIVE === "true") {
  fail("check:safety process has ENABLE_STRIPE_LIVE=true");
}
if (process.env.PUBLISH_MODE !== undefined && process.env.PUBLISH_MODE !== "mock") {
  fail("check:safety process PUBLISH_MODE must stay mock");
}

const publicLeak = /NEXT_PUBLIC_[A-Z0-9_]*(SECRET|SERVICE_ROLE|API_KEY|TOKEN|PASSWORD|PRIVATE)/;
walk(root, (file) => {
  if (!/\.(ts|tsx|js|mjs|css)$/.test(file)) {
    return;
  }
  const text = readFileSync(file, "utf8");
  const relativePath = relative(root, file).replaceAll("\\", "/");
  const allowedLeakMentions = [
    "packages/core/src/env.ts",
    "packages/core/src/env.test.ts",
    "infra/scripts/check-safety.mjs",
  ];
  if (publicLeak.test(text) && !allowedLeakMentions.includes(relativePath)) {
    fail(`${relativePath} mentions a NEXT_PUBLIC secret name`);
  }
  const isClientModule = /^\s*["']use client["']/.test(text);
  if (isClientModule && (text.includes("@pulse/core/server") || text.includes("readServerEnv"))) {
    fail(`${relativePath} is a client module importing server env`);
  }
});

const staticDir = join(root, "apps", "web", ".next", "static");
if (!existsSync(staticDir)) {
  fail("browser bundle missing at apps/web/.next/static; run pnpm build before check:safety");
} else {
  const forbidden = [
    "SUPABASE_SERVICE_ROLE_KEY",
    "META_APP_SECRET",
    "META_TOKEN_ENCRYPTION_KEY",
    "OPENAI_API_KEY",
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
    "R2_SECRET_ACCESS_KEY",
    "NEXT_PUBLIC_ENABLE_META_PUBLISH",
    "sk_live_",
    "sk_test_",
  ];
  walk(staticDir, (file) => {
    if (!/\.(js|css|json|txt|map)$/.test(file)) {
      return;
    }
    const text = readFileSync(file, "utf8");
    for (const marker of forbidden) {
      if (text.includes(marker)) {
        fail(`browser bundle ${relative(root, file)} contains ${marker}`);
      }
    }
  });
}

if (failures.length > 0) {
  for (const message of failures) {
    process.stderr.write(`${message}\n`);
  }
  process.exit(1);
}

process.stdout.write("check:safety passed\n");
