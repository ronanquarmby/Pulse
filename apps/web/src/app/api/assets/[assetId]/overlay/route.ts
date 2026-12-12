import { overlaySaveSchema } from "@pulse/db/assets";
import type { OverlaySpec } from "@pulse/creative/overlay";

import { assetStorage, exportOverlay, uploadKey } from "@/lib/asset-store";
import { apiError, databaseError, requireSession } from "@/lib/content-http";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ assetId: string }> };

export async function POST(request: Request, context: RouteContext) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const parsed = overlaySaveSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("validation", "That overlay is not valid.");
  const { assetId } = await context.params;
  const asset = await session.supabase
    .from("assets")
    .select("id, brand_id, storage_key, mime_type")
    .eq("id", assetId)
    .maybeSingle();
  if (asset.error) return databaseError(asset.error);
  if (!asset.data?.storage_key) return apiError("asset_not_ready", "The image is not ready.");
  const brand = await session.supabase.from("brands").select("id, organization_id").eq("id", asset.data.brand_id).maybeSingle();
  if (brand.error) return databaseError(brand.error);
  if (!brand.data) return apiError("not_found", "That record was not found.", 404);
  const storage = assetStorage();
  const base = await storage.store.get(asset.data.storage_key);
  if (!base) return apiError("not_found", "That image file was not found.", 404);
  const spec: OverlaySpec = {
    aspect: parsed.data.aspect,
    title: parsed.data.title,
    footer: parsed.data.footer,
    outline: parsed.data.outline,
    shadow: parsed.data.shadow,
    margin: parsed.data.margin,
    scale: parsed.data.scale,
    offsetX: parsed.data.offsetX,
    offsetY: parsed.data.offsetY,
    format: parsed.data.format,
  };
  let rendered: Awaited<ReturnType<typeof exportOverlay>>;
  try {
    rendered = await exportOverlay(base, spec);
  } catch (error) {
    return databaseError({ message: error instanceof Error ? error.message : "validation" });
  }
  const exportKey = uploadKey(brand.data.organization_id, brand.data.id, rendered.sha256, rendered.mime);
  try {
    await storage.store.put(exportKey, rendered.bytes, rendered.mime);
  } catch {
    return apiError("storage_unavailable", "The image could not be stored.");
  }
  const saved = await session.supabase.rpc("save_asset_overlay", {
    p_asset_id: assetId,
    p_overlay: spec,
    p_export_key: exportKey,
    p_export_mime: rendered.mime,
    p_export_sha: rendered.sha256,
    p_rights: true,
  });
  if (saved.error) return databaseError(saved.error);
  const signed = await storage.store.signedGet(exportKey);
  const body = saved.data as { title?: string; footer?: string; overlayRevision?: number };
  return Response.json({
    ...body,
    title: body.title ?? spec.title,
    footer: body.footer ?? spec.footer,
    previewUrl: signed.url,
    previewExpiresAt: signed.expiresAt,
  });
}
