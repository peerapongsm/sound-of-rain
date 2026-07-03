"use client";

import type { CSSProperties } from "react";
import type { RoofType } from "@/lib/params";

const ROOF_LABELS: Record<RoofType, string> = {
  tin: "สังกะสี",
  tile: "กระเบื้อง",
  canvas: "เต็นท์ผ้าใบ",
};

// [minutes, label, moon-shadow offset in the icon: 0 = crescent, r = half, 2r = full]
const SLEEP_OPTIONS: { minutes: number; label: string; offset: number }[] = [
  { minutes: 15, label: "15 นาที", offset: 13.5 },
  { minutes: 30, label: "30 นาที", offset: 9 },
  { minutes: 60, label: "60 นาที", offset: 18 },
];

interface ControlsProps {
  intensity: number;
  onIntensityChange: (v: number) => void;
  roof: RoofType;
  onRoofChange: (r: RoofType) => void;
  thunder: boolean;
  onThunderChange: (v: boolean) => void;
  crickets: boolean;
  onCricketsChange: (v: boolean) => void;
  volume: number;
  onVolumeChange: (v: number) => void;
  sleepMinutes: number | null;
  onSleepSelect: (minutes: number) => void;
  onSleepCancel: () => void;
  sleepRemainingLabel: string | null;
}

// input[type=range] has no cross-browser way to color the filled portion of
// its track, so we hand it the fill percentage as a CSS custom property and
// paint the track as a gradient in globals.css.
function rangeFillStyle(value01: number): CSSProperties {
  return { "--fill": `${Math.round(value01 * 100)}%` } as CSSProperties;
}

function MoonIcon({ offset }: { offset: number }) {
  return (
    <svg className="moon-icon" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <clipPath id={`moon-clip-${offset}`}>
          <circle cx="12" cy="12" r="9" />
        </clipPath>
      </defs>
      <circle cx="12" cy="12" r="9" className="moon-lit" />
      <circle cx={12 + offset} cy="12" r="9" className="moon-shadow" clipPath={`url(#moon-clip-${offset})`} />
    </svg>
  );
}

export default function Controls({
  intensity,
  onIntensityChange,
  roof,
  onRoofChange,
  thunder,
  onThunderChange,
  crickets,
  onCricketsChange,
  volume,
  onVolumeChange,
  sleepMinutes,
  onSleepSelect,
  onSleepCancel,
  sleepRemainingLabel,
}: ControlsProps) {
  return (
    <div className="control-stack">
      <div className="glass-card control-group">
        <div className="control-label">
          <span>ความแรงฝน</span>
          <span>{Math.round(intensity * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(intensity * 100)}
          onChange={(e) => onIntensityChange(Number(e.target.value) / 100)}
          aria-label="ความแรงฝน"
          style={rangeFillStyle(intensity)}
        />
      </div>

      <div className="glass-card control-group">
        <div className="control-label">
          <span>หลังคา</span>
        </div>
        <div className="segmented" role="group" aria-label="เลือกวัสดุหลังคา">
          {(Object.keys(ROOF_LABELS) as RoofType[]).map((r) => (
            <button key={r} type="button" aria-pressed={roof === r} onClick={() => onRoofChange(r)}>
              {ROOF_LABELS[r]}
            </button>
          ))}
        </div>
      </div>

      <div className="glass-card control-group">
        <div className="control-label">
          <span>เสียงประกอบ</span>
        </div>
        <div className="toggle-row">
          <button
            type="button"
            className="toggle-btn"
            aria-pressed={thunder}
            onClick={() => onThunderChange(!thunder)}
          >
            ฟ้าร้องไกลๆ {thunder ? "เปิด" : "ปิด"}
          </button>
          <button
            type="button"
            className="toggle-btn"
            aria-pressed={crickets}
            onClick={() => onCricketsChange(!crickets)}
          >
            จิ้งหรีด {crickets ? "เปิด" : "ปิด"}
          </button>
        </div>
      </div>

      <div className="glass-card control-group">
        <div className="control-label">
          <span>เสียงรวม</span>
          <span>{Math.round(volume * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(volume * 100)}
          onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
          aria-label="ระดับเสียงรวม"
          style={rangeFillStyle(volume)}
        />
      </div>

      <div className="glass-card control-group">
        <div className="control-label">
          <span>ตั้งเวลาปิด (หรี่เสียงก่อนหยุด)</span>
        </div>
        <div className="sleep-row" role="group" aria-label="ตั้งเวลาปิดอัตโนมัติ">
          {SLEEP_OPTIONS.map(({ minutes, label, offset }) => (
            <button
              key={minutes}
              type="button"
              className="sleep-btn"
              aria-pressed={sleepMinutes === minutes}
              onClick={() => (sleepMinutes === minutes ? onSleepCancel() : onSleepSelect(minutes))}
            >
              <MoonIcon offset={offset} />
              <span>{label}</span>
            </button>
          ))}
        </div>
        {sleepRemainingLabel && <p className="sleep-status">เหลือเวลา {sleepRemainingLabel} — แตะปุ่มเดิมเพื่อยกเลิก</p>}
      </div>
    </div>
  );
}
