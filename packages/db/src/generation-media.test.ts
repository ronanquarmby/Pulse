import { describe, expect, it } from "vitest";

import { generationRequestSchema } from "./generation";

const brandId = "00000000-0000-4000-8000-0000000000b1";

describe("generation settings media", () => {
  it("accepts stored picture and clip keys and rejects a foreign field", () => {
    const parsed = generationRequestSchema.parse({
      brandId,
      kind: "video",
      prompt: "A person walks through a doorway",
      requestKey: "request-key-1",
      modelId: "kling-2-6-motion-control",
      settings: {
        workflow: "Motion control",
        media: [{ role: "clip", key: "org/00000000-0000-4000-8000-0000000000a1/brand/00000000-0000-4000-8000-0000000000b1/gen-abc.mp4" }],
      },
    });
    expect(parsed.settings?.media?.[0]?.role).toBe("clip");
    const rejected = generationRequestSchema.safeParse({
      brandId,
      kind: "image",
      prompt: "A product on a table",
      requestKey: "request-key-2",
      settings: { imageUrl: "https://example.test/secret.png" },
    });
    expect(rejected.success).toBe(false);
  });
});
