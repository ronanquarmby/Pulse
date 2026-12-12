import { assetStorage } from "@/lib/asset-store";
import { createSupabaseServer } from "@/lib/supabase/server";

import { AssetLibrary } from "./asset-library";

type LibraryAsset = {
  id: string;
  origin: string;
  width: number | null;
  height: number | null;
  prompt: string | null;
  previewUrl: string | null;
  title: string;
  footer: string;
};

export async function loadAccountLibrary(brandId: string) {
  const supabase = await createSupabaseServer();
  const assets = await supabase
    .from("assets")
    .select("id, origin, width, height, prompt, overlay, storage_key, export_key")
    .eq("brand_id", brandId)
    .order("created_at", { ascending: false })
    .limit(24);
  const status = assetStorage().status;
  if (assets.error) return { ready: false, storageMode: status.mode, assets: [] as LibraryAsset[] };
  const storage = assetStorage();
  const mapped: LibraryAsset[] = [];
  for (const asset of assets.data ?? []) {
    const key = asset.export_key || asset.storage_key;
    const signed = key ? await storage.store.signedGet(key).catch(() => null) : null;
    const overlay = asset.overlay as { title?: string; footer?: string } | null;
    mapped.push({
      id: asset.id,
      origin: asset.origin,
      width: asset.width,
      height: asset.height,
      prompt: asset.prompt,
      previewUrl: signed?.url ?? null,
      title: overlay?.title ?? "",
      footer: overlay?.footer ?? "",
    });
  }
  return { ready: true, storageMode: status.mode, assets: mapped };
}

export async function AccountLibraryPage() {
  const supabase = await createSupabaseServer();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return <p className="pulse-prose">Sign in before opening the library.</p>;
  const brand = await supabase.from("brands").select("id").limit(1).maybeSingle();
  if (brand.error) return <p className="pulse-prose">Library storage is not available until the reviewed database migration is applied.</p>;
  if (!brand.data) return <p className="pulse-prose">Save a brand before uploading images.</p>;
  const library = await loadAccountLibrary(brand.data.id);
  return <AssetLibrary brandId={brand.data.id} {...library} />;
}
