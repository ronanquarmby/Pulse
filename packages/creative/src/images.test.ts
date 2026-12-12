import { describe, expect, it } from "vitest";

import { preflightImage, signMedia, verifyMedia } from "./images";
import { overlaySvg } from "./overlay";

const png = Uint8Array.from(Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
));

function bombPng() {
  const bytes = new Uint8Array(32);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  bytes[16] = 0x00;
  bytes[17] = 0x01;
  bytes[18] = 0x86;
  bytes[19] = 0xa0;
  bytes[20] = 0x00;
  bytes[21] = 0x01;
  bytes[22] = 0x86;
  bytes[23] = 0xa0;
  return bytes;
}

describe("image inspection and signed urls", () => {
  it("rejects a mismatched extension, a non-image, and a huge declared canvas", () => {
    expect(() => preflightImage(png, "photo.jpg")).toThrow("mime_mismatch");
    expect(() => preflightImage(Uint8Array.from([0x3c, 0x68, 0x74, 0x6d, 0x6c]), "evil.png")).toThrow("invalid_image");
    expect(() => preflightImage(bombPng(), "huge.png")).toThrow("image_too_large");
    expect(() => preflightImage(new Uint8Array(9 * 1024 * 1024), "big.png")).toThrow("file_too_large");
  });

  it("expires a signature and refuses another tenant key", () => {
    const key = "org/00000000-0000-4000-8000-0000000000a1/brand/00000000-0000-4000-8000-0000000000b1/abc.png";
    const other = "org/00000000-0000-4000-8000-0000000000a2/brand/00000000-0000-4000-8000-0000000000b2/abc.png";
    const signature = signMedia(key, 1_000, "test-secret");
    expect(verifyMedia({ key, expiresAt: 1_000, signature, secret: "test-secret", now: 1_000 })).toBe("ok");
    expect(verifyMedia({ key, expiresAt: 1_000, signature, secret: "test-secret", now: 1_001 })).toBe("expired");
    expect(verifyMedia({ key: other, expiresAt: 1_000, signature, secret: "test-secret", now: 900 })).toBe("invalid");
    expect(signature).not.toContain("test-secret");
  });
});

describe("overlay text", () => {
  it("keeps exact text, escapes markup, and uses the fallback font", () => {
    const svg = overlaySvg({
      aspect: "4:5",
      title: "Café & <summer> ✨",
      footer: "Footer",
      outline: true,
      shadow: true,
      margin: 64,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      format: "png",
    });
    expect(svg).toContain("Café &amp; &lt;summer&gt; ✨");
    expect(svg).toContain("Footer");
    expect(svg).toContain("DejaVu Sans");
    expect(svg).toContain('fill="#ffffff"');
    expect(svg).toContain('width="1080" height="1350"');
  });

  it("refuses overlay text that cannot fit without changing the words", () => {
    const words = Array.from({ length: 40 }, () => "word").join(" ");
    expect(() =>
      overlaySvg({
        aspect: "1:1",
        title: words,
        footer: "",
        outline: false,
        shadow: false,
        margin: 48,
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        format: "png",
      }),
    ).toThrow("overlay_too_long");
  });
});
