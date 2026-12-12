import "server-only";

import { createHash, randomBytes } from "node:crypto";
import path from "node:path";

import { extensionForMime, objectKey, preflightImage, verifyMedia } from "@pulse/creative/images";
import type { OverlaySpec } from "@pulse/creative/overlay";
import { decodeImage, renderOverlay } from "@pulse/creative/render";
import { createObjectStore, publicStorageStatus } from "@pulse/creative/storage";

const signingSecret = process.env.ASSET_SIGNING_SECRET || randomBytes(32).toString("hex");

export function assetSigningSecret() {
  return signingSecret;
}

export function assetStorage() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3107";
  const root = process.env.PULSE_LOCAL_ASSET_DIR || path.join(process.cwd(), ".data", "assets");
  return {
    ...createObjectStore(process.env, { root, baseUrl, secret: signingSecret }),
    status: publicStorageStatus(process.env),
  };
}

export function verifyAssetUrl(input: { key: string; expiresAt: number; signature: string; now: number }) {
  return verifyMedia({ ...input, secret: signingSecret });
}

export async function acceptUpload(bytes: Uint8Array, filename: string) {
  const checked = preflightImage(bytes, filename);
  const decoded = await decodeImage(bytes, checked.declared);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  return { ...checked, ...decoded, sha256, bytes };
}

export function uploadKey(organizationId: string, brandId: string, sha256: string, mime: "image/png" | "image/jpeg" | "image/webp") {
  return objectKey(organizationId, brandId, sha256, extensionForMime(mime));
}

export async function exportOverlay(base: Uint8Array, spec: OverlaySpec) {
  const bytes = await renderOverlay(base, spec);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  return { bytes, sha256, mime: spec.format === "jpeg" ? "image/jpeg" as const : "image/png" as const };
}
