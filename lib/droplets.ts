import { mulberry32 } from "./random";
import { intensityToDropletRate } from "./params";

export interface DropletEvent {
  /** Seconds from the start of the scheduling window, ascending, < durationSec. */
  time: number;
  /** Relative loudness of the impact, 0..1. */
  velocity: number;
  /** Relative pitch within the roof's resonance range, 0..1. */
  pitch: number;
  /** Stereo position, -1 (left) .. 1 (right). */
  pan: number;
}

export interface ScheduleDropletsOptions {
  seed: number;
  /** Rain intensity, 0..1. */
  intensity: number;
  durationSec: number;
}

/**
 * Deterministic droplet-impact scheduler. Models rainfall as a Poisson
 * process: inter-arrival times are drawn from an exponential distribution
 * whose rate comes from the rain intensity, using a seeded PRNG so the same
 * inputs always produce the same event list.
 */
export function scheduleDroplets({ seed, intensity, durationSec }: ScheduleDropletsOptions): DropletEvent[] {
  const rate = Math.max(intensityToDropletRate(intensity), 1e-6);
  const rand = mulberry32(seed);
  const events: DropletEvent[] = [];
  let t = 0;

  while (t < durationSec) {
    const u = rand();
    const interval = -Math.log(1 - u) / rate;
    t += interval;
    if (t >= durationSec) break;
    events.push({
      time: t,
      velocity: 0.4 + rand() * 0.6,
      pitch: rand(),
      pan: rand() * 2 - 1,
    });
  }

  return events;
}
