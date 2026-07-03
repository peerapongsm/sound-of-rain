import { scheduleDroplets } from "../droplets";
import {
  intensityToBedGain,
  intensityToBedCutoff,
  volumeToGain,
  roofProfile,
  thunderIntervalRangeSec,
  cricketChirpRateHz,
  type RoofType,
} from "../params";
import { fadeGainAt } from "../timer";
import { generateNoise } from "./noise";

const NOISE_BUFFER_SECONDS = 4; // looping source buffer for the rain bed / thunder swells
const PING_BUFFER_MS = 20; // very short noise burst that excites each roof "ping" resonator
const DROPLET_LOOKAHEAD_SEC = 2; // how far ahead each droplet batch is scheduled
const CHIRP_BURST_GAP_SEC: [number, number] = [1, 3.5]; // silence between cricket chirp bursts

export interface EngineState {
  intensity: number; // 0..1
  roof: RoofType;
  thunder: boolean;
  crickets: boolean;
  volume: number; // 0..1
}

/**
 * Thin wiring around the Web Audio API: noise buffer sources -> filters ->
 * gains, droplet impacts as short resonant "ping" nodes, thunder as an
 * occasional brown-noise swell, crickets as pulsed oscillator chirps. The
 * pure math it leans on (lib/droplets.ts, lib/params.ts, lib/timer.ts,
 * lib/audio/noise.ts) is unit tested; this class itself is verified by
 * manual listening (see project README / method page).
 */
export class RainEngine {
  private ctx: AudioContext;
  private master: GainNode;
  private state: EngineState;

  private bedSource: AudioBufferSourceNode | null = null;
  private bedFilter: BiquadFilterNode | null = null;
  private bedGain: GainNode | null = null;

  private cricketGain: GainNode;
  private thunderGain: GainNode;

  private dropletTimer: ReturnType<typeof setTimeout> | null = null;
  private thunderTimer: ReturnType<typeof setTimeout> | null = null;
  private cricketTimer: ReturnType<typeof setTimeout> | null = null;
  private dropletSeedCounter = 0;
  /** Every setTimeout this engine has scheduled (batch timers AND the
   * individual ping/chirp timeouts within a lookahead window), so dispose()
   * can cancel all of them — otherwise a stray ping/chirp can fire after
   * the AudioContext is closed and throw. */
  private pendingTimeouts = new Set<ReturnType<typeof setTimeout>>();

  private sleepInterval: ReturnType<typeof setInterval> | null = null;
  private sleepStart = 0;
  private sleepOpts: { totalMs: number; fadeMs: number } | null = null;
  private onSleepEnd: (() => void) | null = null;

  constructor(state: EngineState) {
    const Ctor: typeof AudioContext =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctor();
    this.state = state;

    this.master = this.ctx.createGain();
    this.master.gain.value = volumeToGain(state.volume);
    this.master.connect(this.ctx.destination);

    this.cricketGain = this.ctx.createGain();
    this.cricketGain.gain.value = 0.14;
    this.cricketGain.connect(this.master);

    this.thunderGain = this.ctx.createGain();
    this.thunderGain.gain.value = 1;
    this.thunderGain.connect(this.master);
  }

  async start(): Promise<void> {
    if (this.ctx.state === "suspended") await this.ctx.resume();
    this.buildBed();
    this.scheduleDropletBatch();
    if (this.state.thunder) this.scheduleThunder();
    if (this.state.crickets) this.scheduleCrickets();
  }

  async pause(): Promise<void> {
    await this.ctx.suspend();
  }

  async resume(): Promise<void> {
    if (this.ctx.state === "suspended") await this.ctx.resume();
  }

  setIntensity(intensity: number): void {
    this.state.intensity = intensity;
    const now = this.ctx.currentTime;
    if (this.bedGain) this.bedGain.gain.setTargetAtTime(intensityToBedGain(intensity), now, 0.5);
    if (this.bedFilter && this.state.roof !== "tin") {
      this.bedFilter.frequency.setTargetAtTime(intensityToBedCutoff(intensity), now, 0.5);
    }
  }

  setRoof(roof: RoofType): void {
    this.state.roof = roof;
    if (this.bedFilter) {
      const profile = roofProfile(roof);
      const now = this.ctx.currentTime;
      this.bedFilter.type = profile.bedFilterType;
      this.bedFilter.frequency.setTargetAtTime(profile.bedFilterFreq, now, 0.3);
    }
  }

  setThunder(enabled: boolean): void {
    this.state.thunder = enabled;
    if (enabled && !this.thunderTimer) this.scheduleThunder();
    if (!enabled && this.thunderTimer) {
      clearTimeout(this.thunderTimer);
      this.thunderTimer = null;
    }
  }

  setCrickets(enabled: boolean): void {
    this.state.crickets = enabled;
    if (enabled && !this.cricketTimer) this.scheduleCrickets();
    if (!enabled && this.cricketTimer) {
      clearTimeout(this.cricketTimer);
      this.cricketTimer = null;
    }
  }

  setVolume(volume: number): void {
    this.state.volume = volume;
    this.master.gain.setTargetAtTime(volumeToGain(volume), this.ctx.currentTime, 0.1);
  }

  /** Starts a sleep-timer countdown that fades the master gain to silence
   * over the final `fadeMs` and calls `onEnd` once it reaches zero. */
  startSleepTimer(totalMs: number, fadeMs: number, onEnd: () => void): void {
    this.cancelSleepTimer();
    this.sleepStart = performance.now();
    this.sleepOpts = { totalMs, fadeMs };
    this.onSleepEnd = onEnd;
    this.sleepInterval = setInterval(() => this.tickSleepTimer(), 250);
  }

  /** User-initiated cancel: stops the countdown and restores full volume. */
  cancelSleepTimer(): void {
    this.clearSleepState();
    this.master.gain.setTargetAtTime(volumeToGain(this.state.volume), this.ctx.currentTime, 0.2);
  }

  private clearSleepState(): void {
    if (this.sleepInterval) clearInterval(this.sleepInterval);
    this.sleepInterval = null;
    this.sleepOpts = null;
    this.onSleepEnd = null;
  }

  private tickSleepTimer(): void {
    if (!this.sleepOpts) return;
    const elapsed = performance.now() - this.sleepStart;
    const fade = fadeGainAt(elapsed, this.sleepOpts);
    this.master.gain.setTargetAtTime(fade * volumeToGain(this.state.volume), this.ctx.currentTime, 0.15);
    if (elapsed >= this.sleepOpts.totalMs) {
      // Timer completed naturally: leave gain faded to 0, do NOT restore it.
      const done = this.onSleepEnd;
      this.clearSleepState();
      done?.();
    }
  }

  dispose(): void {
    for (const id of this.pendingTimeouts) clearTimeout(id);
    this.pendingTimeouts.clear();
    this.dropletTimer = null;
    this.thunderTimer = null;
    this.cricketTimer = null;
    if (this.sleepInterval) clearInterval(this.sleepInterval);
    this.bedSource?.stop();
    void this.ctx.close();
  }

  /** setTimeout wrapper that registers the id so dispose() can cancel it. */
  private schedule(fn: () => void, delayMs: number): ReturnType<typeof setTimeout> {
    const id = setTimeout(() => {
      this.pendingTimeouts.delete(id);
      fn();
    }, delayMs);
    this.pendingTimeouts.add(id);
    return id;
  }

  // --- rain bed: looping filtered noise ---------------------------------

  private buildBed(): void {
    const profile = roofProfile(this.state.roof);
    const buffer = this.ctx.createBuffer(1, NOISE_BUFFER_SECONDS * this.ctx.sampleRate, this.ctx.sampleRate);
    buffer.copyToChannel(generateNoise("pink", buffer.length, 1000) as Float32Array<ArrayBuffer>, 0);

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = profile.bedFilterType;
    filter.frequency.value = this.state.roof === "tin" ? profile.bedFilterFreq : intensityToBedCutoff(this.state.intensity);
    filter.Q.value = 0.7;

    const gain = this.ctx.createGain();
    gain.gain.value = intensityToBedGain(this.state.intensity);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();

    this.bedSource = source;
    this.bedFilter = filter;
    this.bedGain = gain;
  }

  // --- droplets: short resonant "ping" per impact ------------------------

  private scheduleDropletBatch(): void {
    const seed = 1 + this.dropletSeedCounter++;
    const events = scheduleDroplets({
      seed,
      intensity: this.state.intensity,
      durationSec: DROPLET_LOOKAHEAD_SEC,
    });
    const profile = roofProfile(this.state.roof);
    for (const event of events) {
      const delayMs = event.time * 1000;
      this.schedule(() => this.playPing(event, profile), delayMs);
    }
    this.dropletTimer = this.schedule(() => this.scheduleDropletBatch(), DROPLET_LOOKAHEAD_SEC * 1000);
  }

  private playPing(
    event: { velocity: number; pitch: number; pan: number },
    profile: ReturnType<typeof roofProfile>,
  ): void {
    const now = this.ctx.currentTime;
    const length = Math.max(1, Math.round((PING_BUFFER_MS / 1000) * this.ctx.sampleRate));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    buffer.copyToChannel(
      generateNoise("white", length, Math.floor(event.pitch * 1e6) + 1) as Float32Array<ArrayBuffer>,
      0,
    );

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const resonator = this.ctx.createBiquadFilter();
    resonator.type = "bandpass";
    resonator.frequency.value = profile.pingFreqMin + event.pitch * (profile.pingFreqMax - profile.pingFreqMin);
    resonator.Q.value = profile.pingQ;

    const envelope = this.ctx.createGain();
    const peak = 0.5 * event.velocity;
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(peak, now + 0.002);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + profile.pingDecayMs / 1000);

    const panner = this.ctx.createStereoPanner();
    panner.pan.value = event.pan;

    source.connect(resonator);
    resonator.connect(envelope);
    envelope.connect(panner);
    panner.connect(this.master);

    source.start(now);
    source.stop(now + profile.pingDecayMs / 1000 + 0.05);
  }

  // --- thunder: occasional brown-noise swell through a lowpass -----------

  private scheduleThunder(): void {
    const [minSec, maxSec] = thunderIntervalRangeSec();
    const wait = (minSec + Math.random() * (maxSec - minSec)) * 1000;
    this.thunderTimer = this.schedule(() => {
      this.playThunder();
      this.scheduleThunder();
    }, wait);
  }

  private playThunder(): void {
    const now = this.ctx.currentTime;
    const durationSec = 2 + Math.random() * 2.5;
    const length = Math.round(durationSec * this.ctx.sampleRate);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    buffer.copyToChannel(generateNoise("brown", length, Math.floor(Math.random() * 1e6)) as Float32Array<ArrayBuffer>, 0);

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 120 + Math.random() * 150;

    const envelope = this.ctx.createGain();
    const peak = 0.5 + Math.random() * 0.3;
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(peak, now + durationSec * 0.35);
    envelope.gain.linearRampToValueAtTime(0, now + durationSec);

    source.connect(lowpass);
    lowpass.connect(envelope);
    envelope.connect(this.thunderGain);

    source.start(now);
    source.stop(now + durationSec + 0.1);
  }

  // --- crickets: pulsed oscillator chirps, gated in short bursts ---------

  private scheduleCrickets(): void {
    const [minGap, maxGap] = CHIRP_BURST_GAP_SEC;
    const burstLength = 3 + Math.floor(Math.random() * 3);
    const rate = cricketChirpRateHz();

    for (let i = 0; i < burstLength; i++) {
      this.schedule(() => this.playChirp(), (i / rate) * 1000);
    }

    const gap = (minGap + Math.random() * (maxGap - minGap)) * 1000;
    const burstDurationMs = (burstLength / rate) * 1000;
    this.cricketTimer = this.schedule(() => this.scheduleCrickets(), burstDurationMs + gap);
  }

  private playChirp(): void {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "square";
    osc.frequency.value = 4000 + Math.random() * 600;

    const envelope = this.ctx.createGain();
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(1, now + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    osc.connect(envelope);
    envelope.connect(this.cricketGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }
}
