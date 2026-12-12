import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function channel(value: number): number {
  const ratio = value / 255;
  return ratio <= 0.04045 ? ratio / 12.92 : ((ratio + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const value = Number.parseInt(hex.slice(1), 16);
  const red = channel((value >> 16) & 255);
  const green = channel((value >> 8) & 255);
  const blue = channel(value & 255);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(foreground: string, background: string): number {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

function token(css: string, name: string): string {
  const match = css.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match?.[1]) {
    throw new Error(`Missing ${name}`);
  }
  return match[1];
}

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");

describe("design token contrast", () => {
  it("keeps text pairs at WCAG AA", () => {
    const pairs = [
      ["--pulse-on-blue", "--pulse-blue"],
      ["--pulse-on-blue", "--pulse-blue-hover"],
      ["--pulse-ink", "--pulse-canvas"],
      ["--pulse-muted", "--pulse-canvas"],
      ["--pulse-on-danger", "--pulse-danger"],
      ["--pulse-on-dark", "--pulse-sidebar"],
    ] as const;
    for (const [foreground, background] of pairs) {
      expect(contrast(token(css, foreground), token(css, background))).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps the retired pink and plum colours out of the active theme", () => {
    expect(css).toContain("color: var(--pulse-ink)");
    const retired = ["#e855ae", "#fbe1f1", "#823292", "#6d247c", "#7335bc"];
    const theme = css.toLowerCase();
    for (const hex of retired) {
      expect(theme).not.toContain(hex);
    }
  });
});
