import { mulberry32 } from "../random";

export type NoiseType = "white" | "pink" | "brown";

/**
 * Deterministic noise sample generator (used to fill AudioBuffers). Same
 * seed + length + type always produces identical samples. Values are in
 * [-1, 1]. This is the pure math behind the rain bed and thunder swell —
 * jsdom has no Web Audio API to render against, so this is what stands in
 * for an offline-render sanity check (see noise.test.ts).
 */
export function generateNoise(type: NoiseType, length: number, seed: number): Float32Array {
  const rand = mulberry32(seed);
  const out = new Float32Array(length);

  if (type === "white") {
    for (let i = 0; i < length; i++) out[i] = rand() * 2 - 1;
    return out;
  }

  if (type === "brown") {
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = rand() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      out[i] = last * 3.5; // compensate for the integration's amplitude loss
    }
    return normalize(out);
  }

  // pink: Paul Kellet's refined method
  let b0 = 0,
    b1 = 0,
    b2 = 0,
    b3 = 0,
    b4 = 0,
    b5 = 0,
    b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = rand() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    b6 = white * 0.115926;
    out[i] = pink * 0.11;
  }
  return normalize(out);
}

function normalize(samples: Float32Array): Float32Array {
  let peak = 0;
  for (const s of samples) peak = Math.max(peak, Math.abs(s));
  if (peak === 0) return samples;
  const scale = 0.95 / peak;
  for (let i = 0; i < samples.length; i++) samples[i] *= scale;
  return samples;
}

/** Root-mean-square energy — used to assert a buffer isn't silent. */
export function rms(samples: Float32Array): number {
  let sum = 0;
  for (const s of samples) sum += s * s;
  return Math.sqrt(sum / samples.length);
}

/**
 * Mean absolute sample-to-sample change — a cheap "brightness" proxy.
 * White noise jumps around a lot; brown noise is smooth (mostly low
 * frequencies); pink sits in between. Used as a rough spectral-character
 * check since we have no FFT available in this pure-math test.
 */
export function meanAbsDelta(samples: Float32Array): number {
  let sum = 0;
  for (let i = 1; i < samples.length; i++) sum += Math.abs(samples[i] - samples[i - 1]);
  return sum / (samples.length - 1);
}
