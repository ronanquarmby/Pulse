export type LiveImageSettings = {
  workflow?: string;
  resolution?: string;
  quality?: string;
  aspect?: string;
  batch?: number;
  media?: unknown[];
  pageContext?: string;
};

export type LiveImageJob = {
  model: string;
  prompt: string;
  requestKey: string;
  estimatedUsd: number;
  settings: LiveImageSettings;
};

export type LiveImagePlan =
  | { action: "send"; endpoint: string; body: Record<string, string | number | boolean> }
  | { action: "hold"; code: "failed" | "unavailable"; message: string };

const endpoints: Record<string, string> = {
  "soul-standard": "https://api.higgsfield.ai/higgsfield-ai/soul/standard",
  "soul-2": "https://api.higgsfield.ai/higgsfield-ai/soul/v2/standard",
  "soul-cinema": "https://api.higgsfield.ai/higgsfield-ai/soul/cinema",
  "recraft-v4-1": "https://api.higgsfield.ai/recraft/v4.1/text-to-image",
  "recraft-v4-1-pro": "https://api.higgsfield.ai/recraft/v4.1/pro/text-to-image",
  "recraft-v4-1-utility": "https://api.higgsfield.ai/recraft/v4.1/utility/text-to-image",
  "recraft-v4-1-utility-pro": "https://api.higgsfield.ai/recraft/v4.1/utility/pro/text-to-image",
  "z-image-turbo": "https://api.higgsfield.ai/z-image/turbo",
  "ideogram-4": "https://api.higgsfield.ai/ideogram/v4.0",
  "qwen-image-3": "https://api.higgsfield.ai/alibaba/qwen-image-3/text-to-image",
  "grok-image-2": "https://api.higgsfield.ai/xai/grok-imagine-image-2.0",
  "ads-studio": "https://api.higgsfield.ai/higgsfield/ads-studio/v1.0",
};

const held = {
  unpriced: "This image has no listed price. Nothing was sent.",
  batch: "One image is generated at a time. Nothing was sent.",
  reference: "A reference image is not sent on this path yet. Nothing was sent.",
  model: "That model is not available for a live image yet. Nothing was sent.",
  prompt: "Write a prompt before a live image can be requested.",
  key: "That request key cannot be reused safely. Nothing was sent.",
} as const;

export function planLiveImage(job: LiveImageJob): LiveImagePlan {
  if (!(job.estimatedUsd > 0)) return { action: "hold", code: "failed", message: held.unpriced };
  if (job.settings.batch !== undefined && job.settings.batch !== 1) {
    return { action: "hold", code: "failed", message: held.batch };
  }
  if ((job.settings.media?.length ?? 0) > 0) return { action: "hold", code: "failed", message: held.reference };
  if (job.model === "soul-id" || job.model === "chatgpt-image") {
    return { action: "hold", code: "failed", message: held.model };
  }
  const prompt = providerPrompt(job.prompt, job.settings.pageContext);
  if (prompt.length < 1) return { action: "hold", code: "failed", message: held.prompt };
  if (!/^[\x21-\x7E]{1,255}$/.test(job.requestKey)) return { action: "hold", code: "failed", message: held.key };
  const endpoint = endpointFor(job.model, job.settings.workflow);
  if (!endpoint) return { action: "hold", code: "failed", message: held.model };
  const body: Record<string, string | number | boolean> = { prompt };
  if (job.settings.resolution) body.resolution = job.settings.resolution;
  if (job.settings.aspect && job.settings.aspect !== "auto") body.aspect_ratio = job.settings.aspect;
  if (job.settings.quality) body.quality = job.settings.quality;
  return { action: "send", endpoint, body };
}

function providerPrompt(prompt: string, pageContext: string | undefined) {
  const text = prompt.trim();
  const context = pageContext?.trim() ?? "";
  if (!context) return text;
  return `${text}\n\n${context}`;
}

function endpointFor(model: string, workflow: string | undefined) {
  if (model === "marketing-studio-image") {
    if (workflow === "2.5 Flare") return "https://api.higgsfield.ai/marketing-studio/image/flare";
    if (workflow === "2.5 Sunburst") return "https://api.higgsfield.ai/marketing-studio/image/sunburst";
    if (workflow === "2.0 Alpha" || workflow === undefined) return "https://api.higgsfield.ai/marketing-studio/image";
    return null;
  }
  return endpoints[model] ?? null;
}

export class LiveImageError extends Error {
  constructor(
    readonly code: "timeout" | "unavailable" | "failed" | "billed_failure",
    message: string,
  ) {
    super(message);
    this.name = "LiveImageError";
  }
}

const statusPrefix = "https://api.higgsfield.ai/requests/";

export async function requestLiveImage(
  fetchImpl: typeof fetch,
  input: {
    endpoint: string;
    body: Record<string, string | number | boolean>;
    idempotencyKey: string;
    keyId: string;
    keySecret: string;
    pollLimit?: number;
    sleep?: (ms: number) => Promise<void>;
  },
) {
  if (input.keyId.length < 4 || input.keySecret.length < 8) {
    throw new LiveImageError("unavailable", "The image model is not configured. Nothing was sent.");
  }
  const authorization = `Key ${input.keyId}:${input.keySecret}`;
  let response: Response;
  try {
    response = await fetchImpl(input.endpoint, {
      method: "POST",
      headers: {
        authorization,
        "content-type": "application/json",
        "idempotency-key": input.idempotencyKey,
      },
      body: JSON.stringify(input.body),
    });
  } catch {
    throw new LiveImageError("timeout", "The result was unclear. The same request will be checked, and it will not be ordered again.");
  }
  if (response.status === 401 || response.status === 403) {
    throw new LiveImageError("unavailable", "The image model refused the server credentials. Nothing was sent.");
  }
  if (!response.ok && response.status < 500) {
    throw new LiveImageError("failed", "The image model refused this request. Nothing was sent.");
  }
  const accepted = (await response.json().catch(() => null)) as { status_url?: unknown } | null;
  const statusUrl = typeof accepted?.status_url === "string" ? accepted.status_url : "";
  if (!response.ok || !statusUrl.startsWith(statusPrefix) || !statusUrl.endsWith("/status")) {
    throw new LiveImageError("timeout", "The result was unclear. The same request will be checked, and it will not be ordered again.");
  }
  const limit = input.pollLimit ?? 10;
  const sleep = input.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
  let delay = 2000;
  for (let attempt = 0; attempt < limit; attempt += 1) {
    let status: Response;
    try {
      status = await fetchImpl(statusUrl, { headers: { authorization } });
    } catch {
      continue;
    }
    if (status.status >= 500) continue;
    if (status.status === 401 || status.status === 403) {
      throw new LiveImageError("unavailable", "The image model refused the server credentials.");
    }
    const payload = (await status.json().catch(() => null)) as {
      status?: unknown;
      images?: Array<{ url?: unknown }>;
    } | null;
    const state = payload?.status;
    if (state === "completed") {
      const url = payload?.images?.[0]?.url;
      if (typeof url !== "string" || !url.startsWith("https://") || url.includes(input.keySecret)) {
        throw new LiveImageError("billed_failure", "The image finished without a usable file. The held price was kept.");
      }
      return downloadImage(fetchImpl, url);
    }
    if (state === "failed" || state === "nsfw" || state === "canceled") {
      throw new LiveImageError("billed_failure", "The image request was accepted and did not finish. The held price was kept.");
    }
    await sleep(delay);
    delay = Math.min(delay * 1.5, 8000);
  }
  throw new LiveImageError("timeout", "The result was unclear. The same request will be checked, and it will not be ordered again.");
}

async function downloadImage(fetchImpl: typeof fetch, url: string) {
  const response = await fetchImpl(url);
  if (!response.ok) {
    throw new LiveImageError("billed_failure", "The image finished without a usable file. The held price was kept.");
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength < 32 || bytes.byteLength > 8_000_000) {
    throw new LiveImageError("billed_failure", "The image finished without a usable file. The held price was kept.");
  }
  const mime = sniffImage(bytes);
  if (!mime) throw new LiveImageError("billed_failure", "The image finished without a usable file. The held price was kept.");
  return { bytes, mime };
}

function sniffImage(bytes: Uint8Array): "image/png" | "image/jpeg" | "image/webp" | null {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "image/jpeg";
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}
