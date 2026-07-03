"use client";

import { useEffect, useMemo, useState } from "react";
import type { RoofType } from "@/lib/params";

interface RainSceneProps {
  intensity: number; // 0..1
  roof: RoofType;
  nightMode: boolean;
  thunder: boolean;
}

const MIN_DROPS = 14;
const MAX_DROPS = 90;

interface DropStyle {
  left: number;
  durationS: number;
  delayS: number;
  opacity: number;
  height: number;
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

// deterministic-ish spread, purely decorative — not the RNG used for audio
const pseudo = (n: number) => ((Math.sin(n) + 1) / 2) % 1;

function makeDrops(count: number, speedFactor: number, seedOffset: number): DropStyle[] {
  return Array.from({ length: count }, (_, i) => {
    const seed = (i + seedOffset) * 97 + 13;
    return {
      left: pseudo(seed) * 100,
      durationS: (0.55 + pseudo(seed * 5) * 0.5) / speedFactor,
      delayS: pseudo(seed * 7) * 3,
      opacity: 0.3 + pseudo(seed * 11) * 0.45,
      height: 14 + pseudo(seed * 13) * 16,
    };
  });
}

// A row of silhouetted Thai rooflines along the horizon. The flat-roofed
// blocks carry a corrugated "สังกะสี" (tin sheet) ridge — small repeating
// zigzag peaks — as the skyline's signature silhouette.
function teeth(x0: number, x1: number, y: number, amp: number, w: number): string {
  let d = "";
  for (let x = x0; x < x1; x += w) {
    d += `L${x + w / 2},${y - amp} L${x + w},${y} `;
  }
  return d;
}

function buildSkylinePath(): string {
  let d = "M0,100 L0,58 ";
  d += "L14,58 L14,40 L34,40 L34,58 "; // low flat block
  d += `L34,52 ${teeth(34, 74, 52, 3, 5)}`; // corrugated tin roof section
  d += "L74,58 L82,58 L82,30 L100,16 L118,30 L118,58 "; // gable-roof house
  d += `L134,58 L134,46 ${teeth(134, 170, 46, 2.4, 4)}`; // second tin section
  d += "L172,58 L184,58 L184,44 L204,44 L204,58 ";
  d += "L220,58 L220,22 L236,10 L252,22 L252,58 "; // second gable
  d += `L268,58 L268,50 ${teeth(268, 318, 50, 3, 5)}`; // third tin section
  d += "L320,58 L332,58 L332,36 L350,36 L350,58 ";
  d += "L400,58 L400,100 Z";
  return d;
}

export default function RainScene({ intensity, roof, nightMode, thunder }: RainSceneProps) {
  const reducedMotion = useReducedMotion();
  const level = Math.min(1, Math.max(0, intensity));
  const total = Math.round(MIN_DROPS + (MAX_DROPS - MIN_DROPS) * level);
  const farCount = Math.round(total * 0.6);
  const nearCount = total - farCount;

  const farDrops = useMemo(() => makeDrops(farCount, 0.7, 0), [farCount]);
  const nearDrops = useMemo(() => makeDrops(nearCount, 1.3, 500), [nearCount]);

  const stars = useMemo(() => {
    return Array.from({ length: 18 }, (_, i) => {
      const seed = i * 53 + 7;
      return { left: pseudo(seed) * 100, top: pseudo(seed * 3) * 42, size: 1 + pseudo(seed * 9) * 1.4 };
    });
  }, []);

  const skylinePath = useMemo(buildSkylinePath, []);

  return (
    <div className={`scene${nightMode ? " night" : ""}`} aria-hidden="true">
      <div className="scene-sky" />

      <div className="scene-stars">
        {stars.map((s, i) => (
          <span
            key={i}
            className="star"
            style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size }}
          />
        ))}
      </div>

      <div className={`scene-lightning layer-a${thunder ? " active" : ""}`} />
      <div className={`scene-lightning layer-b${thunder ? " active" : ""}`} />

      <div className="rain-layer far">
        {farDrops.map((d, i) => (
          <span
            key={i}
            className={`raindrop${reducedMotion ? "" : " animated"}`}
            style={
              reducedMotion
                ? { left: `${d.left}%`, opacity: d.opacity, height: d.height }
                : {
                    left: `${d.left}%`,
                    opacity: d.opacity,
                    height: d.height,
                    animationDuration: `${d.durationS}s`,
                    animationDelay: `${d.delayS}s`,
                  }
            }
          />
        ))}
      </div>

      <svg className={`skyline roof-${roof}`} viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true">
        <path d={skylinePath} />
      </svg>

      <div className="rain-layer near">
        {nearDrops.map((d, i) => (
          <span
            key={i}
            className={`raindrop near${reducedMotion ? "" : " animated"}`}
            style={
              reducedMotion
                ? { left: `${d.left}%`, opacity: d.opacity, height: d.height }
                : {
                    left: `${d.left}%`,
                    opacity: d.opacity,
                    height: d.height,
                    animationDuration: `${d.durationS}s`,
                    animationDelay: `${d.delayS}s`,
                  }
            }
          />
        ))}
      </div>
    </div>
  );
}
