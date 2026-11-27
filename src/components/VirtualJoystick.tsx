import { useRef, useState } from "react";
import { Droplets } from "lucide-react";
import type { JoystickVector } from "./DroneArenaCanvas.tsx";

interface VirtualJoystickProps {
  joystickRef: React.MutableRefObject<JoystickVector>;
  touchSprayRef: React.MutableRefObject<boolean>;
  isSpraying: boolean;
}

export function VirtualJoystick({
  joystickRef,
  touchSprayRef,
  isSpraying,
}: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [sprayPressed, setSprayPressed] = useState(false);

  const maxRadius = 42;

  const updateStick = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    joystickRef.current = {
      x: dx / maxRadius,
      y: dy / maxRadius,
    };
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    joystickRef.current = { x: 0, y: 0 };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    resetStick();
  };

  const handleSprayStart = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    touchSprayRef.current = true;
    setSprayPressed(true);
  };

  const handleSprayEnd = () => {
    touchSprayRef.current = false;
    setSprayPressed(false);
  };

  const activeSpray = isSpraying || sprayPressed;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex items-end justify-between px-4 sm:px-6">
      {/* Left: Touch / Mouse Virtual Joystick */}
      <div className="pointer-events-auto flex flex-col items-center gap-1.5">
        <div
          ref={baseRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="application"
          aria-label="Cần điều khiển hướng bay drone"
          className="relative flex h-28 w-28 touch-none select-none items-center justify-center rounded-full border-2 border-white/90 bg-slate-900/35 shadow-lg sm:h-32 sm:w-32"
        >
          <div className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-white/45" />
          <div
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
            className="pointer-events-none flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-sky-500 shadow-md transition-transform duration-75"
          >
            <div className="h-3 w-3 rounded-full bg-white/90" />
          </div>
        </div>
        <span className="rounded-md bg-slate-900/65 px-2.5 py-0.5 text-xs font-medium text-white">
          Kéo để lái drone
        </span>
      </div>

      {/* Center: Compact Keyboard Hint (Desktop) */}
      <div className="hidden rounded-xl border border-slate-200 bg-white/95 px-4 py-2 text-xs font-medium text-slate-700 shadow-sm md:flex md:items-center md:gap-3">
        <span>Phím mũi tên / WASD: Bay</span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>Space: Phun nước</span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>Shift: Tăng tốc</span>
      </div>

      {/* Right: Ergonomic Water Spray Button */}
      <div className="pointer-events-auto flex flex-col items-center gap-1.5">
        <button
          type="button"
          onPointerDown={handleSprayStart}
          onPointerUp={handleSprayEnd}
          onPointerCancel={handleSprayEnd}
          onPointerLeave={handleSprayEnd}
          aria-label="Giữ để phun nước tưới cây"
          className={`flex h-24 w-24 touch-none select-none flex-col items-center justify-center gap-1 rounded-full border-4 font-bold shadow-lg transition-transform duration-100 sm:h-28 sm:w-28 ${
            activeSpray
              ? "scale-95 border-white bg-sky-600 text-white"
              : "border-white bg-sky-500 text-white hover:bg-sky-600"
          }`}
        >
          <Droplets className="h-8 w-8" />
          <span className="text-xs sm:text-sm whitespace-nowrap">Phun nước</span>
        </button>
        <span className="rounded-md bg-slate-900/65 px-2.5 py-0.5 text-xs font-medium text-white">
          Giữ nút / Space
        </span>
      </div>
    </div>
  );
}
