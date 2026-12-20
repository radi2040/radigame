import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronRight,
  Crosshair,
  Download,
  FileText,
  Fingerprint,
  FolderOpen,
  Lock,
  MapPin,
  Save,
  Shield,
  Sliders,
  Smartphone,
  Terminal,
  ToggleLeft,
  ToggleRight,
  Unlock,
  X,
} from 'lucide-react';
import { CityMapView } from './CityMapView';
import {
  CHARACTERS,
  DEDUCTIONS,
  DISTRICTS,
  DOORS,
  ENDINGS,
  EVIDENCE_LIST,
  FLAG_NOTES,
  LOCATIONS,
  MISSIONS,
  RELAY_SOLUTION,
  TERMINAL_LOGS,
  TERMINALS,
  getActiveMission,
} from '../game/storyData';
import {
  CameraMode,
  DialogueChoice,
  DialogueNode,
  EndingDef,
  EvidenceDef,
  GameSettings,
  LocationId,
  SaveSlotSummary,
  SaveState,
} from '../game/types';
import {
  computeDeductionFeedback,
  evaluateEndingConsequences,
  evaluateSideLeads,
  getCharacterStance,
  getCharacterTrustScore,
  getDiscoveredRelations,
  getDoorUnlockReason,
  getOpenQuestions,
  isDoorUnlocked,
} from '../game/caseLogic';
import { noirAudio } from '../game/audio';

const MODAL_BACKDROP =
  'fixed inset-0 z-40 flex items-center justify-center bg-[#060608]/92 p-3 sm:p-6 pt-safe pb-safe pl-safe pr-safe';
const PANEL =
  'relative w-full max-h-[90dvh] border border-white/25 bg-[#0b0b0e] text-[#f2f2f0] shadow-[0_0_80px_rgba(0,0,0,0.95)]';
const LABEL_MONO = 'font-mono text-[10px] uppercase tracking-[0.26em] text-white/55';
const BTN_GHOST =
  'border border-white/30 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-white/85 transition hover:border-white hover:bg-white hover:text-black disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-white/85 cursor-pointer';
const BTN_PRIMARY =
  'border border-white bg-white px-5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-black transition hover:bg-white/85 disabled:opacity-35 cursor-pointer';

export function ChaptersModal({ onClose, onPlay }: { onClose: () => void; onPlay: () => void }) {
  const chapters = [
    {
      num: 'I',
      title: 'The Quiet Departure',
      status: 'Playable · Full Case',
      note: 'Thirteen interconnected streets, river crossings, and interiors across Paris 2054 — including Tour Méridien Plaza, Boulevard Saint-Méridien, Pont de l’Éclipse, Ivry Sector 02, and four hidden rooms. Features 35 clues, 11 deductions, 8 witnesses & suspects, 4 optional side leads, 7 terminals, a relay puzzle, and 3 endings.',
      active: true,
    },
  ];
  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${PANEL} max-w-2xl overflow-y-auto noir-scrollbar p-5 sm:p-8`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-start justify-between border-b border-white/15 pb-4">
          <div>
            <p className={LABEL_MONO}>Case Archive · 54-1109</p>
            <h2 className="mt-1 font-display text-2xl tracking-[0.14em]">CHAPTERS</h2>
          </div>
          <button onClick={onClose} className="p-1 text-white/60 hover:text-white cursor-pointer" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-3">
          {chapters.map((c) => (
            <div
              key={c.num}
              className={`border p-4 ${c.active ? 'border-white/70 bg-white/[0.04]' : 'border-white/15 opacity-70'}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-lg tracking-[0.12em]">
                  CHAPTER {c.num} — {c.title}
                </span>
                <span className={LABEL_MONO}>{c.status}</span>
              </div>
              <p className="mt-2 font-body text-sm text-white/70">{c.note}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.18em] text-white/45">
          This release contains the complete Chapter I investigation.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button onClick={onClose} className={BTN_GHOST}>Close</button>
          <button onClick={onPlay} className={BTN_PRIMARY}>Enter Chapter I</button>
        </div>
      </div>
    </div>
  );
}

export function SettingsModal({
  settings,
  onChange,
  onClose,
}: {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}) {
  const upd = <K extends keyof GameSettings>(k: K, v: GameSettings[K]) => onChange({ ...settings, [k]: v });

  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${PANEL} max-w-xl overflow-y-auto noir-scrollbar p-5 sm:p-8`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-start justify-between border-b border-white/15 pb-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-4 w-4 text-white/70" />
            <div>
              <p className={LABEL_MONO}>Audio · Optics · Camera</p>
              <h2 className="mt-0.5 font-display text-2xl tracking-[0.14em]">SETTINGS</h2>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-white/60 hover:text-white cursor-pointer" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          {[
            { key: 'masterVolume' as const, label: 'Master Volume' },
            { key: 'musicVolume' as const, label: 'Dark Renaissance Music' },
            { key: 'ambienceVolume' as const, label: 'Storm & City Ambience' },
            { key: 'sfxVolume' as const, label: 'Foley & SFX' },
            { key: 'mouseSensitivity' as const, label: 'Look Sensitivity', min: 0.4, max: 2.0 },
          ].map((s) => (
            <div key={s.key}>
              <div className="mb-1.5 flex justify-between">
                <span className={LABEL_MONO}>{s.label}</span>
                <span className="font-mono text-xs text-white/80">
                  {s.key === 'mouseSensitivity'
                    ? `${settings[s.key].toFixed(1)}×`
                    : `${Math.round(settings[s.key] * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={s.min ?? 0}
                max={s.max ?? 1}
                step={0.05}
                value={settings[s.key]}
                onChange={(e) => upd(s.key, parseFloat(e.target.value))}
                className="h-1.5 w-full cursor-pointer appearance-none bg-white/25 accent-white"
              />
            </div>
          ))}

          <div className="grid grid-cols-1 gap-3 border-t border-white/15 pt-4 sm:grid-cols-2">
            <div>
              <p className={`${LABEL_MONO} mb-2`}>Camera Perspective</p>
              <div className="flex gap-2">
                {(['third', 'first'] as CameraMode[]).map((cm) => (
                  <button
                    key={cm}
                    onClick={() => upd('cameraMode', cm)}
                    className={`flex-1 border px-2 py-2 font-mono text-[10px] uppercase tracking-[0.16em] cursor-pointer ${
                      settings.cameraMode === cm
                        ? 'border-white bg-white text-black'
                        : 'border-white/25 text-white/75 hover:border-white/60'
                    }`}
                  >
                    {cm === 'third' ? '3rd Person' : '1st Person'}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className={`${LABEL_MONO} mb-2`}>Graphics Preset</p>
              <div className="flex gap-1.5">
                {(['low', 'medium', 'high'] as const).map((q) => (
                  <button
                    key={q}
                    onClick={() => upd('quality', q)}
                    className={`flex-1 border px-2 py-2 font-mono text-[10px] uppercase tracking-[0.14em] cursor-pointer ${
                      settings.quality === q
                        ? 'border-white bg-white text-black'
                        : 'border-white/25 text-white/75 hover:border-white/60'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="font-mono text-[10px] text-white/45">
            Low disables post-processing & secondary lights for older Android GPUs. Medium keeps monochrome grade without bloom. High enables bloom & dynamic shadows.
          </p>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              onClick={() => upd('muted', !settings.muted)}
              className={`border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] cursor-pointer ${
                settings.muted ? 'border-white bg-white text-black' : 'border-white/25 text-white/75'
              }`}
              aria-pressed={Boolean(settings.muted)}
            >
              Audio: {settings.muted ? 'MUTED' : 'ON'}
            </button>
            <button
              onClick={() => upd('adaptiveQuality', !settings.adaptiveQuality)}
              className={`border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] cursor-pointer ${
                settings.adaptiveQuality ? 'border-white bg-white/10 text-white' : 'border-white/20 text-white/50'
              }`}
              aria-pressed={settings.adaptiveQuality}
            >
              Adaptive Scale: {settings.adaptiveQuality ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => upd('filmGrain', !settings.filmGrain)}
              className={`border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] cursor-pointer ${
                settings.filmGrain ? 'border-white bg-white/10 text-white' : 'border-white/20 text-white/50'
              }`}
              aria-pressed={settings.filmGrain}
            >
              Film Grain: {settings.filmGrain ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => upd('invertY', !settings.invertY)}
              className={`border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] cursor-pointer ${
                settings.invertY ? 'border-white bg-white/10 text-white' : 'border-white/20 text-white/50'
              }`}
              aria-pressed={settings.invertY}
            >
              Invert Look Y: {settings.invertY ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button onClick={onClose} className={BTN_PRIMARY}>Done</button>
        </div>
      </div>
    </div>
  );
}

export function ControlsModal({ onClose }: { onClose: () => void }) {
  const rows = [
    ['W A S D / Arrows', 'Move Inspector Vasseur'],
    ['Mouse / Drag', 'Look around (click viewport to lock)'],
    ['Shift', 'Sprint through rain & corridors'],
    ['C', 'Crouch & slow footstep cadence'],
    ['Space', 'Jump / step up curbs & dais'],
    ['V', 'Toggle Third-Person / First-Person Camera'],
    ['E', 'Interact / Open Door / Hold to Dust Prints'],
    ['Q (Hold)', 'Forensic Focus — highlight clues & markers'],
    ['B', 'Open Evidence & Deduction Board'],
    ['J / M', 'Open Case Journal, Map & Save Slots'],
    ['Esc', 'Pause / Close Active Overlay'],
  ];
  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${PANEL} max-w-xl overflow-y-auto noir-scrollbar p-5 sm:p-8`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-start justify-between border-b border-white/15 pb-4">
          <div>
            <p className={LABEL_MONO}>Field Manual · Desktop & Touch</p>
            <h2 className="mt-1 font-display text-2xl tracking-[0.14em]">CONTROLS</h2>
          </div>
          <button onClick={onClose} className="p-1 text-white/60 hover:text-white cursor-pointer" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="divide-y divide-white/10">
          {rows.map(([key, desc]) => (
            <div key={key} className="flex items-center justify-between gap-4 py-2.5 text-sm">
              <span className="border border-white/30 bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] text-white">
                {key}
              </span>
              <span className="text-right font-body text-white/75">{desc}</span>
            </div>
          ))}
        </div>
        <div className="mt-5 flex justify-end">
          <button onClick={onClose} className={BTN_PRIMARY}>Close</button>
        </div>
      </div>
    </div>
  );
}

export function AboutModal({
  onClose,
  canInstall,
  isInstalled,
  isIOS,
  onInstall,
}: {
  onClose: () => void;
  canInstall: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstall: () => void;
}) {
  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${PANEL} max-w-2xl overflow-y-auto noir-scrollbar p-5 sm:p-8`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-start justify-between border-b border-white/15 pb-4">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-4 w-4 text-white/75" />
            <div>
              <p className={LABEL_MONO}>PWA · Capacitor Android (com.blackveil.noir)</p>
              <h2 className="mt-0.5 font-display text-2xl tracking-[0.14em]">ABOUT & INSTALL</h2>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-white/60 hover:text-white cursor-pointer" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="font-body text-sm leading-relaxed text-white/75">
          <strong>Renaissance: Black Veil — Chapter One</strong> is a 100% procedural WebGL neo-noir detective thriller set in Paris, 2054.
          Thirteen interconnected streets, riverfront districts, and brutalist interiors with an interactive fog-of-war city map, instanced skylines, ambient traffic &amp; crowds, 35 forensic clues (core &amp; optional), 11 deductions, 4 side leads, 7 terminals, and 3 endings run completely offline with zero external art or audio files.
        </p>

        {canInstall && !isInstalled && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border border-white/35 bg-white/[0.04] p-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em]">Install App Locally</p>
              <p className="mt-0.5 text-xs text-white/60">Run fullscreen with offline asset caching.</p>
            </div>
            <button onClick={onInstall} className={`${BTN_PRIMARY} flex items-center gap-2`}>
              <Download className="h-3.5 w-3.5" /> Install
            </button>
          </div>
        )}

        {isIOS && !isInstalled && (
          <div className="mt-4 border border-white/25 bg-white/[0.03] p-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-white">Install on iPhone / iPad</p>
            <p className="mt-1 font-body text-xs text-white/70">
              Tap the Safari <strong>Share</strong> icon, then choose <strong>Add to Home Screen</strong>.
            </p>
          </div>
        )}

        <div className="mt-5 space-y-3 font-mono text-[11px] text-white/70">
          <div className="border border-white/15 p-3.5">
            <p className="text-white uppercase tracking-[0.2em]">Native Android Build (Capacitor)</p>
            <p className="mt-1.5 text-white/60">npm run build &amp;&amp; npx cap sync android &amp;&amp; npx cap open android</p>
            <p className="mt-1 text-white/45">Requires Java 17/21 + Android SDK (see ANDROID_BUILD.md). No APK is downloaded from this browser prompt.</p>
          </div>
          <div className="border border-white/15 p-3.5">
            <p className="text-white uppercase tracking-[0.2em]">Offline Web App (PWA)</p>
            <p className="mt-1.5 text-white/60">Use &ldquo;Install App&rdquo; above in supported browsers to cache the game offline and launch fullscreen.</p>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button onClick={onClose} className={BTN_PRIMARY}>Close</button>
        </div>
      </div>
    </div>
  );
}

export function KeypadModal({
  title,
  subtitle,
  expectedCode,
  onSuccess,
  onClose,
}: {
  title: string;
  subtitle: string;
  expectedCode: string;
  onSuccess: () => void;
  onClose: () => void;
}) {
  const [digits, setDigits] = useState('');
  const [status, setStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const submitCode = (code: string) => {
    if (code === expectedCode) {
      setStatus('ok');
      noirAudio.playKeypadBeep(true, false);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => onSuccess(), 450);
    } else {
      setStatus('err');
      noirAudio.playKeypadBeep(false, true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setDigits('');
        setStatus('idle');
      }, 520);
    }
  };

  const pressDigit = (d: string) => {
    if (status !== 'idle') return;
    if (d === 'C') {
      setDigits('');
      noirAudio.playKeypadBeep(false, false);
      return;
    }
    if (d === '⌫') {
      setDigits((prev) => prev.slice(0, -1));
      noirAudio.playKeypadBeep(false, false);
      return;
    }
    if (digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    noirAudio.playKeypadBeep(false, false);
    if (next.length === 4) submitCode(next);
  };

  const pressDigitRef = useRef(pressDigit);
  pressDigitRef.current = pressDigit;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        pressDigitRef.current(e.key);
      } else if (e.key === 'Backspace') {
        pressDigitRef.current('⌫');
      } else if (e.key.toLowerCase() === 'c') {
        pressDigitRef.current('C');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];

  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${PANEL} max-w-xs overflow-y-auto noir-scrollbar p-5 sm:p-6`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between">
          <div>
            <p className={LABEL_MONO}>Security Lock</p>
            <h2 className="mt-1 font-display text-lg tracking-[0.12em]">{title}</h2>
            <p className="mt-0.5 text-xs text-white/55">{subtitle}</p>
          </div>
          <button onClick={onClose} className="p-1 text-white/60 hover:text-white cursor-pointer" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          className={`mb-4 flex h-14 items-center justify-center gap-4 border font-mono text-2xl tracking-[0.35em] ${
            status === 'ok'
              ? 'border-white bg-white text-black'
              : status === 'err'
                ? 'border-white/80 bg-white/10 text-white'
                : 'border-white/25 bg-black/60 text-white'
          }`}
        >
          {[0, 1, 2, 3].map((i) => (
            <span key={i}>{digits[i] ?? '·'}</span>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {keys.map((k) => (
            <button
              key={k}
              onClick={() => pressDigit(k)}
              className="border border-white/25 bg-white/[0.03] py-3 font-mono text-base text-white transition hover:border-white hover:bg-white hover:text-black cursor-pointer"
            >
              {k}
            </button>
          ))}
        </div>
        <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
          {status === 'ok' ? 'Access Granted' : status === 'err' ? 'Code Rejected' : 'Enter 4-Digit Pin'}
        </p>
      </div>
    </div>
  );
}

export function RelayPuzzleModal({
  alreadySolved,
  onSolved,
  onClose,
}: {
  alreadySolved: boolean;
  onSolved: () => void;
  onClose: () => void;
}) {
  const labels = [
    { id: 'BUS-A', desc: 'Main traction power feed' },
    { id: 'AUX', desc: 'Drainage heater bypass (drain)' },
    { id: 'COIL', desc: 'Sub-Seine relay transformer' },
    { id: 'SEAL', desc: 'East bulkhead magnetic latch' },
  ];
  const [switches, setSwitches] = useState<boolean[]>(
    alreadySolved ? [...RELAY_SOLUTION] : [false, true, false, false]
  );
  const [solved, setSolved] = useState(alreadySolved);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const toggle = (idx: number) => {
    if (solved) return;
    const next = [...switches];
    next[idx] = !next[idx];
    setSwitches(next);
    noirAudio.playRelaySwitch(next[idx]);

    const match = RELAY_SOLUTION.every((val, i) => next[i] === val);
    if (match) {
      setSolved(true);
      noirAudio.playDeductionChord();
      timerRef.current = window.setTimeout(() => {
        onSolved();
      }, 650);
    }
  };

  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${PANEL} max-w-md overflow-y-auto noir-scrollbar p-5 sm:p-6`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between border-b border-white/15 pb-3">
          <div>
            <p className={LABEL_MONO}>Substation Junction · Ligne 14</p>
            <h2 className="mt-1 font-display text-xl tracking-[0.14em]">RELAY BREAKER PANEL</h2>
          </div>
          <button onClick={onClose} className="p-1 text-white/60 hover:text-white cursor-pointer" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 font-body text-xs text-white/65">
          Route emergency power to unseal the Lab Bulkhead. Isolate the auxiliary drain breaker while keeping the primary coil and latch energized.
        </p>

        <div className="space-y-2.5">
          {labels.map((l, i) => {
            const on = switches[i];
            return (
              <button
                key={l.id}
                onClick={() => toggle(i)}
                className={`flex w-full items-center justify-between border px-4 py-3 text-left transition cursor-pointer ${
                  on
                    ? 'border-white bg-white/[0.12] text-white'
                    : 'border-white/20 bg-black/50 text-white/60 hover:border-white/50'
                }`}
              >
                <div>
                  <span className="font-mono text-sm tracking-[0.2em]">{l.id}</span>
                  <p className="mt-0.5 text-[11px] text-white/55">{l.desc}</p>
                </div>
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em]">
                  <span>{on ? 'LIVE' : 'OFF'}</span>
                  {on ? <ToggleRight className="h-6 w-6 text-white" /> : <ToggleLeft className="h-6 w-6 text-white/45" />}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-4">
          <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em]">
            {solved ? (
              <>
                <Unlock className="h-4 w-4 text-white" /> Bulkhead Unsealed
              </>
            ) : (
              <>
                <Lock className="h-4 w-4 text-white/50" /> Pattern Offline
              </>
            )}
          </span>
          <button onClick={onClose} className={BTN_GHOST}>Close</button>
        </div>
      </div>
    </div>
  );
}

export function TerminalModal({
  terminalId,
  onClose,
}: {
  terminalId: string;
  onClose: () => void;
}) {
  const def = TERMINALS.find((t) => t.id === terminalId) ?? TERMINALS[0];
  const [selectedIdx, setSelectedIdx] = useState(0);
  useEffect(() => {
    setSelectedIdx(0);
  }, [terminalId]);

  const isDistricts = def.mode === 'districts';
  const logs = def.mode === 'districts' ? [] : TERMINAL_LOGS[def.mode];

  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${PANEL} flex max-h-[86dvh] max-w-4xl flex-col overflow-hidden`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-white/20 bg-white/[0.03] px-5 py-4">
          <div className="flex items-center gap-3">
            <Terminal className="h-4 w-4 text-white/75" />
            <div>
              <p className={LABEL_MONO}>{def.subtitle}</p>
              <h2 className="font-display text-lg tracking-[0.14em]">{def.title}</h2>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-white/60 hover:text-white cursor-pointer" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 overflow-hidden md:grid-cols-[260px_1fr]">
          <div className="overflow-y-auto noir-scrollbar border-b border-white/15 md:border-b-0 md:border-r">
            {isDistricts
              ? DISTRICTS.map((d, i) => (
                  <button
                    key={d.id}
                    onClick={() => {
                      noirAudio.playTerminalClick();
                      setSelectedIdx(i);
                    }}
                    className={`flex w-full items-center justify-between border-b border-white/10 px-4 py-3 text-left transition cursor-pointer ${
                      i === selectedIdx ? 'bg-white text-black' : 'text-white/75 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-70">
                        SECTOR {d.numeral}
                      </p>
                      <p className="text-xs font-medium">{d.name}</p>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                  </button>
                ))
              : logs.map((l, i) => (
                  <button
                    key={l.id}
                    onClick={() => {
                      noirAudio.playTerminalClick();
                      setSelectedIdx(i);
                    }}
                    className={`flex w-full items-center justify-between border-b border-white/10 px-4 py-3 text-left transition cursor-pointer ${
                      i === selectedIdx ? 'bg-white text-black' : 'text-white/75 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-70">
                        {l.code} · {l.clearance}
                      </p>
                      <p className="text-xs font-medium">{l.title}</p>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                  </button>
                ))}
          </div>

          <div className="overflow-y-auto noir-scrollbar p-5 sm:p-6">
            {isDistricts ? (
              (() => {
                const d = DISTRICTS[selectedIdx] ?? DISTRICTS[0];
                return (
                  <div className="space-y-4">
                    <div className="border-b border-white/15 pb-3">
                      <p className={LABEL_MONO}>
                        Sector {d.numeral} · {d.classification}
                      </p>
                      <h3 className="mt-1 font-display text-2xl tracking-[0.1em]">{d.name}</h3>
                      <p className="mt-1 font-mono text-xs text-white/65">Status: {d.status}</p>
                    </div>
                    <div>
                      <p className={LABEL_MONO}>Architecture</p>
                      <p className="mt-1 font-body text-sm text-white/80">{d.architecture}</p>
                    </div>
                    <div className="border border-white/20 bg-white/[0.03] p-4">
                      <p className={LABEL_MONO}>Intercepted Log</p>
                      <p className="mt-1.5 font-body text-sm leading-relaxed text-white/90">{d.log}</p>
                    </div>
                    <p className="font-mono text-[11px] text-white/55">
                      Surveillance: {d.surveillanceNote}
                    </p>
                  </div>
                );
              })()
            ) : (
              (() => {
                const l = logs[selectedIdx] ?? logs[0];
                if (!l) return null;
                return (
                  <div className="space-y-4">
                    <div className="border-b border-white/15 pb-3">
                      <p className={LABEL_MONO}>
                        {l.code} · {l.timestamp} · CLEARANCE {l.clearance}
                      </p>
                      <h3 className="mt-1 font-display text-2xl tracking-[0.1em]">{l.title}</h3>
                    </div>
                    <div className="border border-white/25 bg-white/[0.04] p-5">
                      <p className="font-mono text-xs leading-relaxed text-white/90">{l.body}</p>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function EvidenceBoardModal({
  save,
  onUnlockDeduction,
  onClose,
}: {
  save: SaveState;
  onUnlockDeduction: (id: string) => void;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [revealedHints, setRevealedHints] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string>('Select any two items to link a deduction.');
  const boardRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [lines, setLines] = useState<Array<{ id: string; x1: number; y1: number; x2: number; y2: number }>>([]);

  const collected = EVIDENCE_LIST.filter((e) => save.collectedEvidence.includes(e.id));
  const openQuestions = getOpenQuestions(save);

  const recomputeLines = useCallback(() => {
    const root = boardRef.current;
    if (!root) return;
    const rr = root.getBoundingClientRect();
    const next: Array<{ id: string; x1: number; y1: number; x2: number; y2: number }> = [];
    for (const d of DEDUCTIONS) {
      if (!save.unlockedDeductions.includes(d.id)) continue;
      const a = cardRefs.current[d.pair[0]];
      const b = cardRefs.current[d.pair[1]];
      if (!a || !b) continue;
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      next.push({
        id: d.id,
        x1: ra.left - rr.left + ra.width / 2,
        y1: ra.top - rr.top + ra.height / 2,
        x2: rb.left - rr.left + rb.width / 2,
        y2: rb.top - rr.top + rb.height / 2,
      });
    }
    setLines((prev) => {
      if (
        prev.length === next.length &&
        prev.every(
          (l, i) =>
            l.id === next[i].id &&
            Math.abs(l.x1 - next[i].x1) < 0.5 &&
            Math.abs(l.y1 - next[i].y1) < 0.5 &&
            Math.abs(l.x2 - next[i].x2) < 0.5 &&
            Math.abs(l.y2 - next[i].y2) < 0.5
        )
      ) {
        return prev;
      }
      return next;
    });
  }, [save.unlockedDeductions]);

  useLayoutEffect(() => {
    recomputeLines();
    const root = boardRef.current;
    if (!root || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(recomputeLines);
    ro.observe(root);
    return () => ro.disconnect();
  }, [recomputeLines, save.collectedEvidence]);

  const handleCardClick = (id: string) => {
    if (selected.includes(id)) {
      setSelected(selected.filter((x) => x !== id));
      setFeedback('Selection cleared. Choose two clues to test a connection.');
      return;
    }
    const next = [...selected, id];
    if (next.length < 2) {
      const ev = EVIDENCE_LIST.find((e) => e.id === id);
      setSelected(next);
      setFeedback(
        ev
          ? `Selected: ${ev.title} — choose a second clue that confirms, contradicts, or links to it.`
          : 'Select a second piece of evidence to test a link.'
      );
      return;
    }
    const [a, b] = next;
    const res = computeDeductionFeedback(a, b, save);
    if (res.kind === 'exact' && res.matched && !save.unlockedDeductions.includes(res.matched)) {
      onUnlockDeduction(res.matched);
    }
    setFeedback(res.message);
    setSelected([]);
  };

  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${PANEL} flex max-h-[88dvh] max-w-5xl flex-col overflow-hidden`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-white/20 px-5 py-3.5 sm:px-6 sm:py-4">
          <div>
            <p className={LABEL_MONO}>
              Evidence {collected.length}/{EVIDENCE_LIST.length} · Deductions {save.unlockedDeductions.length}/{DEDUCTIONS.length}
            </p>
            <h2 className="mt-0.5 font-display text-xl tracking-[0.14em]">DEDUCTION BOARD</h2>
          </div>
          <button onClick={onClose} className="p-1 text-white/60 hover:text-white cursor-pointer" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-white/10 bg-white/[0.03] px-5 py-2.5 font-mono text-[11px] text-white/80 sm:px-6">
          {feedback}
        </div>

        <div className="grid flex-1 grid-cols-1 overflow-y-auto noir-scrollbar md:grid-cols-[1fr_300px]">
          <div ref={boardRef} className="relative p-5">
            <svg className="pointer-events-none absolute inset-0 h-full w-full" style={{ zIndex: 0 }}>
              {lines.map((l) => (
                <line
                  key={l.id}
                  x1={l.x1}
                  y1={l.y1}
                  x2={l.x2}
                  y2={l.y2}
                  stroke="rgba(245,245,242,0.58)"
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                />
              ))}
            </svg>

            {collected.length === 0 ? (
              <div className="py-16 text-center font-mono text-xs uppercase tracking-[0.2em] text-white/45">
                No evidence collected yet. Sweep the plaza to gather physical clues.
              </div>
            ) : (
              <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {collected.map((ev) => {
                  const isSel = selected.includes(ev.id);
                  const isDusted = save.dustedEvidence.includes(ev.id);
                  const rels = getDiscoveredRelations(ev.id, save).filter((r) => r.discovered);
                  return (
                    <button
                      key={ev.id}
                      ref={(el) => {
                        cardRefs.current[ev.id] = el;
                      }}
                      onClick={() => handleCardClick(ev.id)}
                      className={`border p-3.5 text-left transition cursor-pointer ${
                        isSel
                          ? 'border-white bg-white text-black'
                          : 'border-white/25 bg-[#0e0e12] text-white hover:border-white/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-mono text-[9px] uppercase tracking-[0.2em] ${isSel ? 'text-black/60' : 'text-white/45'}`}>
                          {ev.category}{ev.optional ? ' · optional' : ''}
                        </span>
                        {ev.dustable && (
                          <Fingerprint className={`h-3.5 w-3.5 ${isDusted ? '' : 'opacity-30'}`} />
                        )}
                      </div>
                      <p className="mt-1.5 font-display text-sm tracking-[0.08em]">{ev.title}</p>
                      <p className={`mt-1 text-xs ${isSel ? 'text-black/75' : 'text-white/60'}`}>{ev.summary}</p>
                      {rels.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {rels.slice(0, 2).map((r) => (
                            <span
                              key={`${ev.id}_${r.rel.targetId}`}
                              className={`border px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.14em] ${
                                isSel ? 'border-black/35 text-black/80' : 'border-white/20 text-white/60'
                              }`}
                            >
                              {r.rel.kind}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {openQuestions.length > 0 && (
              <div className="relative z-10 mt-6 border-t border-white/15 pt-4">
                <p className={`${LABEL_MONO} mb-2.5`}>Open Investigation Questions</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {openQuestions.slice(0, 6).map((oq) => (
                    <div key={oq.id} className="border border-white/15 bg-black/50 p-2.5">
                      <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-white/45">
                        {oq.priority === 'optional' ? 'Optional Lead' : 'Core Question'} · {LOCATIONS[oq.locationHint].name}
                      </p>
                      <p className="mt-1 font-body text-xs text-white/80">{oq.question}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-white/15 bg-black/40 p-5 md:border-l md:border-t-0">
            <p className={`${LABEL_MONO} mb-3`}>Threads &amp; Deductions</p>
            <div className="space-y-3">
              {DEDUCTIONS.map((d) => {
                const ok = save.unlockedDeductions.includes(d.id);
                const hintOpen = revealedHints.includes(d.id);
                const tA = EVIDENCE_LIST.find((e) => e.id === d.pair[0])?.title ?? d.pair[0];
                const tB = EVIDENCE_LIST.find((e) => e.id === d.pair[1])?.title ?? d.pair[1];
                return (
                  <div
                    key={d.id}
                    className={`border p-3 ${ok ? 'border-white/55 bg-white/[0.05]' : 'border-white/12 opacity-75'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.18em]">
                        {ok ? d.title : d.optional ? 'Optional Thread' : 'Locked Thread'}
                      </span>
                      {ok && <Check className="h-3.5 w-3.5 text-white" />}
                    </div>
                    {ok && (
                      <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-white/55">
                        {tA} ↔ {tB}
                      </p>
                    )}
                    <p className="mt-1.5 text-xs leading-relaxed text-white/70">
                      {ok
                        ? d.insight
                        : hintOpen && d.hint
                          ? d.hint
                          : 'Link two corroborating evidence cards on the board.'}
                    </p>
                    {!ok && d.hint && (
                      <button
                        onClick={() =>
                          setRevealedHints((prev) =>
                            prev.includes(d.id) ? prev.filter((x) => x !== d.id) : [...prev, d.id]
                          )
                        }
                        className="mt-2 font-mono text-[9px] uppercase tracking-[0.18em] text-white/55 underline underline-offset-4 hover:text-white cursor-pointer"
                      >
                        {hintOpen ? 'Hide Hint' : 'Show Hint'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function JournalModal({
  save,
  saveSlots,
  onSaveSlot,
  onLoadSlot,
  onTravel,
  onOpenCloseCase,
  onClose,
}: {
  save: SaveState;
  saveSlots: SaveSlotSummary[];
  onSaveSlot: (slotId: string, label: string) => void;
  onLoadSlot: (slotId: string) => void;
  onTravel: (loc: LocationId) => void;
  onOpenCloseCase: () => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'missions' | 'leads' | 'map' | 'evidence' | 'saves'>('missions');
  const activeMission = getActiveMission(save);
  const sideLeads = evaluateSideLeads(save);
  const completedLeadCount = sideLeads.filter((l) => l.completed).length;

  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${PANEL} flex max-h-[88dvh] max-w-4xl flex-col overflow-hidden`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-white/20 px-6 py-4">
          <div>
            <p className={LABEL_MONO}>Inspector Julien Vasseur · Case 54-1109</p>
            <h2 className="mt-0.5 font-display text-xl tracking-[0.14em]">CASE JOURNAL</h2>
          </div>
          <button onClick={onClose} className="p-1 text-white/60 hover:text-white cursor-pointer" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap border-b border-white/15 bg-white/[0.02]">
          {(
            [
              ['missions', 'Objectives', Shield],
              ['leads', `Side Leads (${completedLeadCount}/${sideLeads.length})`, Fingerprint],
              ['map', 'City Map', MapPin],
              ['evidence', `Evidence (${save.collectedEvidence.length}/${EVIDENCE_LIST.length})`, FileText],
              ['saves', 'Save / Load', Save],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 border-b-2 px-3.5 py-3 font-mono text-[10px] uppercase tracking-[0.18em] transition cursor-pointer ${
                tab === id
                  ? 'border-white bg-white/[0.06] text-white'
                  : 'border-transparent text-white/55 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto noir-scrollbar p-5 sm:p-6">
          {tab === 'missions' && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                {MISSIONS.map((m) => {
                  const isActive = m.id === activeMission.id;
                  const isDone = m.index < activeMission.index;
                  return (
                    <div
                      key={m.id}
                      className={`border p-4 ${
                        isActive
                          ? 'border-white bg-white/[0.06]'
                          : isDone
                            ? 'border-white/20 opacity-65'
                            : 'border-white/12 opacity-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] uppercase tracking-[0.2em]">
                          {String(m.index).padStart(2, '0')} · {m.title}
                        </span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/70">
                          {isDone ? 'DONE' : isActive ? 'ACTIVE' : 'PENDING'}
                        </span>
                      </div>
                      <p className="mt-1.5 font-body text-sm text-white/75">{m.objective}</p>
                    </div>
                  );
                })}
              </div>

              <div className="border border-white/25 bg-black/50 p-4">
                <p className={LABEL_MONO}>Key Witnesses &amp; Suspects ({CHARACTERS.length})</p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {CHARACTERS.map((c) => {
                    const met = save.talkedCharacters.includes(c.id);
                    const score = getCharacterTrustScore(save, c.id);
                    const stance = getCharacterStance(score);
                    return (
                      <div key={c.id} className="border border-white/12 px-3 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-display text-sm">{c.name}</p>
                          {(met || score !== 0) && (
                            <span className="border border-white/25 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.16em] text-white/70">
                              {stance}
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-[10px] text-white/55">
                          {c.role} · {met ? 'Interviewed' : LOCATIONS[c.location].name}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {save.flags.some((f) => Boolean(FLAG_NOTES[f])) && (
                <div className="border border-white/25 bg-white/[0.03] p-4">
                  <p className={LABEL_MONO}>Testimony &amp; Field Notes</p>
                  <ul className="mt-2.5 space-y-2">
                    {save.flags
                      .filter((f) => Boolean(FLAG_NOTES[f]))
                      .map((f) => (
                        <li key={f} className="border-l-2 border-white/55 pl-3 font-body text-xs leading-relaxed text-white/80">
                          {FLAG_NOTES[f]}
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {tab === 'leads' && (
            <div className="space-y-4">
              <p className="font-body text-xs text-white/65">
                Optional investigations deepen character motives, expose hidden archives beneath Paris, and alter the epilogue breakdown without blocking Chapter I completion.
              </p>
              <div className="space-y-3">
                {sideLeads.map((st) => (
                  <div
                    key={st.def.id}
                    className={`border p-4 ${st.completed ? 'border-white/60 bg-white/[0.05]' : 'border-white/20'}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className={LABEL_MONO}>{st.def.subtitle}</p>
                        <h3 className="mt-0.5 font-display text-lg tracking-[0.08em]">{st.def.title}</h3>
                      </div>
                      <span className="border border-white/30 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.2em]">
                        {st.completed ? 'Complete' : `${st.progress}/${st.total}`}
                      </span>
                    </div>
                    <p className="mt-2 font-body text-sm text-white/75">{st.def.description}</p>
                    <p className="mt-2 font-mono text-[10px] text-white/55">
                      {st.completed ? st.def.completionNote : `Lead: ${st.def.hint}`}
                    </p>
                  </div>
                ))}
              </div>
              {(save.exposedContradictions?.length ?? 0) > 0 && (
                <div className="border border-white/20 bg-black/50 p-4">
                  <p className={LABEL_MONO}>
                    Contradictions Exposed: {save.exposedContradictions?.length ?? 0}
                  </p>
                  <p className="mt-1 font-body text-xs text-white/65">
                    Direct contradictions exposed in interrogation shift witness cooperation and shape your closing report.
                  </p>
                </div>
              )}
            </div>
          )}

          {tab === 'map' && (
            <CityMapView
              save={save}
              missionLoc={activeMission.locationHint}
              onTravel={onTravel}
            />
          )}

          {tab === 'evidence' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white/55">
                <span>Logged: {save.collectedEvidence.length}/{EVIDENCE_LIST.length}</span>
                <span>Core: {EVIDENCE_LIST.filter((e) => !e.optional && save.collectedEvidence.includes(e.id)).length}/{EVIDENCE_LIST.filter((e) => !e.optional).length}</span>
                <span>Optional: {EVIDENCE_LIST.filter((e) => e.optional && save.collectedEvidence.includes(e.id)).length}/{EVIDENCE_LIST.filter((e) => e.optional).length}</span>
              </div>
              {save.collectedEvidence.length === 0 ? (
                <p className="py-12 text-center font-mono text-xs uppercase tracking-[0.2em] text-white/45">
                  No physical items catalogued yet.
                </p>
              ) : (
                EVIDENCE_LIST.filter((e) => save.collectedEvidence.includes(e.id)).map((e) => {
                  const dusted = save.dustedEvidence.includes(e.id);
                  const rels = getDiscoveredRelations(e.id, save).filter((r) => r.discovered);
                  return (
                    <div key={e.id} className="border border-white/20 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display text-base">{e.title}</span>
                        <span className={LABEL_MONO}>
                          {LOCATIONS[e.location].name} · {e.category}{e.optional ? ' · optional' : ''}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-white/75">{e.detail}</p>
                      {e.printNote && dusted && (
                        <p className="mt-2 border-l-2 border-white pl-2.5 font-mono text-[11px] text-white/85">
                          PRINT: {e.printNote}
                        </p>
                      )}
                      {rels.length > 0 && (
                        <div className="mt-2.5 space-y-1 border-t border-white/10 pt-2">
                          {rels.map((r) => (
                            <p key={`${e.id}_${r.rel.targetId}`} className="font-mono text-[10px] text-white/60">
                              <span className="uppercase text-white/80">[{r.rel.kind}]</span> {r.targetTitle}: {r.rel.note}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'saves' && (
            <div className="space-y-3">
              {[
                { id: 'slot_1', label: 'Save Slot I' },
                { id: 'slot_2', label: 'Save Slot II' },
                { id: 'slot_3', label: 'Save Slot III' },
              ].map((meta) => {
                const found = saveSlots.find((s) => s.slotId === meta.id);
                return (
                  <div
                    key={meta.id}
                    className="flex flex-wrap items-center justify-between gap-4 border border-white/20 p-4"
                  >
                    <div>
                      <p className="font-display text-base tracking-[0.08em]">{meta.label}</p>
                      {found ? (
                        <p className="mt-0.5 font-mono text-[11px] text-white/65">
                          {LOCATIONS[found.state.location].name} · Evidence {found.state.collectedEvidence.length}/{EVIDENCE_LIST.length}
                          {found.state.savedAt ? ` · ${found.state.savedAt}` : ''}
                        </p>
                      ) : (
                        <p className="mt-0.5 font-mono text-[11px] text-white/40">Empty slot</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => onSaveSlot(meta.id, meta.label)}
                        className={`${BTN_GHOST} flex items-center gap-1.5 px-3 py-1.5 text-[10px]`}
                      >
                        <Save className="h-3 w-3" /> Save
                      </button>
                      <button
                        disabled={!found}
                        onClick={() => onLoadSlot(meta.id)}
                        className={`${BTN_PRIMARY} flex items-center gap-1.5 px-3 py-1.5 text-[10px]`}
                      >
                        <FolderOpen className="h-3 w-3" /> Load
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/20 px-6 py-3.5">
          <span className={LABEL_MONO}>
            Deductions {save.unlockedDeductions.length}/{DEDUCTIONS.length} · Relay {save.relaySolved ? 'ONLINE' : 'LOCKED'}
          </span>
          <div className="flex gap-2">
            <button onClick={onOpenCloseCase} className={BTN_PRIMARY}>Close Case</button>
            <button onClick={onClose} className={BTN_GHOST}>Resume</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DialogueOverlay({
  node,
  charId,
  save,
  evidenceItems,
  history = [],
  showPresent,
  onTogglePresent,
  onChoose,
  onContinue,
  onPresentEvidence,
  onClose,
}: {
  node: DialogueNode;
  charId?: string | null;
  save?: SaveState;
  evidenceItems: EvidenceDef[];
  history?: Array<{ speaker: string; text: string }>;
  showPresent: boolean;
  onTogglePresent: () => void;
  onChoose: (next: string, choice?: DialogueChoice) => void;
  onContinue: () => void;
  onPresentEvidence: (evidenceId: string) => void;
  onClose: () => void;
}) {
  const [showLog, setShowLog] = useState(false);
  const stance =
    charId && save ? getCharacterStance(getCharacterTrustScore(save, charId)) : null;

  const visibleChoices = (node.choices ?? []).filter((c) => {
    if (!save) return !c.requiresEvidence && !c.requiresFlag;
    if (c.hideIfFlag && save.flags.includes(c.hideIfFlag)) return false;
    if (c.requiresEvidence && !save.collectedEvidence.includes(c.requiresEvidence)) return false;
    if (c.requiresFlag && !save.flags.includes(c.requiresFlag)) return false;
    return true;
  });

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 p-3 pb-safe pl-safe pr-safe sm:p-6">
      <div className="mx-auto max-h-[82dvh] max-w-4xl overflow-y-auto noir-scrollbar border border-white/35 bg-[#09090c]/96 p-4 shadow-[0_-20px_60px_rgba(0,0,0,0.9)] sm:p-5">
        <div className="mb-2 flex items-center justify-between gap-3 border-b border-white/15 pb-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate font-display text-base tracking-[0.12em] text-white sm:text-lg">{node.speaker}</p>
              {stance && stance !== 'Neutral' && (
                <span className="border border-white/30 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.18em] text-white/75">
                  {stance}
                </span>
              )}
            </div>
            <p className={LABEL_MONO}>{node.role}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {history.length > 1 && (
              <button
                onClick={() => setShowLog((s) => !s)}
                className={`${BTN_GHOST} px-2.5 py-1 text-[10px]`}
              >
                {showLog ? 'Hide Log' : 'Log'}
              </button>
            )}
            <button onClick={onTogglePresent} className={`${BTN_GHOST} px-3 py-1 text-[10px]`}>
              {showPresent ? 'Back' : 'Present Evidence'}
            </button>
            <button onClick={onClose} className="p-1 text-white/60 hover:text-white cursor-pointer" aria-label="End dialogue">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {showLog ? (
          <div className="mb-4 max-h-40 space-y-2 overflow-y-auto noir-scrollbar border border-white/15 bg-black/50 p-3">
            {history.map((entry, idx) => (
              <div key={idx} className="border-b border-white/10 pb-1.5 last:border-b-0 last:pb-0">
                <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-white/50">{entry.speaker}</p>
                <p className="mt-0.5 font-body text-xs text-white/85">{entry.text}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mb-4 font-body text-sm leading-relaxed text-white/90 sm:text-base">{node.text}</p>
        )}

        {showPresent ? (
          <div className="max-h-40 overflow-y-auto noir-scrollbar border-t border-white/10 pt-3">
            {evidenceItems.length === 0 ? (
              <p className="font-mono text-xs text-white/45">No collected evidence to present.</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {evidenceItems.map((e) => (
                  <button
                    key={e.id}
                    onClick={() => onPresentEvidence(e.id)}
                    className="border border-white/25 px-3 py-2 text-left text-xs text-white/85 transition hover:border-white hover:bg-white hover:text-black cursor-pointer"
                  >
                    <span className="font-display">{e.title}</span> — <span className="opacity-70">{e.summary}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : visibleChoices.length > 0 ? (
          <div className="flex flex-col gap-2">
            {visibleChoices.map((c, idx) => (
              <button
                key={idx}
                onClick={() => onChoose(c.next, c)}
                className="flex flex-wrap items-center justify-between gap-2 border border-white/20 bg-white/[0.03] px-4 py-2.5 text-left font-body text-sm text-white/90 transition hover:border-white hover:bg-white hover:text-black cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <span className="font-mono text-[10px] opacity-60">{String(idx + 1).padStart(2, '0')}</span>
                  <span>{c.label}</span>
                </span>
                {c.tag && (
                  <span className="border border-current/40 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.18em] opacity-80">
                    {c.tag}
                  </span>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex justify-end">
            <button onClick={onContinue} className={BTN_PRIMARY}>
              {node.endsDialogue ? 'Finish' : 'Continue'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function CloseCaseModal({
  save,
  onSelectEnding,
  onClose,
}: {
  save: SaveState;
  onSelectEnding: (ending: EndingDef) => void;
  onClose: () => void;
}) {
  const preview = evaluateEndingConsequences('black_veil', save);
  return (
    <div className={MODAL_BACKDROP} onClick={onClose}>
      <div className={`${PANEL} max-w-3xl overflow-y-auto noir-scrollbar p-5 sm:p-8`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between border-b border-white/15 pb-4">
          <div>
            <p className={LABEL_MONO}>Final Report · Case 54-1109</p>
            <h2 className="mt-1 font-display text-2xl tracking-[0.14em]">CLOSE THE CASE</h2>
          </div>
          <button onClick={onClose} className="p-1 text-white/60 hover:text-white cursor-pointer" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 border border-white/15 bg-white/[0.02] p-3 text-center font-mono text-[10px] sm:grid-cols-4">
          <div>
            <p className="text-sm text-white">{preview.coreEvidenceCount}/{preview.coreEvidenceTotal}</p>
            <p className="text-white/50">Core Clues</p>
          </div>
          <div>
            <p className="text-sm text-white">{preview.optionalEvidenceCount}/{preview.optionalEvidenceTotal}</p>
            <p className="text-white/50">Optional</p>
          </div>
          <div>
            <p className="text-sm text-white">{preview.contradictionsCount}</p>
            <p className="text-white/50">Contradictions</p>
          </div>
          <div>
            <p className="text-sm text-white">{preview.completedLeadsCount}/{preview.totalLeadsCount}</p>
            <p className="text-white/50">Side Leads</p>
          </div>
        </div>

        <div className="space-y-3">
          {ENDINGS.map((end) => {
            const missingEv = (end.requiredEvidence ?? []).filter((id) => !save.collectedEvidence.includes(id));
            const missingDed = (end.requiredDeductions ?? 0) > save.unlockedDeductions.length;
            const unlocked = missingEv.length === 0 && !missingDed;
            const evalPreview = unlocked ? evaluateEndingConsequences(end.id, save) : null;
            return (
              <div
                key={end.id}
                className={`border p-4 ${unlocked ? 'border-white/55 bg-white/[0.04]' : 'border-white/15 opacity-55'}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className={LABEL_MONO}>
                      Ending {end.numeral}{evalPreview ? ` · ${evalPreview.outcomeLabel}` : ''}
                    </p>
                    <h3 className="font-display text-lg tracking-[0.1em]">{end.title}</h3>
                  </div>
                  <button
                    disabled={!unlocked}
                    onClick={() => onSelectEnding(end)}
                    className={unlocked ? BTN_PRIMARY : BTN_GHOST}
                  >
                    {unlocked ? 'File Report' : 'Locked'}
                  </button>
                </div>
                <p className="mt-2 font-body text-sm text-white/70">{end.description}</p>
                {evalPreview && (
                  <p className="mt-2 font-mono text-[10px] text-white/55">
                    Outcome shape: {evalPreview.headline}
                  </p>
                )}
                {!unlocked && (
                  <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white/50">
                    {missingEv.length > 0 &&
                      `Requires: ${missingEv.map((id) => EVIDENCE_LIST.find((e) => e.id === id)?.title ?? id).join(', ')}`}
                    {missingEv.length > 0 && missingDed ? ' · ' : ''}
                    {missingDed && `Needs ${end.requiredDeductions} deductions`}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CaseClosedOverlay({
  ending,
  save,
  onRestart,
  onTitle,
}: {
  ending: EndingDef;
  save: SaveState;
  onRestart: () => void;
  onTitle: () => void;
}) {
  const totalDustable = EVIDENCE_LIST.filter((e) => e.dustable).length;
  const evaluation = evaluateEndingConsequences(ending.id, save);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto noir-scrollbar bg-[#060608] p-4 pt-safe pb-safe pl-safe pr-safe text-[#f2f2f0] sm:p-6">
      <div className="max-h-[90dvh] w-full max-w-3xl overflow-y-auto noir-scrollbar border border-white/30 bg-[#0b0b0e] p-6 sm:p-10">
        <p className={LABEL_MONO}>
          Case 54-1109 Closed · Ending {ending.numeral} · {evaluation.outcomeLabel}
        </p>
        <h2 className="mt-2 font-display text-3xl tracking-[0.14em] sm:text-4xl">{ending.title}</h2>
        <p className="mt-1 font-mono text-xs uppercase tracking-[0.22em] text-white/60">{evaluation.headline}</p>

        <div className="my-6 space-y-4 border-y border-white/15 py-6 font-body text-sm leading-relaxed text-white/85 sm:text-base">
          {ending.epilogue.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
          {evaluation.epilogueAddons.length > 0 && (
            <div className="mt-4 space-y-3 border-l-2 border-white/55 pl-4 text-white/80">
              {evaluation.epilogueAddons.map((para, i) => (
                <p key={`addon_${i}`}>{para}</p>
              ))}
            </div>
          )}
        </div>

        <div className="mb-6">
          <p className={`${LABEL_MONO} mb-2.5`}>Why This Outcome Happened</p>
          <div className="space-y-2">
            {evaluation.factors.map((f, idx) => (
              <div key={idx} className="border border-white/15 bg-white/[0.02] px-3.5 py-2.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/90">
                  {f.impact === 'positive' ? '[+]' : f.impact === 'negative' ? '[−]' : '[·]'} {f.label}
                </p>
                <p className="mt-0.5 font-body text-xs text-white/65">{f.detail}</p>
              </div>
            ))}
          </div>
          {evaluation.overlookedEvidence.length > 0 && (
            <p className="mt-3 font-mono text-[10px] text-white/45">
              Unrecovered core clues: {evaluation.overlookedEvidence.join(', ')}.
            </p>
          )}
        </div>

        {evaluation.trustSummary.length > 0 && (
          <div className="mb-6">
            <p className={`${LABEL_MONO} mb-2`}>Witness Standings</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {evaluation.trustSummary.map((t) => (
                <div key={t.id} className="flex items-center justify-between border border-white/12 px-3 py-2 font-mono text-[10px]">
                  <span className="text-white/80">{t.name}</span>
                  <span className="uppercase tracking-[0.16em] text-white/55">{t.stance}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mb-6 grid grid-cols-2 gap-2.5 text-center font-mono text-xs sm:grid-cols-4">
          <div className="border border-white/15 p-3">
            <p className="text-lg text-white">{save.collectedEvidence.length}/{EVIDENCE_LIST.length}</p>
            <p className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-white/50">Evidence</p>
          </div>
          <div className="border border-white/15 p-3">
            <p className="text-lg text-white">{save.dustedEvidence.length}/{totalDustable}</p>
            <p className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-white/50">Prints</p>
          </div>
          <div className="border border-white/15 p-3">
            <p className="text-lg text-white">{save.unlockedDeductions.length}/{DEDUCTIONS.length}</p>
            <p className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-white/50">Deductions</p>
          </div>
          <div className="border border-white/15 p-3">
            <p className="text-lg text-white">{evaluation.completedLeadsCount}/{evaluation.totalLeadsCount}</p>
            <p className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-white/50">Side Leads</p>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-3">
          <button onClick={onTitle} className={BTN_GHOST}>Title Menu</button>
          <button onClick={onRestart} className={BTN_PRIMARY}>Play Again</button>
        </div>
      </div>
    </div>
  );
}

export function ReticleIcon() {
  return <Crosshair className="h-4 w-4 text-white/75" />;
}
export function CameraIcon() {
  return <Camera className="h-3.5 w-3.5" />;
}
