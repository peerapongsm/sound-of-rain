const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export interface FadeOptions {
  /** Total sleep-timer duration in ms. */
  totalMs: number;
  /** Length of the fade-out window at the end, in ms. */
  fadeMs: number;
}

/**
 * Gain multiplier (0..1) at `elapsedMs` into a sleep-timer countdown.
 * Holds at 1 until the fade window starts, then eases out on a cosine
 * (equal-power-ish) curve to exactly 0 at totalMs, so the rain doesn't just
 * clip off. Clamped outside the window.
 */
export function fadeGainAt(elapsedMs: number, { totalMs, fadeMs }: FadeOptions): number {
  const fadeStart = Math.max(totalMs - fadeMs, 0);
  if (elapsedMs <= fadeStart) return 1;
  if (elapsedMs >= totalMs) return 0;
  const fraction = clamp01((elapsedMs - fadeStart) / (totalMs - fadeStart));
  return Math.cos((fraction * Math.PI) / 2);
}
