import { createHash } from "node:crypto";

import { inspectGenerationClip, inspectGenerationImage, generationObjectKey } from "@pulse/creative/generation-media";
import { decodeImage } from "@pulse/creative/render";

import { assetStorage } from "@/lib/asset-store";
import { apiError, databaseError, requireSession } from "@/lib/content-http";

export const dynamic = "force-dynamic";

const reasons: Record<string, string> = {
  file_too_large: "That file is too large.",
  invalid_image: "Use a JPEG, PNG, or WebP picture.",
  image_too_large: "That picture is too large.",
  mime_mismatch: "The file extension does not match its contents.",
  invalid_clip: "Use an MP4 or MOV clip.",
  clip_length: "Use a clip between 2 and 30 seconds.",
  clip_length_unreadable: "The clip length could not be read. Export an MP4.",
};

export async function POST(request: Request) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const form = await request.formData().catch(() => null);
  if (!form) return apiError("validation", "Choose a file.");
  const brandId = String(form.get("brandId") ?? "");
  const kind = String(form.get("kind") ?? "");
  const file = form.get("file");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(brandId)) {
    return apiError("validation", "Choose a brand.");
  }
  if (kind !== "image" && kind !== "clip") return apiError("validation", "Choose a picture or a clip.");
  if (!(file instanceof File)) return apiError("validation", "Choose a file.");

  const brand = await session.supabase.from("brands").select("organization_id").eq("id", brandId).maybeSingle();
  if (brand.error) return databaseError(brand.error);
  if (!brand.data?.organization_id) return apiError("not_found", "That brand was not found.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    const inspected = kind === "image" ? inspectGenerationImage(bytes, file.name) : inspectGenerationClip(bytes, file.name);
    if (kind === "image") await decodeImage(bytes, null);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const key = generationObjectKey(brand.data.organization_id, brandId, sha256, inspected.ext);
    const store = assetStorage().store;
    await store.put(key, bytes, inspected.mime);
    const signed = await store.signedGet(key);
    return Response.json({
      key,
      url: signed.url,
      expiresAt: signed.expiresAt,
      mime: inspected.mime,
      seconds: "seconds" in inspected ? inspected.seconds : null,
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    return apiError("validation", reasons[code] ?? "That file could not be stored.");
  }
}
