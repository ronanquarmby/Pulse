import { uploadKey, acceptUpload, assetStorage } from "@/lib/asset-store";
import { apiError, databaseError, requireSession } from "@/lib/content-http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const brandId = new URL(request.url).searchParams.get("brandId");
  if (!brandId) return apiError("validation", "Choose a brand.");
  const { data, error } = await session.supabase
    .from("assets")
    .select("id, origin, mime_type, width, height, rights_confirmed, overlay, prompt, state, storage_key, export_key")
    .eq("brand_id", brandId)
    .order("created_at", { ascending: false })
    .limit(24);
  if (error) return databaseError(error);
  const storage = assetStorage();
  const assets = [];
  for (const asset of data ?? []) {
    const key = asset.export_key || asset.storage_key;
    const signed = key ? await storage.store.signedGet(key).catch(() => null) : null;
    assets.push({
      id: asset.id,
      origin: asset.origin,
      mimeType: asset.mime_type,
      width: asset.width,
      height: asset.height,
      rightsConfirmed: asset.rights_confirmed,
      overlay: asset.overlay,
      prompt: asset.prompt,
      state: asset.state,
      previewUrl: signed?.url ?? null,
      previewExpiresAt: signed?.expiresAt ?? null,
    });
  }
  return Response.json({ assets, storage: storage.status });
}

export async function POST(request: Request) {
  const session = await requireSession();
  if ("error" in session) return session.error;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const brandId = form?.get("brandId");
  const rights = form?.get("rightsConfirmed") === "true";
  if (!(file instanceof File) || typeof brandId !== "string") return apiError("validation", "Choose a JPEG, PNG, or WebP image.");
  if (!rights) return apiError("rights_required", "Confirm that you have the right to use this image.");
  const brand = await session.supabase.from("brands").select("id, organization_id").eq("id", brandId).maybeSingle();
  if (brand.error) return databaseError(brand.error);
  if (!brand.data) return apiError("not_found", "That record was not found.", 404);
  let accepted: Awaited<ReturnType<typeof acceptUpload>>;
  try {
    accepted = await acceptUpload(new Uint8Array(await file.arrayBuffer()), file.name || "upload.png");
  } catch (error) {
    const message = error instanceof Error ? error.message : "invalid_image";
    return databaseError({ message });
  }
  const storageKey = uploadKey(brand.data.organization_id, brand.data.id, accepted.sha256, accepted.mime);
  const storage = assetStorage();
  try {
    await storage.store.put(storageKey, accepted.bytes, accepted.mime);
  } catch {
    return apiError("storage_unavailable", "The image could not be stored.");
  }
  const registered = await session.supabase.rpc("register_asset", {
    p_brand_id: brand.data.id,
    p_storage_key: storageKey,
    p_mime: accepted.mime,
    p_width: accepted.width,
    p_height: accepted.height,
    p_sha256: accepted.sha256,
    p_byte_size: accepted.bytes.byteLength,
    p_rights: true,
  });
  if (registered.error) return databaseError(registered.error);
  const signed = await storage.store.signedGet(storageKey);
  return Response.json({ ...(registered.data as object), previewUrl: signed.url, previewExpiresAt: signed.expiresAt }, { status: 201 });
}
