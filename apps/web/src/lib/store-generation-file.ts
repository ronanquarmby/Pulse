export type StoredMedia = { role: "image" | "clip"; key: string };

export async function storeGenerationFile(brandId: string, file: File, kind: "image" | "clip") {
  const form = new FormData();
  form.set("brandId", brandId);
  form.set("kind", kind);
  form.set("file", file);
  const response = await fetch("/api/generations/media", { method: "POST", body: form });
  const payload = (await response.json().catch(() => null)) as { key?: string; error?: { message?: string } } | null;
  if (!response.ok || !payload?.key) throw new Error(payload?.error?.message ?? "The file was not stored.");
  return payload.key;
}

export async function storeGenerationFiles(brandId: string, files: { role: "image" | "clip"; file: File }[]) {
  if (files.length === 0) return [];
  if (!brandId) throw new Error("Save a brand before a file can be stored.");
  const stored: StoredMedia[] = [];
  for (const item of files) stored.push({ role: item.role, key: await storeGenerationFile(brandId, item.file, item.role) });
  return stored;
}
