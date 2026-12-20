import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  BookOpen,
  Camera,
  Eye,
  Footprints,
  Hand,
  Pause,
  Waypoints,
} from 'lucide-react';
import { CameraMode, InteractTarget } from '../game/types';

interface TouchControlsProps {
  visible: boolean;
  cameraMode: CameraMode;
  target: InteractTarget | null;
  crouching: boolean;
  onMove: (x: number, y: number) => void;
  onLook: (dx: number, dy: number) => void;
  onToggleRun: (running: boolean) => void;
  onToggleCrouch: (crouching: boolean) => void;
  onJump: () => void;
  onToggleCamera: () => void;
  onFocusChange: (active: boolean) => void;
  onDustChange: (active: boolean) => void;
  onInteract: () => void;
  onOpenBoard: () => void;
  onOpenJournal: () => void;
  onPause: () => void;
}

const DEADZONE = 0.1;

export function TouchControls({
  visible,
  cameraMode,
  target,
  crouching,
  onMove,
  onLook,
  onToggleRun,
  onToggleCrouch,
  onJump,
  onToggleCamera,
  onFocusChange,
  onDustChange,
  onInteract,
  onOpenBoard,
  onOpenJournal,
  onPause,
}: TouchControlsProps) {
  const joyRef = useRef<HTMLDivElement>(null);
  const joyId = useRef<number | null>(null);
  const lookId = useRef<number | null>(null);
  const focusId = useRef<number | null>(null);
  const dustId = useRef<number | null>(null);
  const lookLast = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [running, setRunning] = useState(false);
  const [focusing, setFocusing] = useState(false);
  const [dusting, setDusting] = useState(false);

  const resetAll = useCallback(() => {
    joyId.current = null;
    lookId.current = null;
    focusId.current = null;
    dustId.current = null;
    setKnob((k) => (k.x === 0 && k.y === 0 ? k : { x: 0, y: 0 }));
    setFocusing(false);
    setDusting(false);
    setRunning(false);
    onMove(0, 0);
    onFocusChange(false);
    onDustChange(false);
    onToggleRun(false);
  }, [onDustChange, onFocusChange, onMove, onToggleRun]);

  // Reset stuck states when controls hide, window blurs, or app backgrounds
  useEffect(() => {
    if (!visible) {
      resetAll();
      return;
    }
    const onBlur = () => resetAll();
    const onVis = () => {
      if (document.hidden) resetAll();
    };
    // Safety net: if pointer capture could not be acquired (or the browser dropped it) a finger
    // lifted outside its control never reaches that element, which would leave it stuck.
    const onWindowRelease = (e: PointerEvent) => {
      if (joyId.current === e.pointerId) {
        joyId.current = null;
        setKnob((k) => (k.x === 0 && k.y === 0 ? k : { x: 0, y: 0 }));
        onMove(0, 0);
      }
      if (lookId.current === e.pointerId) lookId.current = null;
      if (focusId.current === e.pointerId) {
        focusId.current = null;
        setFocusing(false);
        onFocusChange(false);
      }
      if (dustId.current === e.pointerId) {
        dustId.current = null;
        setDusting(false);
        onDustChange(false);
      }
    };
    window.addEventListener('blur', onBlur);
    window.addEventListener('pagehide', onBlur);
    window.addEventListener('orientationchange', onBlur);
    window.addEventListener('pointerup', onWindowRelease);
    window.addEventListener('pointercancel', onWindowRelease);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('pagehide', onBlur);
      window.removeEventListener('orientationchange', onBlur);
      window.removeEventListener('pointerup', onWindowRelease);
      window.removeEventListener('pointercancel', onWindowRelease);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [onDustChange, onFocusChange, onMove, resetAll, visible]);

  // Stop dusting if target disappears or no longer needs dusting
  useEffect(() => {
    if (dusting && (!target || !target.needsDust)) {
      dustId.current = null;
      setDusting(false);
      onDustChange(false);
    }
  }, [dusting, onDustChange, target]);

  if (!visible) return null;

  const updateJoy = (clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const maxR = r.width * 0.36;
    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    const dist = Math.hypot(rawDx, rawDy);
    // Unit direction comes from the *unclamped* offset; only the visual knob is clamped to the ring.
    const ux = dist > 0.001 ? rawDx / dist : 0;
    const uy = dist > 0.001 ? rawDy / dist : 0;
    const knobDist = Math.min(dist, maxR);
    setKnob({ x: ux * knobDist, y: uy * knobDist });

    const norm = Math.min(1, dist / maxR);
    if (norm < DEADZONE) {
      onMove(0, 0);
      return;
    }
    // Rescale past deadzone with gentle quadratic curve for fine walking control
    const scaled = (norm - DEADZONE) / (1 - DEADZONE);
    const curved = scaled * (0.45 + 0.55 * scaled);
    onMove(ux * curved, uy * curved);
  };

  const releaseJoy = (pointerId: number) => {
    if (joyId.current !== pointerId) return;
    joyId.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const releaseLook = (pointerId: number) => {
    if (lookId.current !== pointerId) return;
    lookId.current = null;
  };

  const releaseFocus = (pointerId: number) => {
    if (focusId.current !== pointerId) return;
    focusId.current = null;
    setFocusing(false);
    onFocusChange(false);
  };

  const releaseDust = (pointerId: number) => {
    if (dustId.current !== pointerId) return;
    dustId.current = null;
    setDusting(false);
    onDustChange(false);
  };

  // Visibility is controlled solely by touch capability in App.tsx (works on BOTH Android phones AND tablets!)
  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 select-none touch-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Top-right compact quick actions with Android safe-area inset */}
      <div
        className="pointer-events-auto absolute flex gap-2"
        style={{
          top: 'max(12px, env(safe-area-inset-top))',
          right: 'max(12px, env(safe-area-inset-right))',
        }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          onClick={onToggleCamera}
          className="flex h-11 items-center gap-1 border border-white/30 bg-[#0b0b0e]/85 px-3 font-mono text-[10px] uppercase tracking-[0.12em] text-white active:bg-white active:text-black"
          aria-label="Toggle camera perspective"
        >
          <Camera className="h-3.5 w-3.5" />
          <span>{cameraMode === 'third' ? '3P' : '1P'}</span>
        </button>
        <button
          onClick={onOpenBoard}
          className="flex h-11 w-11 items-center justify-center border border-white/30 bg-[#0b0b0e]/85 text-white active:bg-white active:text-black"
          aria-label="Evidence board"
        >
          <Waypoints className="h-4 w-4" />
        </button>
        <button
          onClick={onOpenJournal}
          className="flex h-11 w-11 items-center justify-center border border-white/30 bg-[#0b0b0e]/85 text-white active:bg-white active:text-black"
          aria-label="Case journal"
        >
          <BookOpen className="h-4 w-4" />
        </button>
        <button
          onClick={onPause}
          className="flex h-11 w-11 items-center justify-center border border-white/30 bg-[#0b0b0e]/85 text-white active:bg-white active:text-black"
          aria-label="Pause"
        >
          <Pause className="h-4 w-4" />
        </button>
      </div>

      {/* Right-side invisible drag look pad (tracks single pointerId cleanly, respects top bar & action cluster) */}
      <div
        className="pointer-events-auto fixed bottom-0 right-0 w-[55%] touch-none"
        style={{
          top: 'calc(max(12px, env(safe-area-inset-top)) + 48px)',
        }}
        onPointerDown={(e) => {
          if (lookId.current !== null) return;
          if (e.pointerId === joyId.current || e.pointerId === focusId.current || e.pointerId === dustId.current) return;
          lookId.current = e.pointerId;
          lookLast.current = { x: e.clientX, y: e.clientY };
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }}
        onPointerMove={(e) => {
          if (lookId.current !== e.pointerId) return;
          const dx = e.clientX - lookLast.current.x;
          const dy = e.clientY - lookLast.current.y;
          lookLast.current = { x: e.clientX, y: e.clientY };
          onLook(dx * 1.15, dy * 1.15);
        }}
        onPointerUp={(e) => releaseLook(e.pointerId)}
        onPointerCancel={(e) => releaseLook(e.pointerId)}
        onLostPointerCapture={(e) => releaseLook(e.pointerId)}
      />

      {/* Left virtual joystick + Run / Crouch toggles respecting safe areas */}
      <div
        className="pointer-events-none fixed flex flex-col items-start gap-2.5"
        style={{
          bottom: 'max(18px, env(safe-area-inset-bottom))',
          left: 'max(18px, env(safe-area-inset-left))',
        }}
      >
        <div
          className="pointer-events-auto flex gap-2"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              const next = !running;
              setRunning(next);
              if (next && crouching) {
                onToggleCrouch(false);
              }
              onToggleRun(next);
            }}
            className={`flex h-10 items-center gap-1 border px-3 font-mono text-[10px] uppercase tracking-[0.12em] ${
              running ? 'border-white bg-white text-black' : 'border-white/30 bg-black/65 text-white'
            }`}
            aria-label="Toggle sprint"
            aria-pressed={running}
          >
            <Footprints className="h-3.5 w-3.5" /> Run
          </button>
          <button
            onClick={() => {
              const next = !crouching;
              if (next && running) {
                setRunning(false);
                onToggleRun(false);
              }
              onToggleCrouch(next);
            }}
            className={`h-10 border px-3 font-mono text-[10px] uppercase tracking-[0.12em] ${
              crouching ? 'border-white bg-white text-black' : 'border-white/30 bg-black/65 text-white'
            }`}
            aria-label="Toggle crouch"
            aria-pressed={crouching}
          >
            Low
          </button>
        </div>

        <div
          ref={joyRef}
          className="pointer-events-auto flex h-28 w-28 items-center justify-center rounded-full border border-white/35 bg-black/45 touch-none sm:h-32 sm:w-32"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (joyId.current !== null) return;
            joyId.current = e.pointerId;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            updateJoy(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (joyId.current !== e.pointerId) return;
            updateJoy(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => releaseJoy(e.pointerId)}
          onPointerCancel={(e) => releaseJoy(e.pointerId)}
          onLostPointerCapture={(e) => releaseJoy(e.pointerId)}
        >
          <div
            className="h-11 w-11 rounded-full border border-white/85 bg-white/30 transition-transform duration-75 sm:h-12 sm:w-12"
            style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          />
        </div>
      </div>

      {/* Bottom-right Jump, Focus, Interact/Dust cluster respecting safe areas */}
      <div
        className="pointer-events-auto fixed flex flex-col items-end gap-2.5"
        style={{
          bottom: 'max(18px, env(safe-area-inset-bottom))',
          right: 'max(18px, env(safe-area-inset-right))',
        }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex gap-2.5">
          <button
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/35 bg-black/65 text-white active:bg-white active:text-black touch-none sm:h-14 sm:w-14"
            aria-label="Jump"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
          <button
            onPointerDown={(e) => {
              e.stopPropagation();
              if (focusId.current !== null) return;
              focusId.current = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              setFocusing(true);
              onFocusChange(true);
            }}
            onPointerUp={(e) => releaseFocus(e.pointerId)}
            onPointerCancel={(e) => releaseFocus(e.pointerId)}
            onLostPointerCapture={(e) => releaseFocus(e.pointerId)}
            className={`flex h-12 w-12 items-center justify-center rounded-full border touch-none sm:h-14 sm:w-14 ${
              focusing ? 'border-white bg-white text-black' : 'border-white/35 bg-black/65 text-white'
            }`}
            aria-label="Forensic focus"
            aria-pressed={focusing}
          >
            <Eye className="h-5 w-5" />
          </button>
        </div>

        <button
          disabled={!target}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (!target) return;
            if (target.needsDust) {
              if (dustId.current !== null) return;
              dustId.current = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
              setDusting(true);
              onDustChange(true);
            } else {
              onInteract();
            }
          }}
          onPointerUp={(e) => releaseDust(e.pointerId)}
          onPointerCancel={(e) => releaseDust(e.pointerId)}
          onLostPointerCapture={(e) => releaseDust(e.pointerId)}
          className={`flex h-16 w-16 flex-col items-center justify-center rounded-full border font-mono text-[9px] uppercase tracking-[0.14em] touch-none sm:h-[72px] sm:w-[72px] ${
            target
              ? dusting
                ? 'border-white bg-white/80 text-black'
                : 'border-white bg-white text-black shadow-[0_0_24px_rgba(255,255,255,0.28)]'
              : 'border-white/20 bg-black/50 text-white/35'
          }`}
          aria-label="Interact"
        >
          <Hand className="mb-0.5 h-5 w-5" />
          {target?.needsDust ? 'DUST' : 'ACT'}
        </button>
      </div>
    </div>
  );
}
