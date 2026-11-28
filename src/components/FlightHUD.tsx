import { Droplets, Flame, Sprout, Volume2, VolumeX } from "lucide-react";
import type { FlightHudState, Team } from "../types/game.ts";

interface FlightHUDProps {
  team: Team;
  roundNumber: number;
  totalRounds: number;
  hud: FlightHudState;
  muted: boolean;
  onToggleMute: () => void;
}

export function FlightHUD({
  team,
  roundNumber,
  totalRounds,
  hud,
  muted,
  onToggleMute,
}: FlightHUDProps) {
  const isLowTime = hud.timeRemaining <= 5;
  const progressPct = Math.max(
    0,
    Math.min(100, (hud.timeRemaining / Math.max(1, hud.totalDuration)) * 100),
  );

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col gap-2 p-3 sm:p-4">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-2.5 shadow-md">
        {/* Left: Team & Round */}
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm shadow-xs"
            style={{ backgroundColor: team.color }}
          >
            {team.avatar}
          </span>
          <span className="truncate text-sm font-bold text-slate-900 sm:text-base">
            {team.name}
          </span>
          <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden font-mono text-xs font-semibold text-slate-500 tabular-nums sm:inline whitespace-nowrap">
            Lượt {roundNumber}/{totalRounds}
          </span>
        </div>

        {/* Center: Countdown Timer */}
        <div className="flex flex-col items-center">
          <div className="flex items-baseline gap-2">
            <span
              className={`font-mono text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl ${
                isLowTime ? "text-rose-600" : "text-sky-700"
              }`}
            >
              {hud.timeRemaining.toFixed(1)}s
            </span>
            <span
              className={`hidden text-xs font-bold sm:inline whitespace-nowrap ${
                isLowTime ? "text-rose-600" : "text-slate-500"
              }`}
            >
              {isLowTime ? "Sắp hết giờ!" : "Thời gian bay"}
            </span>
          </div>
          <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-slate-200 sm:w-40">
            <div
              className={`h-full transition-[width] duration-75 ${
                isLowTime ? "bg-rose-500" : "bg-sky-500"
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Right: Watering Score, Plants Count & Mute */}
        <div className="flex items-center gap-3 sm:gap-4">
          {hud.combo >= 2 && (
            <div className="hidden items-center gap-1 text-xs font-bold text-orange-600 sm:flex whitespace-nowrap">
              <Flame className="h-4 w-4" />
              <span className="font-mono tabular-nums">Chuỗi x{hud.combo}</span>
            </div>
          )}

          <div className="flex items-center gap-1.5 text-emerald-700">
            <Sprout className="h-4 w-4 shrink-0" />
            <span className="font-mono text-sm font-bold tabular-nums sm:text-base whitespace-nowrap">
              {hud.plantsWatered} cây
            </span>
          </div>

          <div className="hidden items-center gap-1 text-sky-700 sm:flex">
            <Droplets className="h-4 w-4 shrink-0" />
            <span className="font-mono text-sm font-bold tabular-nums sm:text-base whitespace-nowrap">
              +{hud.waterPoints}đ
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? "Bật âm thanh" : "Tắt âm thanh"}
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Subtle contextual prompt when hovering over thirsty plant */}
      {hud.nearbyThirstyCount > 0 && !hud.isSpraying && (
        <div className="mx-auto rounded-lg bg-sky-600 px-3.5 py-1 text-xs font-bold text-white shadow-sm">
          Đang ở trên cây khô! Nhấn giữ Space hoặc nút Phun nước để tưới
        </div>
      )}
    </div>
  );
}
