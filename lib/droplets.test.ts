import { describe, it, expect } from "vitest";
import { scheduleDroplets } from "./droplets";

describe("scheduleDroplets", () => {
  it("is deterministic for the same seed, intensity, and duration", () => {
    const a = scheduleDroplets({ seed: 7, intensity: 0.6, durationSec: 10 });
    const b = scheduleDroplets({ seed: 7, intensity: 0.6, durationSec: 10 });
    expect(a).toEqual(b);
  });

  it("keeps every event within [0, durationSec) and in ascending order", () => {
    const events = scheduleDroplets({ seed: 3, intensity: 0.8, durationSec: 5 });
    expect(events.length).toBeGreaterThan(0);
    for (let i = 0; i < events.length; i++) {
      expect(events[i].time).toBeGreaterThanOrEqual(0);
      expect(events[i].time).toBeLessThan(5);
      if (i > 0) expect(events[i].time).toBeGreaterThan(events[i - 1].time);
    }
  });

  it("produces more events at higher intensity for the same seed/duration", () => {
    const light = scheduleDroplets({ seed: 1, intensity: 0, durationSec: 20 });
    const heavy = scheduleDroplets({ seed: 1, intensity: 1, durationSec: 20 });
    expect(heavy.length).toBeGreaterThan(light.length);
  });

  it("still produces some events at intensity 0 (drizzle, not silence)", () => {
    const events = scheduleDroplets({ seed: 1, intensity: 0, durationSec: 20 });
    expect(events.length).toBeGreaterThan(0);
  });

  it("produces a different sequence for a different seed", () => {
    const a = scheduleDroplets({ seed: 1, intensity: 0.5, durationSec: 10 });
    const b = scheduleDroplets({ seed: 2, intensity: 0.5, durationSec: 10 });
    expect(a).not.toEqual(b);
  });

  it("keeps velocity in [0.4, 1] and pan in [-1, 1] for every event", () => {
    const events = scheduleDroplets({ seed: 5, intensity: 0.9, durationSec: 15 });
    for (const e of events) {
      expect(e.velocity).toBeGreaterThanOrEqual(0.4);
      expect(e.velocity).toBeLessThanOrEqual(1);
      expect(e.pan).toBeGreaterThanOrEqual(-1);
      expect(e.pan).toBeLessThanOrEqual(1);
      expect(e.pitch).toBeGreaterThanOrEqual(0);
      expect(e.pitch).toBeLessThanOrEqual(1);
    }
  });
});
