import { extensionMatches, isSafeObjectKey, sniffImage } from "./images";

export const MAX_GENERATION_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_GENERATION_CLIP_BYTES = 200 * 1024 * 1024;
export const MIN_CLIP_SECONDS = 2;
export const MAX_CLIP_SECONDS = 30;

export type GenerationImage = {
  kind: "image";
  mime: "image/png" | "image/jpeg" | "image/webp";
  ext: "png" | "jpg" | "webp";
};

export type GenerationClip = {
  kind: "clip";
  mime: "video/mp4" | "video/quicktime" | "video/webm";
  ext: "mp4" | "mov" | "webm";
  seconds: number;
};

export function inspectGenerationImage(bytes: Uint8Array, filename: string): GenerationImage {
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_GENERATION_IMAGE_BYTES) throw new Error("file_too_large");
  const mime = sniffImage(bytes);
  if (!mime) throw new Error("invalid_image");
  if (!extensionMatches(filename, mime)) throw new Error("mime_mismatch");
  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  return { kind: "image", mime, ext };
}

export function inspectGenerationClip(bytes: Uint8Array, filename: string): GenerationClip {
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_GENERATION_CLIP_BYTES) throw new Error("file_too_large");
  const lower = filename.toLowerCase();
  const webm = bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  const iso = looksLikeIsoBmff(bytes);
  if (webm && lower.endsWith(".webm")) {
    throw new Error("clip_length_unreadable");
  }
  if (iso && (lower.endsWith(".mp4") || lower.endsWith(".m4v"))) {
    return finishClip(bytes, "video/mp4", "mp4");
  }
  if (iso && lower.endsWith(".mov")) {
    return finishClip(bytes, "video/quicktime", "mov");
  }
  if (webm || iso) throw new Error("mime_mismatch");
  throw new Error("invalid_clip");
}

export function generationObjectKey(organizationId: string, brandId: string, sha256: string, extension: string) {
  return `org/${organizationId}/brand/${brandId}/gen-${sha256}.${extension}`;
}

export function mediaKeyBelongsToBrand(key: string, organizationId: string, brandId: string) {
  if (!isSafeObjectKey(key)) return false;
  const prefix = `org/${organizationId}/brand/${brandId}/gen-`.toLowerCase();
  return key.toLowerCase().startsWith(prefix);
}

export function mimeForStoredKey(key: string) {
  const lower = key.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  if (lower.endsWith(".mp4")) return "video/mp4";
  if (lower.endsWith(".webm")) return "video/webm";
  if (lower.endsWith(".mov")) return "video/quicktime";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

function finishClip(bytes: Uint8Array, mime: GenerationClip["mime"], ext: GenerationClip["ext"]): GenerationClip {
  const seconds = mp4DurationSeconds(bytes);
  if (seconds === null || !Number.isFinite(seconds)) throw new Error("clip_length_unreadable");
  if (seconds < MIN_CLIP_SECONDS || seconds > MAX_CLIP_SECONDS) throw new Error("clip_length");
  return { kind: "clip", mime, ext, seconds };
}

function looksLikeIsoBmff(bytes: Uint8Array) {
  const end = Math.min(bytes.length, 64);
  for (let index = 0; index < end - 3; index += 1) {
    if (bytes[index] === 0x66 && bytes[index + 1] === 0x74 && bytes[index + 2] === 0x79 && bytes[index + 3] === 0x70) return true;
  }
  return false;
}

export function mp4DurationSeconds(bytes: Uint8Array) {
  for (let index = 0; index < bytes.length - 40; index += 1) {
    if (bytes[index] !== 0x6d || bytes[index + 1] !== 0x76 || bytes[index + 2] !== 0x68 || bytes[index + 3] !== 0x64) continue;
    const version = bytes[index + 4] ?? 0;
    if (version === 0) {
      const timescale = readU32(bytes, index + 16);
      const duration = readU32(bytes, index + 20);
      if (timescale > 0) return duration / timescale;
    }
    if (version === 1) {
      const timescale = readU32(bytes, index + 28);
      const high = readU32(bytes, index + 32);
      const low = readU32(bytes, index + 36);
      if (timescale > 0) return (high * 2 ** 32 + low) / timescale;
    }
  }
  return null;
}

function readU32(bytes: Uint8Array, offset: number) {
  return ((bytes[offset] ?? 0) << 24) | ((bytes[offset + 1] ?? 0) << 16) | ((bytes[offset + 2] ?? 0) << 8) | (bytes[offset + 3] ?? 0);
}
