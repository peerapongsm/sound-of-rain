"use client";

import { useEffect, useRef, useState } from "react";
import { RainEngine } from "@/lib/audio/graph";
import { sleepMinutesToMs, type RoofType } from "@/lib/params";
import RainScene from "./RainScene";
import Controls from "./Controls";

const SLEEP_FADE_MS = 60_000;

export default function SoundOfRainApp() {
  const [playing, setPlaying] = useState(false);
  const [intensity, setIntensity] = useState(0.5);
  const [roof, setRoof] = useState<RoofType>("tin");
  const [thunder, setThunder] = useState(false);
  const [crickets, setCrickets] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [sleepMinutes, setSleepMinutes] = useState<number | null>(null);
  const [sleepEndAt, setSleepEndAt] = useState<number | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());

  const engineRef = useRef<RainEngine | null>(null);

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
    };
  }, []);

  // countdown tick for the sleep-timer status label
  useEffect(() => {
    if (sleepEndAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [sleepEndAt]);

  useEffect(() => {
    engineRef.current?.setIntensity(intensity);
  }, [intensity]);

  useEffect(() => {
    engineRef.current?.setRoof(roof);
  }, [roof]);

  useEffect(() => {
    engineRef.current?.setThunder(thunder);
  }, [thunder]);

  useEffect(() => {
    engineRef.current?.setCrickets(crickets);
  }, [crickets]);

  useEffect(() => {
    engineRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: "เสียงฝนเมืองไทย",
      artist: playing ? "กำลังเล่น" : "หยุดชั่วคราว",
    });
    navigator.mediaSession.playbackState = playing ? "playing" : "paused";
    navigator.mediaSession.setActionHandler("play", () => togglePlay());
    navigator.mediaSession.setActionHandler("pause", () => togglePlay());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  async function togglePlay() {
    if (!engineRef.current) {
      const engine = new RainEngine({ intensity, roof, thunder, crickets, volume });
      engineRef.current = engine;
      await engine.start();
      setPlaying(true);
      return;
    }
    if (playing) {
      await engineRef.current.pause();
      setPlaying(false);
    } else {
      await engineRef.current.resume();
      setPlaying(true);
    }
  }

  function handleSleepSelect(minutes: number) {
    const engine = engineRef.current;
    if (!engine || !playing) return;
    const totalMs = sleepMinutesToMs(minutes);
    engine.startSleepTimer(totalMs, Math.min(SLEEP_FADE_MS, totalMs), () => {
      engine.pause();
      setPlaying(false);
      setSleepMinutes(null);
      setSleepEndAt(null);
    });
    setSleepMinutes(minutes);
    setSleepEndAt(Date.now() + totalMs);
  }

  function handleSleepCancel() {
    engineRef.current?.cancelSleepTimer();
    setSleepMinutes(null);
    setSleepEndAt(null);
  }

  const sleepRemainingLabel =
    sleepEndAt !== null
      ? (() => {
          const remainingSec = Math.max(0, Math.round((sleepEndAt - now) / 1000));
          const m = Math.floor(remainingSec / 60);
          const s = remainingSec % 60;
          return `${m}:${String(s).padStart(2, "0")}`;
        })()
      : null;

  return (
    <>
      <RainScene intensity={intensity} roof={roof} nightMode={crickets} thunder={thunder} />

      <div className="app-foreground">
        <div className="play-button-wrap">
          <button
            type="button"
            className={`play-button${playing ? " playing" : ""}`}
            onClick={togglePlay}
            aria-pressed={playing}
          >
            {playing ? "⏸" : "▶"}
          </button>
        </div>

        <Controls
          intensity={intensity}
          onIntensityChange={setIntensity}
          roof={roof}
          onRoofChange={setRoof}
          thunder={thunder}
          onThunderChange={setThunder}
          crickets={crickets}
          onCricketsChange={setCrickets}
          volume={volume}
          onVolumeChange={setVolume}
          sleepMinutes={sleepMinutes}
          onSleepSelect={handleSleepSelect}
          onSleepCancel={handleSleepCancel}
          sleepRemainingLabel={sleepRemainingLabel}
        />

        <p className="note">
          หมายเหตุ: บางเครื่อง/บางเบราว์เซอร์อาจหยุดเล่นเสียงเมื่อล็อกหน้าจอหรือสลับแอป — ไม่รับประกันการเล่นเบื้องหลัง 100%
        </p>
      </div>
    </>
  );
}
