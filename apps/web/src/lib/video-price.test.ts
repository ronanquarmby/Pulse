import { describe, expect, it } from "vitest";

import { studioModels } from "./models";
import { videoCreditQuote } from "./video-price";

const seedance = { min: 4, max: 30 };

describe("videoCreditQuote", () => {
  it("prices Seedance 2.5 from the resolution and length, rounded up after markup", () => {
    expect(
      videoCreditQuote({
        modelId: "seedance-2-5",
        workflow: "Text to video",
        resolution: "720p",
        durationSeconds: 5,
        durationRange: seedance,
        clipSeconds: null,
      }),
    ).toEqual({ status: "ready", credits: 265 });
    expect(
      videoCreditQuote({
        modelId: "seedance-2-5",
        workflow: "Image to video",
        resolution: "480p",
        durationSeconds: 4,
        durationRange: seedance,
        clipSeconds: null,
      }),
    ).toEqual({ status: "ready", credits: 95 });
    expect(
      videoCreditQuote({
        modelId: "seedance-2-5",
        workflow: "Text to video",
        resolution: "1080p",
        durationSeconds: 5,
        durationRange: seedance,
        clipSeconds: null,
      }),
    ).toEqual({ status: "ready", credits: 652 });
  });

  it("prices Seedance 2.0 4k from the published per-second rate", () => {
    expect(
      videoCreditQuote({
        modelId: "seedance-2",
        workflow: "Text to video",
        resolution: "4k",
        durationSeconds: 4,
        durationRange: { min: 4, max: 15 },
        clipSeconds: null,
      }),
    ).toEqual({ status: "ready", credits: 713 });
  });

  it("rounds a Genjutsu source clip up to the next whole second", () => {
    expect(
      videoCreditQuote({
        modelId: "genjutsu",
        workflow: "Motion transfer",
        resolution: "480p",
        durationSeconds: null,
        durationRange: null,
        clipSeconds: 8.1,
      }),
    ).toEqual({ status: "ready", credits: 278 });
    expect(
      videoCreditQuote({
        modelId: "genjutsu",
        workflow: "Restyle",
        resolution: "720p",
        durationSeconds: null,
        durationRange: null,
        clipSeconds: 8.1,
      }),
    ).toEqual({ status: "ready", credits: 1226 });
  });

  it("prices Wan, Kling, and Hailuo from the published option", () => {
    expect(
      videoCreditQuote({
        modelId: "wan-2-7",
        workflow: "Text to video",
        resolution: "720p",
        durationSeconds: 5,
        durationRange: { min: 2, max: 15 },
        clipSeconds: null,
      }),
    ).toEqual({ status: "ready", credits: 75 });
    expect(
      videoCreditQuote({
        modelId: "kling-3",
        workflow: "Text to video",
        resolution: "720p",
        durationSeconds: 5,
        durationRange: { min: 3, max: 15 },
        clipSeconds: null,
        audio: true,
      }),
    ).toEqual({ status: "ready", credits: 108 });
    expect(
      videoCreditQuote({
        modelId: "kling-3",
        workflow: "Text to video",
        resolution: "720p",
        durationSeconds: 5,
        durationRange: { min: 3, max: 15 },
        clipSeconds: null,
        audio: false,
      }),
    ).toEqual({ status: "ready", credits: 72 });
    expect(
      videoCreditQuote({
        modelId: "hailuo-2-3",
        workflow: "Text to video",
        resolution: "768p",
        durationSeconds: 10,
        durationRange: { min: 6, max: 10 },
        clipSeconds: null,
      }),
    ).toEqual({ status: "ready", credits: 112 });
    expect(
      videoCreditQuote({
        modelId: "kling-2-6-motion-control",
        workflow: "Motion control",
        resolution: "1080p",
        durationSeconds: null,
        durationRange: null,
        clipSeconds: 8.4,
      }),
    ).toEqual({ status: "ready", credits: 125 });
    expect(
      videoCreditQuote({
        modelId: "kling-3-motion-control",
        workflow: "Motion control",
        resolution: "1080p",
        durationSeconds: null,
        durationRange: null,
        clipSeconds: 5,
        quality: "std",
      }),
    ).toEqual({ status: "ready", credits: 119 });
  });

  it("withholds a number when the length, clip, or rate is missing", () => {
    expect(
      videoCreditQuote({
        modelId: "seedance-2-5",
        workflow: "Text to video",
        resolution: "720p",
        durationSeconds: 3,
        durationRange: seedance,
        clipSeconds: null,
      }).status,
    ).toBe("needs-length");
    expect(
      videoCreditQuote({
        modelId: "genjutsu",
        workflow: "Object swap",
        resolution: "720p",
        durationSeconds: null,
        durationRange: null,
        clipSeconds: null,
      }).status,
    ).toBe("needs-clip");
    expect(
      videoCreditQuote({
        modelId: "wan-2-6",
        workflow: "Text to video",
        resolution: "720p",
        durationSeconds: 7,
        durationRange: { min: 5, max: 15 },
        clipSeconds: null,
      }).status,
    ).toBe("unlisted");
    expect(
      videoCreditQuote({
        modelId: "cinema-studio-4",
        workflow: "Text to video",
        resolution: "480p",
        durationSeconds: 5,
        durationRange: { min: 4, max: 30 },
        clipSeconds: null,
      }),
    ).toEqual({ status: "ready", credits: 463 });
    expect(
      videoCreditQuote({
        modelId: "ltx-2-5",
        workflow: "Text to video",
        resolution: "720p",
        durationSeconds: 6,
        durationRange: { min: 6, max: 10 },
        clipSeconds: null,
        quality: "Fast",
      }),
    ).toEqual({ status: "ready", credits: 108 });
    expect(
      videoCreditQuote({
        modelId: "ltx-2-5",
        workflow: "Image to video",
        resolution: "1080p",
        durationSeconds: 8,
        durationRange: { min: 6, max: 10 },
        clipSeconds: null,
        quality: "Pro",
      }),
    ).toEqual({ status: "ready", credits: 272 });
    expect(
      videoCreditQuote({
        modelId: "ltx-2-5",
        workflow: "Text to video",
        resolution: "1080p",
        durationSeconds: 6,
        durationRange: { min: 6, max: 10 },
        clipSeconds: null,
        quality: "Pro",
      }).status,
    ).toBe("unlisted");
    expect(
      videoCreditQuote({
        modelId: "minimax-h3",
        workflow: "Text to video",
        resolution: "768p",
        durationSeconds: 5,
        durationRange: { min: 4, max: 15 },
        clipSeconds: null,
        quality: "Lite",
      }),
    ).toEqual({ status: "ready", credits: 40 });
    expect(
      videoCreditQuote({
        modelId: "minimax-h3",
        workflow: "Image to video",
        resolution: "480p",
        durationSeconds: 15,
        durationRange: { min: 4, max: 15 },
        clipSeconds: null,
        quality: "Highspeed",
      }),
    ).toEqual({ status: "ready", credits: 120 });
  });

  it("leaves video edit and extend unpriced until a rate is published", () => {
    expect(
      videoCreditQuote({
        modelId: "seedance-2-5",
        workflow: "Edit video",
        resolution: "720p",
        durationSeconds: null,
        durationRange: null,
        clipSeconds: 8,
      }).status,
    ).toBe("unlisted");
    expect(
      videoCreditQuote({
        modelId: "kling-o3",
        workflow: "Edit video",
        resolution: "",
        durationSeconds: null,
        durationRange: null,
        clipSeconds: 5,
        quality: "pro",
      }).status,
    ).toBe("unlisted");
    expect(
      videoCreditQuote({
        modelId: "seedance-2-5",
        workflow: "Extend video",
        resolution: "1080p",
        durationSeconds: 5,
        durationRange: { min: 4, max: 30 },
        clipSeconds: 8,
      }).status,
    ).toBe("unlisted");
  });

  it("covers every video model with a fixed rate or an explicit unlisted decision", () => {
    const videoModels = studioModels.filter((item) => item.kind === "video");
    for (const item of videoModels) {
      const workflow =
        item.id === "kling-o3" || item.id === "kling-omni"
          ? "Image to video"
          : item.workflows.includes("Text to video")
            ? "Text to video"
            : (item.workflows[0] ?? "");
      const usesClip = workflow === "Motion transfer" || workflow === "Object swap" || workflow === "Restyle" || workflow === "Motion control";
      const resolution =
        item.id === "minimax-h3"
          ? "480p"
          : item.id === "hailuo-2-3"
            ? "768p"
            : item.id === "kling-2-6" || item.id.endsWith("motion-control") || item.id.startsWith("happy-horse")
              ? "1080p"
              : "720p";
      const seconds = item.id === "ltx-2-5" || item.id === "hailuo-2-3" ? 6 : item.id.startsWith("happy-horse") ? 3 : 5;
      const range = item.id === "ltx-2-5" ? { min: 6, max: 10 } : item.id === "minimax-h3" ? { min: 4, max: 15 } : { min: 3, max: 15 };
      const quote = videoCreditQuote({
        modelId: item.id,
        workflow,
        resolution,
        durationSeconds: usesClip ? null : seconds,
        durationRange: usesClip ? null : range,
        clipSeconds: usesClip ? 5 : null,
        audio: false,
        quality: item.id === "ltx-2-5" ? "Fast" : item.id === "minimax-h3" ? "Highspeed" : undefined,
      });
      expect(quote.status, item.id).toBe("ready");
    }
  });
});
