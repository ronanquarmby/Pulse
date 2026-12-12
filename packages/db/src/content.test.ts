import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { aspectMatches, brandWriteSchema, captionRuleError, mockIdeaSuggestions, previewCaption } from "./content";

const approvalMigration = readFileSync("supabase/migrations/20261207140000_content_approval.sql", "utf8").toLowerCase();

describe("brand and caption rules", () => {
  const rules = brandWriteSchema.parse({
    organizationId: "00000000-0000-4000-8000-000000000001",
    name: "PULSE",
    timezone: "Africa/Johannesburg",
    rules: { forbiddenWords: ["guaranteed"], captionLimit: 40, aspectRatio: "4:5" },
  }).rules;

  it("rejects a forbidden word and a caption past the limit", () => {
    expect(captionRuleError("This is guaranteed to work", rules)).toBe("forbidden_words");
    expect(captionRuleError("A calm caption about the candle.", rules)).toBeNull();
    expect(captionRuleError("This caption is deliberately longer than forty characters.", rules)).toBe("caption_too_long");
  });

  it("clips the preview and checks the saved aspect preference", () => {
    expect(previewCaption("This caption is deliberately longer than forty characters.", rules).text.endsWith("…")).toBe(true);
    expect(aspectMatches("4:5", 1080, 1350)).toBe(true);
    expect(aspectMatches("4:5", 1080, 1080)).toBe(false);
    expect(aspectMatches("1:1", 1080, 1080)).toBe(true);
    expect(rules.automaticPosting).toBe(true);
  });

  it("keeps optional brand detail empty until someone fills it in", () => {
    expect(rules.offer).toBe("");
    expect(rules.colors).toEqual([]);
    expect(rules.hashtagMax).toBe(3);
    expect(() =>
      brandWriteSchema.parse({
        organizationId: "00000000-0000-4000-8000-000000000001",
        name: "PULSE",
        timezone: "Africa/Johannesburg",
        rules: { colors: ["blue"] },
      }),
    ).toThrow();
  });

  it("labels mock ideas and does not pretend a model wrote them", () => {
    const ideas = mockIdeaSuggestions({ niche: "candles", audienceDescription: "new buyers" });
    expect(ideas).toHaveLength(2);
    expect(ideas.every((idea) => idea.source === "mock" && idea.label.includes("No model"))).toBe(true);
    expect(ideas[0]?.topic).toBe("One useful candles detail");
    const fromPage = mockIdeaSuggestions({ niche: "candles", audienceDescription: "new buyers", pageTopics: ["Calls"] });
    expect(fromPage[0]?.topic).toBe("A post about Calls");
    expect(fromPage[0]?.label).toContain("No model");
    expect(fromPage[0]?.topic).not.toMatch(/age/i);
  });
});

describe("content approval migration", () => {
  it("keeps browser table writes closed and checks revision conflicts", () => {
    expect(approvalMigration).not.toContain("for insert to authenticated");
    expect(approvalMigration).not.toContain("for update to authenticated");
    expect(approvalMigration).toContain("revision_conflict");
    expect(approvalMigration).toContain("asset_required");
    expect(approvalMigration).toContain("cross_brand_asset");
    expect(approvalMigration).toContain("grant execute on function public.approve_post");
    expect(approvalMigration).toContain("status in ('queued', 'retry')");
  });
});
