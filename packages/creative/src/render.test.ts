import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { preflightImage } from "./images";
import { renderOverlay } from "./render";

const png = Uint8Array.from(Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
));

const spec = {
  aspect: "4:5" as const,
  title: "Summer hours",
  footer: "Visit the shop",
  outline: true,
  shadow: false,
  margin: 64,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  format: "png" as const,
};

function pngSize(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

describe("overlay export", () => {
  it("exports an exact 1080x1350 png and the same bytes twice", async () => {
    const first = await renderOverlay(png, spec);
    const second = await renderOverlay(png, spec);
    expect(pngSize(first)).toEqual({ width: 1080, height: 1350 });
    expect(Buffer.from(first).equals(Buffer.from(second))).toBe(true);
  });

  it("exports an exact 1080x1080 jpeg", async () => {
    const output = await renderOverlay(png, { ...spec, aspect: "1:1", format: "jpeg" });
    expect(output[0]).toBe(0xff);
    expect(output[1]).toBe(0xd8);
    const meta = await sharp(output).metadata();
    expect(meta.width).toBe(1080);
    expect(meta.height).toBe(1080);
    expect(meta.format).toBe("jpeg");
  });

  it("decodes a real webp after the header check", async () => {
    const webp = new Uint8Array(await sharp(png).webp().toBuffer());
    const checked = preflightImage(webp, "sample.webp");
    expect(checked.mime).toBe("image/webp");
    const meta = await sharp(webp).metadata();
    expect(meta.width).toBe(1);
    expect(meta.height).toBe(1);
  });
});
