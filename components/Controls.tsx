"use client";

import type { RoofType } from "@/lib/params";

const ROOF_LABELS: Record<RoofType, string> = {
  tin: "สังกะสี",
  tile: "กระเบื้อง",
  canvas: "เต็นท์ผ้าใบ",
};

const SLEEP_OPTIONS = [15, 30, 60] as const;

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
    <div className="control-group" style={{ gap: 20 }}>
      <div className="control-group">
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
        />
      </div>

      <div className="control-group">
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

      <div className="control-group">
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

      <div className="control-group">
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
        />
      </div>

      <div className="control-group">
        <div className="control-label">
          <span>ตั้งเวลาปิด (หรี่เสียงก่อนหยุด)</span>
        </div>
        <div className="sleep-row" role="group" aria-label="ตั้งเวลาปิดอัตโนมัติ">
          {SLEEP_OPTIONS.map((m) => (
            <button
              key={m}
              type="button"
              className="sleep-btn"
              aria-pressed={sleepMinutes === m}
              onClick={() => (sleepMinutes === m ? onSleepCancel() : onSleepSelect(m))}
            >
              {m} นาที
            </button>
          ))}
        </div>
        {sleepRemainingLabel && <p className="sleep-status">เหลือเวลา {sleepRemainingLabel} — แตะปุ่มเดิมเพื่อยกเลิก</p>}
      </div>
    </div>
  );
}
