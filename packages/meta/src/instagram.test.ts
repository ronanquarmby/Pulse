import { describe, expect, it } from "vitest";

import { linkedInstagramFromBody } from "./instagram";

describe("linked instagram", () => {
  it("reads a professional account attached to the Page", () => {
    expect(
      linkedInstagramFromBody({
        instagram_business_account: { id: "17841400000000000", username: "calls.network", name: "Calls Network" },
      }),
    ).toEqual({ status: "linked", id: "17841400000000000", username: "calls.network", name: "Calls Network" });
  });

  it("treats an empty link as no Instagram account", () => {
    expect(linkedInstagramFromBody({ id: "1401377769715600", instagram_business_account: null })).toEqual({
      status: "unlinked",
    });
  });

  it("does not treat a Graph error as a linked account", () => {
    expect(linkedInstagramFromBody({ error: { message: "permission", code: 10 } })).toEqual({ status: "unavailable" });
  });
});
