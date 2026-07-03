import { describe, it, expect } from "vitest";
import {
  intensityToDropletRate,
  intensityToBedGain,
  intensityToBedCutoff,
  volumeToGain,
  roofProfile,
  thunderIntervalRangeSec,
  cricketChirpRateHz,
  sleepMinutesToMs,
} from "./params";

describe("intensityToDropletRate", () => {
  it("increases monotonically with intensity", () => {
    const rates = [0, 0.25, 0.5, 0.75, 1].map(intensityToDropletRate);
    for (let i = 1; i < rates.length; i++) {
      expect(rates[i]).toBeGreaterThan(rates[i - 1]);
    }
  });

  it("is never zero, even at intensity 0 (light drizzle, not silence)", () => {
    expect(intensityToDropletRate(0)).toBeGreaterThan(0);
  });

  it("clamps out-of-range input", () => {
    expect(intensityToDropletRate(-1)).toBe(intensityToDropletRate(0));
    expect(intensityToDropletRate(5)).toBe(intensityToDropletRate(1));
  });
});

describe("intensityToBedGain", () => {
  it("increases monotonically with intensity", () => {
    expect(intensityToBedGain(1)).toBeGreaterThan(intensityToBedGain(0));
  });
});

describe("intensityToBedCutoff", () => {
  it("increases monotonically with intensity", () => {
    expect(intensityToBedCutoff(1)).toBeGreaterThan(intensityToBedCutoff(0));
  });
});

describe("volumeToGain", () => {
  it("maps 0 -> 0 and 1 -> 1", () => {
    expect(volumeToGain(0)).toBe(0);
    expect(volumeToGain(1)).toBe(1);
  });

  it("is a perceptual (sub-linear) curve below the midpoint", () => {
    expect(volumeToGain(0.5)).toBeLessThan(0.5);
  });

  it("clamps out-of-range input", () => {
    expect(volumeToGain(-1)).toBe(0);
    expect(volumeToGain(2)).toBe(1);
  });
});

describe("roofProfile", () => {
  it("gives tin the highest ping frequency range", () => {
    const tin = roofProfile("tin");
    const tile = roofProfile("tile");
    const canvas = roofProfile("canvas");
    expect(tin.pingFreqMax).toBeGreaterThan(tile.pingFreqMax);
    expect(tile.pingFreqMax).toBeGreaterThan(canvas.pingFreqMax);
  });

  it("gives canvas the lowest resonance (Q) and longest decay", () => {
    const tin = roofProfile("tin");
    const canvas = roofProfile("canvas");
    expect(canvas.pingQ).toBeLessThan(tin.pingQ);
    expect(canvas.pingDecayMs).toBeGreaterThan(tin.pingDecayMs);
  });

  it("returns a stable profile for repeated calls", () => {
    expect(roofProfile("tile")).toEqual(roofProfile("tile"));
  });
});

describe("thunderIntervalRangeSec", () => {
  it("returns an ascending [min, max] pair", () => {
    const [min, max] = thunderIntervalRangeSec();
    expect(min).toBeLessThan(max);
    expect(min).toBeGreaterThan(0);
  });
});

describe("cricketChirpRateHz", () => {
  it("is a positive, reasonable pulse rate", () => {
    const rate = cricketChirpRateHz();
    expect(rate).toBeGreaterThan(0);
    expect(rate).toBeLessThan(20);
  });
});

describe("sleepMinutesToMs", () => {
  it("converts minutes to milliseconds", () => {
    expect(sleepMinutesToMs(15)).toBe(900_000);
    expect(sleepMinutesToMs(30)).toBe(1_800_000);
    expect(sleepMinutesToMs(60)).toBe(3_600_000);
  });
});
