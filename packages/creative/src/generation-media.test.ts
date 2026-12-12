import { describe, expect, it } from "vitest";

import { MAX_IMAGE_BYTES } from "./images";
import {
  MAX_GENERATION_CLIP_BYTES,
  MAX_GENERATION_IMAGE_BYTES,
  generationObjectKey,
  inspectGenerationClip,
  inspectGenerationImage,
  mediaKeyBelongsToBrand,
  mimeForStoredKey,
} from "./generation-media";

const org = "00000000-0000-4000-8000-0000000000a1";
const brand = "00000000-0000-4000-8000-0000000000b1";
const other = "00000000-0000-4000-8000-0000000000c1";

describe("generation media", () => {
  it("keeps the library image limit at 8 MB and accepts a character picture up to 10 MB", () => {
    expect(MAX_IMAGE_BYTES).toBe(8 * 1024 * 1024);
    expect(MAX_GENERATION_IMAGE_BYTES).toBe(10 * 1024 * 1024);
    expect(MAX_GENERATION_CLIP_BYTES).toBe(200 * 1024 * 1024);
    const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]);
    expect(inspectGenerationImage(jpeg, "photo.JPG")).toEqual({ kind: "image", mime: "image/jpeg", ext: "jpg" });
    expect(() => inspectGenerationImage(jpeg, "photo.png")).toThrow("mime_mismatch");
    expect(() => inspectGenerationImage(new Uint8Array(MAX_GENERATION_IMAGE_BYTES + 1), "photo.jpg")).toThrow("file_too_large");
  });

  it("accepts an MP4 between 2 and 30 seconds and rejects the rest", () => {
    expect(inspectGenerationClip(mp4(5), "clip.mp4").seconds).toBe(5);
    expect(inspectGenerationClip(mp4(30), "take.mov").mime).toBe("video/quicktime");
    expect(() => inspectGenerationClip(mp4(1), "clip.mp4")).toThrow("clip_length");
    expect(() => inspectGenerationClip(mp4(31), "clip.mp4")).toThrow("clip_length");
    expect(() => inspectGenerationClip(mp4(5), "clip.webm")).toThrow("mime_mismatch");
    expect(() => inspectGenerationClip(Uint8Array.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0]), "clip.webm")).toThrow("clip_length_unreadable");
    expect(() => inspectGenerationClip(Uint8Array.from([1, 2, 3, 4]), "clip.mp4")).toThrow("invalid_clip");
  });

  it("binds a generation key to one organization and brand", () => {
    const key = generationObjectKey(org, brand, "abc123", "mp4");
    expect(mediaKeyBelongsToBrand(key, org, brand)).toBe(true);
    expect(mediaKeyBelongsToBrand(key, other, brand)).toBe(false);
    expect(mediaKeyBelongsToBrand(key, org, other)).toBe(false);
    expect(mediaKeyBelongsToBrand(`org/${org}/brand/${brand}/abc123.png`, org, brand)).toBe(false);
    expect(mediaKeyBelongsToBrand(`org/${org}/brand/${brand}/../secret.mp4`, org, brand)).toBe(false);
    expect(mimeForStoredKey(key)).toBe("video/mp4");
    expect(mimeForStoredKey(key.replace(".mp4", ".jpg"))).toBe("image/jpeg");
  });
});

function mp4(seconds: number) {
  const bytes = new Uint8Array(80);
  bytes.set([0x66, 0x74, 0x79, 0x70], 4);
  const offset = 32;
  bytes.set([0x6d, 0x76, 0x68, 0x64], offset);
  const timescale = 1000;
  writeU32(bytes, offset + 16, timescale);
  writeU32(bytes, offset + 20, seconds * timescale);
  return bytes;
}

function writeU32(bytes: Uint8Array, offset: number, value: number) {
  bytes[offset] = (value >>> 24) & 255;
  bytes[offset + 1] = (value >>> 16) & 255;
  bytes[offset + 2] = (value >>> 8) & 255;
  bytes[offset + 3] = value & 255;
}
