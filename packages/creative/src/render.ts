import sharp from "sharp";

import { assertDecodedSize } from "./images";
import { EXPORT_SIZES, overlaySvg, type OverlaySpec } from "./overlay";

export async function decodeImage(bytes: Uint8Array, declared: { width: number; height: number } | null) {
  let decoded: sharp.Metadata;
  try {
    decoded = await sharp(bytes, { limitInputPixels: 16_000_000, animated: false }).metadata();
  } catch {
    throw new Error("invalid_image");
  }
  if (!decoded.width || !decoded.height) throw new Error("invalid_image");
  if (decoded.width > 8192 || decoded.height > 8192 || decoded.width * decoded.height > 16_000_000) {
    throw new Error("image_too_large");
  }
  if (declared) assertDecodedSize({ mime: "image/png", width: declared.width, height: declared.height }, decoded);
  return { width: decoded.width, height: decoded.height };
}

export async function renderOverlay(base: Uint8Array, spec: OverlaySpec) {
  const size = EXPORT_SIZES[spec.aspect];
  const source = sharp(base, { limitInputPixels: 16_000_000, animated: false });
  const meta = await source.metadata();
  const width = meta.width ?? 1;
  const height = meta.height ?? 1;
  const cover = Math.max(size.width / width, size.height / height) * spec.scale;
  const resizedW = Math.max(size.width, Math.round(width * cover));
  const resizedH = Math.max(size.height, Math.round(height * cover));
  const left = clamp(Math.round((resizedW - size.width) / 2 - spec.offsetX), 0, resizedW - size.width);
  const top = clamp(Math.round((resizedH - size.height) / 2 - spec.offsetY), 0, resizedH - size.height);
  const fitted = await sharp(base, { limitInputPixels: 16_000_000, animated: false })
    .resize(resizedW, resizedH, { fit: "fill" })
    .extract({ left, top, width: size.width, height: size.height })
    .png()
    .toBuffer();
  const image = sharp(fitted).composite([{ input: Buffer.from(overlaySvg(spec)) }]);
  const output = spec.format === "jpeg" ? await image.jpeg({ quality: 90 }).toBuffer() : await image.png().toBuffer();
  return new Uint8Array(output);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
