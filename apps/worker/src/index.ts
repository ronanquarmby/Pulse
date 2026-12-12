import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { parseEnv, type ServerEnv } from "@pulse/core";
import { extensionForMime, objectKey } from "@pulse/creative/images";
import { decodeImage } from "@pulse/creative/render";
import { createObjectStore } from "@pulse/creative/storage";
import { createClient } from "@supabase/supabase-js";

import { runLiveGeneration, runMockGeneration, type ClaimedJob, type GeneratedFile, type GenerationClient } from "./generation";
import { runMockPublish } from "./publish";

export type WorkerStatus = {
  service: "pulse-worker";
  state: "idle";
  publishMode: ServerEnv["publishMode"];
  externalWrites: {
    metaPublish: boolean;
    billableAi: boolean;
    stripeLive: boolean;
  };
};

export function buildWorkerStatus(env: ServerEnv): WorkerStatus {
  return {
    service: "pulse-worker",
    state: "idle",
    publishMode: env.publishMode,
    externalWrites: {
      metaPublish: env.enableMetaPublish,
      billableAi: env.enableBillableAi,
      stripeLive: env.enableStripeLive,
    },
  };
}

function isDirectExecution(): boolean {
  const entry = process.argv[1];
  if (entry === undefined) {
    return false;
  }
  return import.meta.url === pathToFileURL(entry).href;
}

function loadLocalEnv() {
  const file = new URL("../../web/.env.local", import.meta.url);
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const split = trimmed.indexOf("=");
    if (split < 1) continue;
    const key = trimmed.slice(0, split);
    if (process.env[key] === undefined) process.env[key] = trimmed.slice(split + 1);
  }
}

async function runWorkerQueue() {
  loadLocalEnv();
  const env = parseEnv(process.env);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    process.stderr.write("Supabase service role is not configured.\n");
    process.exitCode = 1;
    return;
  }
  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  for (;;) {
    try {
      const generation: GenerationClient = {
        async claim() {
          const result = await supabase.rpc("claim_generation_service");
          if (result.error) throw new Error(result.error.message);
          const claimed = (result.data ?? null) as ClaimedJob | null;
          if (!claimed) return null;
          const row = await supabase
            .from("generation_jobs")
            .select("model, settings, request_key, estimated_cost_usd")
            .eq("id", claimed.id)
            .maybeSingle();
          const estimated = Number(row.data?.estimated_cost_usd ?? claimed.estimatedUsd ?? 0);
          return {
            ...claimed,
            model: row.data?.model ?? claimed.model ?? null,
            requestKey: row.data?.request_key ?? claimed.requestKey ?? null,
            estimatedUsd: Number.isFinite(estimated) ? estimated : 0,
            settings: (row.data?.settings ?? claimed.settings ?? {}) as ClaimedJob["settings"],
          };
        },
        async storeImage(job) {
          if (!job.assetId || !job.brandId || !job.organizationId) return;
          const svgPath = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../web/public/home/mock-generated.svg");
          const bytes = new Uint8Array(await readFile(svgPath));
          const sha256 = createHash("sha256").update(bytes).digest("hex");
          const key = objectKey(job.organizationId, job.brandId, sha256, "svg");
          const storage = createObjectStore(process.env, {
            root: process.env.PULSE_LOCAL_ASSET_DIR || path.join(process.cwd(), ".data", "assets"),
            baseUrl: process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3107",
            secret: process.env.ASSET_SIGNING_SECRET || randomBytes(32).toString("hex"),
          });
          await storage.store.put(key, bytes, "image/svg+xml");
          const attached = await supabase.rpc("attach_generated_file", {
            p_asset_id: job.assetId,
            p_storage_key: key,
            p_sha256: sha256,
            p_mime: "image/svg+xml",
            p_width: 640,
            p_height: 800,
            p_byte_size: bytes.byteLength,
          });
          if (attached.error) throw new Error(attached.error.message);
        },
        async saveDraft(jobId) {
          const drafted = await supabase.rpc("draft_from_generation", { p_job_id: jobId });
          if (drafted.error) throw new Error(drafted.error.message);
        },
        async storeFile(job: ClaimedJob, file: GeneratedFile) {
          if (!job.assetId || !job.brandId || !job.organizationId) return;
          const decoded = await decodeImage(file.bytes, null);
          const sha256 = createHash("sha256").update(file.bytes).digest("hex");
          const key = objectKey(job.organizationId, job.brandId, sha256, extensionForMime(file.mime));
          const storage = createObjectStore(process.env, {
            root: process.env.PULSE_LOCAL_ASSET_DIR || path.join(process.cwd(), ".data", "assets"),
            baseUrl: process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3107",
            secret: process.env.ASSET_SIGNING_SECRET || randomBytes(32).toString("hex"),
          });
          await storage.store.put(key, file.bytes, file.mime);
          const attached = await supabase.rpc("attach_generated_file", {
            p_asset_id: job.assetId,
            p_storage_key: key,
            p_sha256: sha256,
            p_mime: file.mime,
            p_width: decoded.width,
            p_height: decoded.height,
            p_byte_size: file.bytes.byteLength,
          });
          if (attached.error) throw new Error(attached.error.message);
          await supabase.from("generation_jobs").update({ provider: "live" }).eq("id", job.id);
        },
        async settle(jobId: string, outcome: "succeeded" | "failed" | "billed_failure" | "timeout" | "unavailable", actualUsd: number, text: string | null, url: string | null) {
          const result = await supabase.rpc("settle_generation", {
            p_job_id: jobId,
            p_outcome: outcome,
            p_actual_usd: actualUsd,
            p_result_text: text,
            p_result_url: url,
          });
          if (result.error) throw new Error(result.error.message);
        },
      };
      const outcome = env.enableBillableAi
        ? await runLiveGeneration(generation, {
            keyId: process.env.HF_API_KEY_ID?.trim() ?? "",
            keySecret: process.env.HF_API_KEY_SECRET?.trim() ?? "",
            fetchImpl: fetch,
          })
        : await runMockGeneration(generation);
      if (outcome.claimed) process.stdout.write(`settled ${outcome.jobId}\n`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "worker failed";
      process.stderr.write(`${message}\n`);
    }
    if (!env.enableMetaPublish && env.publishMode === "mock") {
      try {
        const published = await runMockPublish({
          realPublish: false,
          async claim() {
            const result = await supabase.rpc("claim_publish_service");
            if (result.error) throw new Error(result.error.message);
            return (result.data ?? null) as { id: string; postId: string; attempts: number } | null;
          },
          async settle(jobId) {
            const result = await supabase.rpc("settle_publish_mock", { p_job_id: jobId, p_outcome: "published" });
            if (result.error) throw new Error(result.error.message);
          },
        });
        if (published.claimed) process.stdout.write(`mock published ${published.jobId}\n`);
      } catch (error) {
        const message = error instanceof Error ? error.message : "publish worker failed";
        process.stderr.write(`${message}\n`);
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}

if (isDirectExecution()) {
  if (process.argv.includes("--work")) {
    void runWorkerQueue();
  } else {
    try {
      const status = buildWorkerStatus(parseEnv(process.env));
      process.stdout.write(`${JSON.stringify(status)}\n`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "worker failed";
      process.stderr.write(`${message}\n`);
      process.exitCode = 1;
    }
  }
}
