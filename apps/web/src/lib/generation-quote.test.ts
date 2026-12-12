import { describe, expect, it } from "vitest";

import { quoteGeneration } from "./generation-quote";

describe("quoteGeneration", () => {
  it("reserves the marked-up image quote for the selected options", () => {
    expect(quoteGeneration("soul-standard", { resolution: "1080p", batch: 2 })).toEqual({
      status: "ready",
      credits: 45,
      usd: 0.45,
    });
  });

  it("reserves the video quote for the selected length and refuses an unlisted model", () => {
    expect(
      quoteGeneration("seedance-2-5", { workflow: "Text to video", resolution: "720p", durationSeconds: 5 }),
    ).toMatchObject({ status: "ready", credits: 159 });
    expect(quoteGeneration("cinema-studio-4", { workflow: "Text to video", resolution: "720p", durationSeconds: 5 })).toEqual({
      status: "ready",
      credits: 278,
      usd: 2.78,
    });
    expect(quoteGeneration("ads-studio", { resolution: "2k", quality: "high", batch: 1 })).toEqual({
      status: "ready",
      credits: 87,
      usd: 0.87,
    });
    expect(quoteGeneration("marketing-studio-image", { resolution: "4k", quality: "max", batch: 1 })).toEqual({
      status: "ready",
      credits: 87,
      usd: 0.87,
    });
    expect(quoteGeneration("soul-cinema", { resolution: "1080p", batch: 4 })).toEqual({
      status: "ready",
      credits: 5,
      usd: 0.05,
    });
    expect(quoteGeneration("soul-id", { batch: 1 })).toEqual({ status: "ready", credits: 300, usd: 3 });
    expect(quoteGeneration("recraft-v4-1-utility-pro", { resolution: "2k", batch: 1 })).toEqual({
      status: "ready",
      credits: 26,
      usd: 0.26,
    });
    expect(
      quoteGeneration("ltx-2-5", { workflow: "Text to video", quality: "Fast", resolution: "4k", durationSeconds: 10 }),
    ).toEqual({ status: "ready", credits: 360, usd: 3.6 });
    expect(
      quoteGeneration("minimax-h3", { workflow: "Text to video", quality: "Highspeed", resolution: "768p", durationSeconds: 5 }),
    ).toEqual({ status: "ready", credits: 36, usd: 0.36 });
  });
});