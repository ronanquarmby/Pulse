import { describe, expect, it } from "vitest";

import { hourInZone, utcFromZoned } from "./schedule-time";

describe("brand timezone conversion", () => {
  it("stores a Johannesburg time as UTC", () => {
    const result = utcFromZoned("2026-12-12", "10:00", "Africa/Johannesburg");
    expect(result).toEqual({ ok: true, utc: "2026-12-12T08:00:00.000Z" });
  });

  it("rejects the missing hour when US clocks spring forward", () => {
    expect(utcFromZoned("2026-03-08", "02:30", "America/New_York")).toEqual({ ok: false, reason: "missing" });
  });

  it("rejects the repeated hour when US clocks fall back", () => {
    expect(utcFromZoned("2026-11-01", "01:30", "America/New_York")).toEqual({ ok: false, reason: "ambiguous" });
  });

  it("reads the hour in the brand timezone", () => {
    expect(hourInZone("2026-12-12T08:00:00.000Z", "Africa/Johannesburg")).toBe(10);
  });

  it("accepts the hour after the spring-forward jump", () => {
    const result = utcFromZoned("2026-03-08", "03:30", "America/New_York");
    expect(result.ok).toBe(true);
  });
});
