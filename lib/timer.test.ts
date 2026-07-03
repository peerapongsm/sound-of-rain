import { describe, it, expect } from "vitest";
import { fadeGainAt } from "./timer";

describe("fadeGainAt", () => {
  const opts = { totalMs: 60_000, fadeMs: 10_000 };

  it("is 1 before the fade window starts", () => {
    expect(fadeGainAt(0, opts)).toBe(1);
    expect(fadeGainAt(49_999, opts)).toBe(1);
  });

  it("is exactly 0 at and after totalMs", () => {
    expect(fadeGainAt(60_000, opts)).toBe(0);
    expect(fadeGainAt(90_000, opts)).toBe(0);
  });

  it("is monotonically non-increasing across the fade window", () => {
    const samples = Array.from({ length: 21 }, (_, i) => fadeGainAt(50_000 + i * 500, opts));
    for (let i = 1; i < samples.length; i++) {
      expect(samples[i]).toBeLessThanOrEqual(samples[i - 1]);
    }
  });

  it("stays within [0, 1] for negative and huge elapsed values", () => {
    expect(fadeGainAt(-1000, opts)).toBe(1);
    expect(fadeGainAt(Number.MAX_SAFE_INTEGER, opts)).toBe(0);
  });

  it("handles a fade window that covers the whole duration", () => {
    const wholeFade = { totalMs: 5000, fadeMs: 5000 };
    expect(fadeGainAt(0, wholeFade)).toBe(1);
    expect(fadeGainAt(5000, wholeFade)).toBe(0);
    expect(fadeGainAt(2500, wholeFade)).toBeGreaterThan(0);
    expect(fadeGainAt(2500, wholeFade)).toBeLessThan(1);
  });
});
