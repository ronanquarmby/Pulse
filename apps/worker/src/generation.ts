import { MockCaptionProvider, MockImageProvider, isolatePrompt } from "@pulse/creative";
import { planLiveImage, requestLiveImage, LiveImageError, type LiveImageSettings } from "@pulse/creative/live-image";

export type ClaimedJob = {
  id: string;
  kind: "caption" | "image" | "video";
  prompt: string;
  assetId?: string | null;
  brandId?: string | null;
  organizationId?: string | null;
  model?: string | null;
  requestKey?: string | null;
  estimatedUsd?: number | null;
  settings?: LiveImageSettings | null;
};

export type SettleOutcome = "succeeded" | "failed" | "billed_failure" | "timeout" | "unavailable";

export type GeneratedFile = {
  bytes: Uint8Array;
  mime: "image/jpeg" | "image/png" | "image/webp";
};

export type GenerationClient = {
  claim(): Promise<ClaimedJob | null>;
  settle(jobId: string, outcome: SettleOutcome, actualUsd: number, text: string | null, url: string | null): Promise<void>;
  storeImage?(job: ClaimedJob): Promise<void>;
  storeFile?(job: ClaimedJob, file: GeneratedFile): Promise<void>;
  saveDraft?(jobId: string): Promise<void>;
};

export type LiveGenerationEnv = {
  keyId: string;
  keySecret: string;
  fetchImpl: typeof fetch;
};

export async function runMockGeneration(client: GenerationClient) {
  const job = await client.claim();
  if (!job) return { claimed: false as const };
  const isolated = isolatePrompt(job.prompt);
  if (job.kind === "video") {
    await client.settle(job.id, "succeeded", 0, null, null);
    return { claimed: true as const, jobId: job.id, calledModel: false };
  }
  if (job.kind === "image") {
    const image = await new MockImageProvider().generate(isolated);
    await client.settle(job.id, "succeeded", image.actualUsd, image.text, image.url);
    if (client.storeImage) await client.storeImage(job);
    if (client.saveDraft) await client.saveDraft(job.id);
    return { claimed: true as const, jobId: job.id, calledModel: image.calledModel };
  }
  const caption = await new MockCaptionProvider().generate(isolated);
  await client.settle(job.id, "succeeded", caption.actualUsd, caption.text, null);
  return { claimed: true as const, jobId: job.id, calledModel: caption.calledModel };
}

export async function runLiveGeneration(client: GenerationClient, env: LiveGenerationEnv) {
  const job = await client.claim();
  if (!job) return { claimed: false as const };
  if (job.kind === "caption") {
    const caption = await new MockCaptionProvider().generate(isolatePrompt(job.prompt));
    await client.settle(job.id, "succeeded", 0, caption.text, null);
    return { claimed: true as const, jobId: job.id, calledModel: false };
  }
  if (job.kind !== "image") {
    await client.settle(job.id, "failed", 0, "Video files are not saved yet. Nothing was sent.", null);
    return { claimed: true as const, jobId: job.id, calledModel: false };
  }
  const estimatedUsd = Number(job.estimatedUsd ?? 0);
  const plan = planLiveImage({
    model: job.model ?? "",
    prompt: job.prompt,
    requestKey: job.requestKey ?? "",
    estimatedUsd,
    settings: job.settings ?? {},
  });
  if (plan.action === "hold") {
    await client.settle(job.id, plan.code, 0, plan.message, null);
    return { claimed: true as const, jobId: job.id, calledModel: false };
  }
  if (env.keyId.length < 4 || env.keySecret.length < 8) {
    await client.settle(job.id, "unavailable", 0, "The image model is not configured. Nothing was sent.", null);
    return { claimed: true as const, jobId: job.id, calledModel: false };
  }
  try {
    const image = await requestLiveImage(env.fetchImpl, {
      endpoint: plan.endpoint,
      body: plan.body,
      idempotencyKey: job.requestKey ?? "",
      keyId: env.keyId,
      keySecret: env.keySecret,
    });
    try {
      if (client.storeFile) await client.storeFile(job, image);
    } catch {
      await client.settle(job.id, "billed_failure", estimatedUsd, "The image finished and could not be saved. The held price was kept.", null);
      return { claimed: true as const, jobId: job.id, calledModel: true };
    }
    await client.settle(job.id, "succeeded", estimatedUsd, "Generated image. This is not a copyright certificate.", null);
    if (client.saveDraft) await client.saveDraft(job.id);
    return { claimed: true as const, jobId: job.id, calledModel: true };
  } catch (error) {
    const live = error instanceof LiveImageError ? error : null;
    const code = live?.code ?? "timeout";
    const actual = code === "billed_failure" ? estimatedUsd : 0;
    const message = live?.message ?? "The result was unclear. The same request will be checked, and it will not be ordered again.";
    await client.settle(job.id, code, actual, message, null);
    return { claimed: true as const, jobId: job.id, calledModel: code === "billed_failure" };
  }
}
