/**
 * Pure mapping from UI values (sliders, toggles, segmented control) to the
 * numbers the Web Audio graph needs (gains, filter cutoffs, rates). Keeping
 * this separate from lib/audio/graph.ts means the mapping logic can be
 * tested without touching the Web Audio API.
 */

export type RoofType = "tin" | "tile" | "canvas";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Rain intensity (0..1) -> droplet impact events per second on the roof. */
export function intensityToDropletRate(intensity: number): number {
  const i = clamp01(intensity);
  const MIN_RATE = 1.5; // light drizzle
  const MAX_RATE = 45; // downpour
  return MIN_RATE + (MAX_RATE - MIN_RATE) * i;
}

/** Rain intensity (0..1) -> gain of the continuous filtered-noise rain bed. */
export function intensityToBedGain(intensity: number): number {
  const i = clamp01(intensity);
  return 0.05 + 0.35 * i;
}

/** Rain intensity (0..1) -> low-pass cutoff of the rain bed, in Hz. Heavier
 * rain reads as broader/brighter spectrum, not just louder. */
export function intensityToBedCutoff(intensity: number): number {
  const i = clamp01(intensity);
  return 400 + 3200 * i;
}

/** UI master volume (0..1) -> linear gain. Squared so the slider tracks
 * perceived loudness rather than raw amplitude. */
export function volumeToGain(volume: number): number {
  const v = clamp01(volume);
  return v * v;
}

export interface RoofProfile {
  /** Frequency range the droplet "ping" resonator is randomized across. */
  pingFreqMin: number;
  pingFreqMax: number;
  pingQ: number;
  pingDecayMs: number;
  bedFilterType: BiquadFilterType;
  bedFilterFreq: number;
}

/** Roof material -> character filter + droplet resonance parameters. */
export function roofProfile(roof: RoofType): RoofProfile {
  switch (roof) {
    case "tin":
      return {
        pingFreqMin: 1800,
        pingFreqMax: 6500,
        pingQ: 18,
        pingDecayMs: 90,
        bedFilterType: "highpass",
        bedFilterFreq: 900,
      };
    case "tile":
      return {
        pingFreqMin: 700,
        pingFreqMax: 2200,
        pingQ: 8,
        pingDecayMs: 140,
        bedFilterType: "bandpass",
        bedFilterFreq: 500,
      };
    case "canvas":
      return {
        pingFreqMin: 150,
        pingFreqMax: 500,
        pingQ: 3,
        pingDecayMs: 220,
        bedFilterType: "lowpass",
        bedFilterFreq: 300,
      };
  }
}

/** Thunder toggle -> [min, max] seconds between distant rumbles. */
export function thunderIntervalRangeSec(): [number, number] {
  return [18, 75];
}

/** Crickets toggle -> chirp pulses per second within a chirp burst. */
export function cricketChirpRateHz(): number {
  return 3.2;
}

/** Sleep timer selection (minutes) -> total duration in milliseconds. */
export function sleepMinutesToMs(minutes: number): number {
  return minutes * 60_000;
}
