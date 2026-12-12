import { describe, expect, it } from "vitest";

import { captionWithHashtags } from "./planner-slot";

describe("captionWithHashtags", () => {
  it("adds saved tags that still fit", () => {
    expect(captionWithHashtags("A storefront at dusk", ["Calls", "#local"], 120)).toBe(
      "A storefront at dusk #Calls #local",
    );
  });

  it("skips a tag that is already written or would pass the limit", () => {
    expect(captionWithHashtags("Ready #Calls", ["calls", "network"], 20)).toBe("Ready #Calls");
  });
});
