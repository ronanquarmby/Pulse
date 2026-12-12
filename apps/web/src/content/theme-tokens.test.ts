import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const retired = ["#e855ae", "#fbe1f1", "#823292", "#6d247c", "#7335bc"];

const activeFiles = [
  "packages/ui/src/styles/tokens.css",
  "apps/web/src/app/(public)/public.css",
  "apps/web/src/app/(product)/app/shell.css",
  "apps/web/src/app/globals.css",
  "apps/web/src/app/opengraph-image.tsx",
];

describe("active theme files", () => {
  it("does not keep the retired pink and plum colours", () => {
    for (const file of activeFiles) {
      const css = readFileSync(resolve(file), "utf8").toLowerCase();
      for (const hex of retired) {
        expect(css, file).not.toContain(hex);
      }
    }
  });
});
