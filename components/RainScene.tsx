"use client";

import { useEffect, useMemo, useState } from "react";
import type { RoofType } from "@/lib/params";

interface RainSceneProps {
  intensity: number; // 0..1
  roof: RoofType;
  nightMode: boolean;
}

const MIN_DROPS = 10;
const MAX_DROPS = 70;

interface DropStyle {
  left: number;
  top: number;
  durationS: number;
  delayS: number;
  opacity: number;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export default function RainScene({ intensity, roof, nightMode }: RainSceneProps) {
  const reducedMotion = useReducedMotion();
  const count = Math.round(MIN_DROPS + (MAX_DROPS - MIN_DROPS) * Math.min(1, Math.max(0, intensity)));

  const drops = useMemo<DropStyle[]>(() => {
    return Array.from({ length: count }, (_, i) => {
      // deterministic-ish spread across the seed index, not the exact RNG
      // used for audio — this is purely decorative
      const seed = i * 97 + 13;
      const pseudo = (n: number) => ((Math.sin(n) + 1) / 2) % 1;
      return {
        left: pseudo(seed) * 100,
        top: pseudo(seed * 3) * 60,
        durationS: 0.6 + pseudo(seed * 5) * 0.6,
        delayS: pseudo(seed * 7) * 2,
        opacity: 0.3 + pseudo(seed * 11) * 0.5,
      };
    });
  }, [count]);

  const stars = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => {
      const seed = i * 53 + 7;
      const pseudo = (n: number) => ((Math.sin(n) + 1) / 2) % 1;
      return { left: pseudo(seed) * 100, top: pseudo(seed * 3) * 45 };
    });
  }, []);

  return (
    <div className={`rain-scene${nightMode ? " night" : ""}`} aria-hidden="true">
      {stars.map((s, i) => (
        <span key={i} className="star" style={{ left: `${s.left}%`, top: `${s.top}%` }} />
      ))}
      {drops.map((d, i) => (
        <span
          key={i}
          className={`raindrop${reducedMotion ? "" : " animated"}`}
          style={
            reducedMotion
              ? { left: `${d.left}%`, top: `${d.top}%`, opacity: d.opacity }
              : {
                  left: `${d.left}%`,
                  opacity: d.opacity,
                  animationDuration: `${d.durationS}s`,
                  animationDelay: `${d.delayS}s`,
                }
          }
        />
      ))}
      <div className={`roof roof-${roof}`} />
    </div>
  );
}
