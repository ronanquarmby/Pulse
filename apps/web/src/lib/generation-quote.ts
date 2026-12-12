import { findModel } from "./models";
import { imageCreditQuote } from "./image-price";
import { videoControlsFor } from "./video-controls";
import { videoCreditQuote } from "./video-price";

export type GenerationSettings = {
  workflow?: string;
  resolution?: string;
  quality?: string;
  aspect?: string;
  batch?: number;
  durationSeconds?: number;
  clipSeconds?: number;
  audio?: boolean;
  presetId?: string;
  orientation?: "image" | "video";
  media?: { role: "image" | "clip"; key: string }[];
};

export type GenerationQuote =
  | { status: "ready"; credits: number; usd: number }
  | { status: "unlisted" }
  | { status: "needs-length" }
  | { status: "needs-clip" };

export function quoteGeneration(modelId: string, settings: GenerationSettings = {}): GenerationQuote {
  const model = findModel(modelId);
  if (!model) return { status: "unlisted" };
  if (model.kind === "video") {
    const workflow = settings.workflow ?? model.workflows[0] ?? "";
    const controls = videoControlsFor(modelId, workflow);
    const quote = videoCreditQuote({
      modelId,
      workflow,
      resolution: settings.resolution ?? "",
      durationSeconds: controls.duration ? (settings.durationSeconds ?? null) : null,
      durationRange: controls.duration ? { min: controls.duration.min, max: controls.duration.max } : null,
      clipSeconds: controls.video ? (settings.clipSeconds ?? null) : null,
      audio: settings.audio,
      quality: settings.quality,
    });
    if (quote.status !== "ready") return quote;
    return { status: "ready", credits: quote.credits, usd: quote.credits / 100 };
  }
  const quote = imageCreditQuote({
    modelId,
    resolution: settings.resolution ?? "",
    quality: settings.quality ?? "",
    batch: settings.batch ?? 1,
  });
  if (quote.status !== "ready") return { status: "unlisted" };
  return { status: "ready", credits: quote.credits, usd: quote.credits / 100 };
}
