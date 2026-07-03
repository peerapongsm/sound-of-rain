import { describe, it, expect } from "vitest";
import { generateNoise, rms, meanAbsDelta, type NoiseType } from "./noise";

const TYPES: NoiseType[] = ["white", "pink", "brown"];
const LENGTH = 44_100; // 1 second at 44.1kHz

describe("generateNoise", () => {
  it("returns the requested length", () => {
    for (const type of TYPES) {
      expect(generateNoise(type, LENGTH, 1)).toHaveLength(LENGTH);
    }
  });

  it("stays within [-1, 1]", () => {
    for (const type of TYPES) {
      const samples = generateNoise(type, LENGTH, 1);
      for (const s of samples) {
        expect(s).toBeGreaterThanOrEqual(-1);
        expect(s).toBeLessThanOrEqual(1);
      }
    }
  });

  it("is deterministic for the same seed", () => {
    for (const type of TYPES) {
      expect(generateNoise(type, 1000, 42)).toEqual(generateNoise(type, 1000, 42));
    }
  });

  it("differs for a different seed", () => {
    for (const type of TYPES) {
      expect(generateNoise(type, 1000, 1)).not.toEqual(generateNoise(type, 1000, 2));
    }
  });

  it("is never silent (offline-render style non-silence check)", () => {
    for (const type of TYPES) {
      const samples = generateNoise(type, LENGTH, 1);
      expect(rms(samples)).toBeGreaterThan(0.05);
    }
  });

  it("orders spectral 'brightness' as white > pink > brown", () => {
    const white = generateNoise("white", LENGTH, 9);
    const pink = generateNoise("pink", LENGTH, 9);
    const brown = generateNoise("brown", LENGTH, 9);
    const dWhite = meanAbsDelta(white);
    const dPink = meanAbsDelta(pink);
    const dBrown = meanAbsDelta(brown);
    expect(dWhite).toBeGreaterThan(dPink);
    expect(dPink).toBeGreaterThan(dBrown);
  });
});
