import { describe, expect, it } from "vitest";

import { studioModels } from "./models";
import { imageCreditQuote } from "./image-price";

describe("imageCreditQuote", () => {
  it("prices a still from the resolution, quality, and batch", () => {
    expect(imageCreditQuote({ modelId: "soul-standard", resolution: "720p", quality: "", batch: 1 })).toEqual({
      status: "ready",
      credits: 12,
    });
    expect(imageCreditQuote({ modelId: "soul-standard", resolution: "1080p", quality: "", batch: 4 })).toEqual({
      status: "ready",
      credits: 90,
    });
    expect(imageCreditQuote({ modelId: "grok-image-2", resolution: "2k", quality: "medium", batch: 1 })).toEqual({
      status: "ready",
      credits: 10,
    });
    expect(imageCreditQuote({ modelId: "chatgpt-image", resolution: "", quality: "", batch: 1 })).toEqual({
      status: "ready",
      credits: 11,
    });
    expect(imageCreditQuote({ modelId: "qwen-image-3", resolution: "1k", quality: "", batch: 1 })).toEqual({
      status: "ready",
      credits: 5,
    });
  });

  it("holds the token and training models at the high published figure", () => {
    expect(imageCreditQuote({ modelId: "soul-cinema", resolution: "720p", quality: "", batch: 1 })).toEqual({
      status: "ready",
      credits: 1,
    });
    expect(imageCreditQuote({ modelId: "soul-cinema", resolution: "1080p", quality: "", batch: 1 })).toEqual({
      status: "ready",
      credits: 2,
    });
    expect(imageCreditQuote({ modelId: "soul-id", resolution: "", quality: "", batch: 1 })).toEqual({
      status: "ready",
      credits: 300,
    });
    expect(imageCreditQuote({ modelId: "marketing-studio-image", resolution: "1k", quality: "low", batch: 1 })).toEqual({
      status: "ready",
      credits: 87,
    });
    expect(imageCreditQuote({ modelId: "ads-studio", resolution: "2k", quality: "high", batch: 2 })).toEqual({
      status: "ready",
      credits: 174,
    });
    expect(imageCreditQuote({ modelId: "recraft-v4-1-utility-pro", resolution: "2k", quality: "", batch: 1 })).toEqual({
      status: "ready",
      credits: 26,
    });
  });

  it("covers every image and character model with a ready quote", () => {
    const imageModels = studioModels.filter((item) => item.kind === "image" || item.kind === "character");
    for (const item of imageModels) {
      const quote = imageCreditQuote({
        modelId: item.id,
        resolution: item.id === "grok-image-2" || item.id === "qwen-image-3" ? "1k" : "720p",
        quality: item.id === "grok-image-2" ? "low" : "high",
        batch: 1,
      });
      expect(quote.status, item.id).toBe("ready");
    }
  });
});