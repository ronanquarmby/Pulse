import { createHmac, timingSafeEqual } from "node:crypto";

export const MEDIA_URL_TTL_SECONDS = 900;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_IMAGE_EDGE = 8192;
export const MAX_IMAGE_PIXELS = 16_000_000;

const KEY_PATTERN = /^org\/[0-9a-f-]{36}\/brand\/[0-9a-f-]{36}\/[a-z0-9._-]+$/i;

export type ImageMime = "image/png" | "image/jpeg" | "image/webp";

export type InspectedImage = {
  mime: ImageMime;
  width: number;
  height: number;
};

export function sniffImage(bytes: Uint8Array): ImageMime | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return "image/png";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 12 &&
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

export function extensionForMime(mime: ImageMime) {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}

export function extensionMatches(filename: string, mime: ImageMime) {
  const lower = filename.toLowerCase();
  if (mime === "image/png") return lower.endsWith(".png");
  if (mime === "image/webp") return lower.endsWith(".webp");
  return lower.endsWith(".jpg") || lower.endsWith(".jpeg");
}

function readU32(bytes: Uint8Array, offset: number) {
  return ((bytes[offset] ?? 0) << 24) | ((bytes[offset + 1] ?? 0) << 16) | ((bytes[offset + 2] ?? 0) << 8) | (bytes[offset + 3] ?? 0);
}

function declaredSize(bytes: Uint8Array, mime: ImageMime) {
  if (mime === "image/png") {
    if (bytes.length < 24) return null;
    return { width: readU32(bytes, 16), height: readU32(bytes, 20) };
  }
  if (mime === "image/webp" && bytes.length >= 30 && bytes[12] === 0x56 && bytes[13] === 0x50 && bytes[14] === 0x38 && bytes[15] === 0x58) {
    const width = 1 + (bytes[24] ?? 0) + ((bytes[25] ?? 0) << 8) + ((bytes[26] ?? 0) << 16);
    const height = 1 + (bytes[27] ?? 0) + ((bytes[28] ?? 0) << 8) + ((bytes[29] ?? 0) << 16);
    return { width, height };
  }
  if (mime === "image/jpeg") {
    let offset = 2;
    while (offset + 8 < bytes.length) {
      if (bytes[offset] !== 0xff) return null;
      const marker = bytes[offset + 1] ?? 0;
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        const height = ((bytes[offset + 5] ?? 0) << 8) | (bytes[offset + 6] ?? 0);
        const width = ((bytes[offset + 7] ?? 0) << 8) | (bytes[offset + 8] ?? 0);
        return { width, height };
      }
      const length = ((bytes[offset + 2] ?? 0) << 8) | (bytes[offset + 3] ?? 0);
      if (length < 2) return null;
      offset += 2 + length;
    }
  }
  return null;
}

export function preflightImage(bytes: Uint8Array, filename: string) {
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) {
    throw new Error("file_too_large");
  }
  const mime = sniffImage(bytes);
  if (!mime) throw new Error("invalid_image");
  if (!extensionMatches(filename, mime)) throw new Error("mime_mismatch");
  const declared = declaredSize(bytes, mime);
  if (declared && (declared.width < 1 || declared.height < 1)) throw new Error("invalid_image");
  if (
    declared &&
    (declared.width > MAX_IMAGE_EDGE || declared.height > MAX_IMAGE_EDGE || declared.width * declared.height > MAX_IMAGE_PIXELS)
  ) {
    throw new Error("image_too_large");
  }
  return { mime, declared };
}

export function assertDecodedSize(declared: InspectedImage, decoded: { width?: number; height?: number }) {
  if (decoded.width !== declared.width || decoded.height !== declared.height) {
    throw new Error("invalid_image");
  }
}

export function objectKey(organizationId: string, brandId: string, sha256: string, extension: string) {
  return `org/${organizationId}/brand/${brandId}/${sha256}.${extension}`;
}

export function isSafeObjectKey(key: string) {
  return KEY_PATTERN.test(key) && !key.includes("..");
}

export function signMedia(key: string, expiresAt: number, secret: string) {
  return createHmac("sha256", secret).update(`${key}\n${expiresAt}`).digest("hex");
}

export function verifyMedia(input: { key: string; expiresAt: number; signature: string; secret: string; now: number }) {
  if (!isSafeObjectKey(input.key) || !Number.isFinite(input.expiresAt)) return "invalid" as const;
  if (input.now > input.expiresAt) return "expired" as const;
  const expected = signMedia(input.key, input.expiresAt, input.secret);
  const left = Buffer.from(expected);
  const right = Buffer.from(input.signature);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return "invalid" as const;
  return "ok" as const;
}

export function signedMediaUrl(baseUrl: string, key: string, expiresAt: number, secret: string) {
  const signature = signMedia(key, expiresAt, secret);
  const url = new URL("/api/media/signed", baseUrl);
  url.searchParams.set("key", key);
  url.searchParams.set("exp", String(expiresAt));
  url.searchParams.set("sig", signature);
  return url.toString();
}
