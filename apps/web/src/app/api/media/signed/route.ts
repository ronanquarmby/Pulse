import { mimeForStoredKey } from "@pulse/creative/generation-media";

import { assetStorage, verifyAssetUrl } from "@/lib/asset-store";
import { apiError } from "@/lib/content-http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const key = url.searchParams.get("key") ?? "";
  const signature = url.searchParams.get("sig") ?? "";
  const expiresAt = Number(url.searchParams.get("exp"));
  const verdict = verifyAssetUrl({ key, signature, expiresAt, now: Math.floor(Date.now() / 1000) });
  if (verdict === "expired") return apiError("expired", "That file link has expired.");
  if (verdict !== "ok") return apiError("forbidden", "That file link is not valid.", 403);
  const bytes = await assetStorage().store.get(key);
  if (!bytes) return apiError("not_found", "That file was not found.", 404);
  const mime = mimeForStoredKey(key);
  return new Response(Buffer.from(bytes), {
    headers: {
      "content-type": mime,
      "cache-control": "private, max-age=60",
      "x-content-type-options": "nosniff",
    },
  });
}
