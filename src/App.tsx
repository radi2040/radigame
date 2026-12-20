import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  Download,
  Fingerprint,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Sliders,
  Waypoints,
  WifiOff,
} from 'lucide-react';
import { NoirEngine } from './game/noirEngine';
import { noirAudio } from './game/audio';
import { initNativeAndroid } from './game/nativeAndroid';
import {
  ARCHIVE_KEYCODE,
  CHARACTERS,
  DEDUCTIONS,
  DEFAULT_SETTINGS,
  DOORS,
  EVIDENCE_LIST,
  LOCATIONS,
  PROLOGUE_BEATS,
  getActiveMission,
} from './game/storyData';
import {
  applyTrustDelta,
  evaluateSideLeads,
  getNewlyCompletedLeads,
  isDoorUnlocked,
} from './game/caseLogic';
import {
  CameraMode,
  DialogueNode,
  EndingDef,
  FocusMarker,
  GameMode,
  GameSettings,
  InteractTarget,
  LocationId,
  QualityPreset,
  SaveSlotSummary,
  SaveState,
} from './game/types';
import {
  AboutModal,
  CaseClosedOverlay,
  ChaptersModal,
  CloseCaseModal,
  ControlsModal,
  DialogueOverlay,
  EvidenceBoardModal,
  JournalModal,
  KeypadModal,
  RelayPuzzleModal,
  SettingsModal,
  TerminalModal,
} from './components/NoirModals';
import { TouchControls } from './components/TouchControls';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';

// Canonical Chapter One save keys + non-destructive legacy migration candidates
const STORAGE_SAVE_KEY = 'rbv_ch1_autosave_v1';
const LEGACY_SAVE_KEYS = ['rbv_ch2_autosave_v1', 'rbv_save_v1', 'rbv_autosave_v1'];
const STORAGE_SLOTS_KEY = 'rbv_ch1_slots_v1';
const LEGACY_SLOTS_KEYS = ['rbv_ch2_slots_v1', 'rbv_slots_v1'];
const STORAGE_SETTINGS_KEY = 'rbv_settings_v2';
const VALID_LOCATIONS: LocationId[] = [
  'plaza',
  'boulevard',
  'seine_quai',
  'industrial_yard',
  'press_loft',
  'residential',
  'safehouse',
  'transit',
  'drain_office',
  'corporate',
  'government',
  'archive_vault',
  'rooftop',
];

const SAVE_VERSION = 2;

const INITIAL_SAVE: SaveState = {
  version: SAVE_VERSION,
  location: 'plaza',
  visitedLocations: ['plaza'],
  collectedEvidence: [],
  dustedEvidence: [],
  unlockedDeductions: [],
  talkedCharacters: [],
  flags: [],
  archiveUnlocked: false,
  driveUnlocked: false,
  relaySolved: false,
  trust: {},
  exposedContradictions: [],
  completedLeads: [],
  dialogueAsked: [],
};

function mapLocationAlias(raw: unknown): LocationId {
  if (typeof raw === 'string') {
    if (VALID_LOCATIONS.includes(raw as LocationId)) return raw as LocationId;
    if (raw === 'street') return 'plaza';
    if (raw === 'apartment') return 'residential';
    if (raw === 'archive') return 'corporate';
  }
  return 'plaza';
}

function sanitizeSave(raw: unknown): SaveState | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const loc = mapLocationAlias(o.location);
  const arrStr = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  const visited = arrStr(o.visitedLocations)
    .map(mapLocationAlias)
    .filter((v, i, arr) => arr.indexOf(v) === i);
  const rawTrust = o.trust && typeof o.trust === 'object' ? (o.trust as Record<string, unknown>) : {};
  const trust: Record<string, number> = {};
  for (const [k, v] of Object.entries(rawTrust)) {
    if (typeof v === 'number' && Number.isFinite(v)) {
      trust[k] = Math.max(-2, Math.min(3, Math.round(v)));
    }
  }
  return {
    version: SAVE_VERSION,
    location: loc,
    visitedLocations: visited.length > 0 ? visited : [loc],
    collectedEvidence: arrStr(o.collectedEvidence).filter((id) => EVIDENCE_LIST.some((e) => e.id === id)),
    dustedEvidence: arrStr(o.dustedEvidence),
    unlockedDeductions: arrStr(o.unlockedDeductions).filter((id) => DEDUCTIONS.some((d) => d.id === id)),
    talkedCharacters: arrStr(o.talkedCharacters),
    flags: arrStr(o.flags),
    archiveUnlocked: Boolean(o.archiveUnlocked),
    driveUnlocked: Boolean(o.driveUnlocked),
    relaySolved: Boolean(o.relaySolved),
    savedAt: typeof o.savedAt === 'string' ? o.savedAt : undefined,
    trust,
    exposedContradictions: arrStr(o.exposedContradictions),
    completedLeads: arrStr(o.completedLeads),
    dialogueAsked: arrStr(o.dialogueAsked),
  };
}

function detectTouchCapability(): boolean {
  if (typeof window === 'undefined') return false;
  const mm = (q: string) => !!window.matchMedia?.(q).matches;
  // The primary pointer decides: touch-screen laptops (fine primary pointer) keep desktop controls
  // until a real touch arrives (see the pointerdown listener); phones/tablets report coarse.
  if (mm('(pointer: coarse)')) return true;
  if (mm('(pointer: fine)')) return false;
  return mm('(any-pointer: coarse)') || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

function normalizeQuality(raw: unknown): QualityPreset {
  if (raw === 'low' || raw === 'medium' || raw === 'high') return raw;
  if (raw === 'performance') return 'medium';
  return detectTouchCapability() ? 'medium' : 'high';
}

function loadSettings(): GameSettings {
  const defaultPreset: QualityPreset = detectTouchCapability() ? 'medium' : 'high';
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, quality: defaultPreset };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const volume = (key: string, fallback: number) => {
      const value = parsed[key];
      return typeof value === 'number' && Number.isFinite(value)
        ? Math.max(0, Math.min(1, value))
        : fallback;
    };
    return {
      ...DEFAULT_SETTINGS,
      masterVolume: volume('masterVolume', DEFAULT_SETTINGS.masterVolume),
      musicVolume: volume('musicVolume', DEFAULT_SETTINGS.musicVolume),
      ambienceVolume: volume('ambienceVolume', DEFAULT_SETTINGS.ambienceVolume),
      sfxVolume: volume('sfxVolume', DEFAULT_SETTINGS.sfxVolume),
      mouseSensitivity: typeof parsed.mouseSensitivity === 'number' && Number.isFinite(parsed.mouseSensitivity)
        ? Math.max(0.4, Math.min(2, parsed.mouseSensitivity))
        : DEFAULT_SETTINGS.mouseSensitivity,
      quality: normalizeQuality(parsed.quality),
      adaptiveQuality: typeof parsed.adaptiveQuality === 'boolean' ? parsed.adaptiveQuality : true,
      cameraMode: parsed.cameraMode === 'first' ? 'first' : 'third',
      filmGrain: typeof parsed.filmGrain === 'boolean' ? parsed.filmGrain : true,
      invertY: typeof parsed.invertY === 'boolean' ? parsed.invertY : false,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : false,
    };
  } catch {
    return { ...DEFAULT_SETTINGS, quality: defaultPreset };
  }
}

function loadAutosave(): { save: SaveState | null; migratedFrom?: string } {
  try {
    const primary = localStorage.getItem(STORAGE_SAVE_KEY);
    if (primary) {
      try {
        const save = sanitizeSave(JSON.parse(primary));
        if (save) return { save };
      } catch {
        // Corrupt primary save: try legacy saves, never let one bad key block recovery.
      }
    }
    // Non-destructive migration from any earlier key (leaves original key untouched)
    for (const legacyKey of LEGACY_SAVE_KEYS) {
      try {
        const raw = localStorage.getItem(legacyKey);
        if (!raw) continue;
        const migrated = sanitizeSave(JSON.parse(raw));
        if (migrated) {
          try {
            localStorage.setItem(STORAGE_SAVE_KEY, JSON.stringify(migrated));
          } catch {
            // ignore quota
          }
          return { save: migrated, migratedFrom: legacyKey };
        }
      } catch {
        // Ignore only this malformed legacy key and continue.
      }
    }
    return { save: null };
  } catch {
    return { save: null };
  }
}

function loadSaveSlots(): SaveSlotSummary[] {
  try {
    const readSlots = (key: string): SaveSlotSummary[] => {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return [];
        const arr = JSON.parse(raw);
        if (!Array.isArray(arr)) return [];
        const out: SaveSlotSummary[] = [];
        for (const item of arr) {
          if (!item || typeof item.slotId !== 'string') continue;
          const st = sanitizeSave(item.state);
          if (st) {
            out.push({
              slotId: item.slotId,
              label: typeof item.label === 'string' ? item.label : item.slotId,
              state: st,
            });
          }
        }
        return out;
      } catch {
        return [];
      }
    };

    const primary = readSlots(STORAGE_SLOTS_KEY);
    if (primary.length > 0) return primary;
    for (const legacyKey of LEGACY_SLOTS_KEYS) {
      const migrated = readSlots(legacyKey);
      if (migrated.length > 0) {
        try {
          localStorage.setItem(STORAGE_SLOTS_KEY, JSON.stringify(migrated));
        } catch {
          // ignore quota
        }
        return migrated;
      }
    }
    return [];
  } catch {
    return [];
  }
}

function formatClock(): string {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<NoirEngine | null>(null);
  const pointerDownXY = useRef<{ x: number; y: number } | null>(null);
  const bootSaveRef = useRef(loadAutosave());
  const bootSettingsRef = useRef(loadSettings());

  const { isInstallable: canInstall, isInstalled, isIOS, install: promptInstall } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => detectTouchCapability());
  const [isPortrait, setIsPortrait] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerHeight > window.innerWidth * 1.05
  );

  const [settings, setSettings] = useState<GameSettings>(() => bootSettingsRef.current);
  const [save, setSave] = useState<SaveState>(() => bootSaveRef.current.save ?? { ...INITIAL_SAVE });
  const [hasSavedGame, setHasSavedGame] = useState<boolean>(() => bootSaveRef.current.save !== null);
  const [saveSlots, setSaveSlots] = useState<SaveSlotSummary[]>(() => loadSaveSlots());

  const [mode, setMode] = useState<GameMode>('title');
  const [titleModal, setTitleModal] = useState<'none' | 'chapters' | 'settings' | 'controls' | 'about'>('none');
  const [pauseSettingsOpen, setPauseSettingsOpen] = useState(false);
  const [confirmRestartOpen, setConfirmRestartOpen] = useState(false);

  const [interactTarget, setInteractTarget] = useState<InteractTarget | null>(null);
  const [focusMarkers, setFocusMarkers] = useState<FocusMarker[]>([]);
  const [focusActive, setFocusActive] = useState(false);
  const [dustState, setDustState] = useState<{ progress: number; active: boolean }>({ progress: 0, active: false });
  const [pointerLocked, setPointerLocked] = useState(false);
  const [cameraMode, setCameraMode] = useState<CameraMode>(() => bootSettingsRef.current.cameraMode);
  const [touchCrouching, setTouchCrouching] = useState(false);

  const [prologueIdx, setPrologueIdx] = useState(0);
  const [activeCharId, setActiveCharId] = useState<string | null>(null);
  const [dialogueNode, setDialogueNode] = useState<DialogueNode | null>(null);
  const [dialogueHistory, setDialogueHistory] = useState<Array<{ speaker: string; text: string }>>([]);
  const [showPresent, setShowPresent] = useState(false);
  const [keypadCtx, setKeypadCtx] = useState<'corporate_door' | 'cryo_case' | null>(null);
  const [activeTerminalId, setActiveTerminalId] = useState<string>('term_sector_index');
  const [activeEnding, setActiveEnding] = useState<EndingDef | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const saveRef = useRef(save);
  saveRef.current = save;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const titleModalRef = useRef(titleModal);
  titleModalRef.current = titleModal;
  const pauseSettingsRef = useRef(pauseSettingsOpen);
  pauseSettingsRef.current = pauseSettingsOpen;
  const confirmRestartRef = useRef(confirmRestartOpen);
  confirmRestartRef.current = confirmRestartOpen;
  const showPresentRef = useRef(showPresent);
  showPresentRef.current = showPresent;

  const showToast = useCallback((msg: string, duration = 3000) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), duration);
  }, []);

  const resetTransientUiState = useCallback(() => {
    setInteractTarget(null);
    setFocusMarkers([]);
    setFocusActive(false);
    setDustState({ progress: 0, active: false });
    setActiveCharId(null);
    setDialogueNode(null);
    setDialogueHistory([]);
    setShowPresent(false);
    setKeypadCtx(null);
    setPauseSettingsOpen(false);
    setConfirmRestartOpen(false);
    setTouchCrouching(false);
    engineRef.current?.setTouchInput({
      moveX: 0,
      moveY: 0,
      running: false,
      crouching: false,
      focusing: false,
      dusting: false,
    });
  }, []);

  const persistSave = useCallback((next: SaveState) => {
    const prev = saveRef.current;
    const completedLeads = evaluateSideLeads(next)
      .filter((l) => l.completed)
      .map((l) => l.def.id);
    const versioned: SaveState = { ...next, version: SAVE_VERSION, completedLeads };
    const newlyDone = getNewlyCompletedLeads(prev, versioned);
    saveRef.current = versioned;
    setSave(versioned);
    setHasSavedGame(true);
    engineRef.current?.syncSaveState(versioned);
    try {
      localStorage.setItem(STORAGE_SAVE_KEY, JSON.stringify(versioned));
    } catch {
      showToast('Storage full — progress kept in memory for this session.', 3500);
    }
    if (newlyDone.length > 0 && modeRef.current !== 'title') {
      showToast(`Side Lead Complete — ${newlyDone[0].title}`, 3800);
    }
  }, [showToast]);

  const updateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    setCameraMode(next.cameraMode);
    engineRef.current?.setSettings(next);
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const saveSlotsRef = useRef(saveSlots);
  saveSlotsRef.current = saveSlots;

  const handleSaveSlot = useCallback(
    (slotId: string, label: string) => {
      const snapshot: SaveState = { ...saveRef.current, version: SAVE_VERSION, savedAt: formatClock() };
      const next = [...saveSlotsRef.current.filter((s) => s.slotId !== slotId), { slotId, label, state: snapshot }];
      try {
        localStorage.setItem(STORAGE_SLOTS_KEY, JSON.stringify(next));
      } catch {
        showToast('Could not write save slot — browser storage unavailable.', 3500);
        return;
      }
      saveSlotsRef.current = next;
      setSaveSlots(next);
      noirAudio.playPickup();
      showToast(`${label} saved.`);
    },
    [showToast]
  );

  const handleLoadSlot = useCallback(
    (slotId: string) => {
      const found = saveSlotsRef.current.find((s) => s.slotId === slotId);
      if (!found) return;
      resetTransientUiState();
      setActiveEnding(null);
      persistSave(found.state);
      // Hard cut: a slot load must never be dropped because another fade is in flight.
      engineRef.current?.teleportToLocation(found.state.location, undefined, undefined, false, true);
      setMode('playing');
      engineRef.current?.setMode('playing');
      noirAudio.playDoor();
      showToast(`Loaded ${found.label}.`);
    },
    [persistSave, resetTransientUiState, showToast]
  );

  const collectEvidence = useCallback(
    (evId: string) => {
      const ev = EVIDENCE_LIST.find((e) => e.id === evId);
      if (!ev) return;
      const cur = saveRef.current;
      if (cur.collectedEvidence.includes(evId)) return;
      noirAudio.playPickup();
      const next: SaveState = {
        ...cur,
        collectedEvidence: [...cur.collectedEvidence, evId],
      };
      persistSave(next);
      showToast(`Evidence Logged — ${ev.title}`);
    },
    [persistSave, showToast]
  );

  const handleInteract = useCallback(
    (target: InteractTarget) => {
      noirAudio.unlock();
      const cur = saveRef.current;

      if (target.type === 'evidence') {
        const ev = EVIDENCE_LIST.find((e) => e.id === target.id);
        if (!ev) return;
        if (target.needsDust) return;
        if (ev.requiresCode && !cur.driveUnlocked) {
          setKeypadCtx('cryo_case');
          setMode('keypad');
          engineRef.current?.setMode('keypad');
          return;
        }
        collectEvidence(ev.id);
      } else if (target.type === 'character') {
        const ch = CHARACTERS.find((c) => c.id === target.id);
        if (!ch) return;
        const start = ch.nodes[ch.startNode];
        setActiveCharId(ch.id);
        setShowPresent(false);
        setDialogueNode(start);
        setDialogueHistory([{ speaker: start.speaker, text: start.text }]);
        setMode('dialogue');
        engineRef.current?.setDialogueCharacter(ch.id);
        engineRef.current?.setMode('dialogue');
        noirAudio.playTypeTick(ch.voicePitch);
        if (!cur.talkedCharacters.includes(ch.id)) {
          persistSave({ ...cur, talkedCharacters: [...cur.talkedCharacters, ch.id] });
        }
      } else if (target.type === 'terminal') {
        noirAudio.playTerminalClick();
        setActiveTerminalId(target.id);
        setMode('terminal');
        engineRef.current?.setMode('terminal');
      } else if (target.type === 'puzzle') {
        noirAudio.playTerminalClick();
        setMode('puzzle');
        engineRef.current?.setMode('puzzle');
      } else if (target.type === 'door') {
        if (engineRef.current?.isTransitioning()) return;
        const dr = DOORS.find((d) => d.id === target.id);
        if (!dr) return;
        if (dr.lockedBy === 'archive_code' && !cur.archiveUnlocked) {
          setKeypadCtx('corporate_door');
          setMode('keypad');
          engineRef.current?.setMode('keypad');
          return;
        }
        if (!isDoorUnlocked(dr, cur)) {
          showToast(dr.lockHint ?? 'Access sealed. Investigate related sectors.');
          return;
        }
        const visited = cur.visitedLocations.includes(dr.targetLocation)
          ? cur.visitedLocations
          : [...cur.visitedLocations, dr.targetLocation];
        persistSave({ ...cur, location: dr.targetLocation, visitedLocations: visited });
        engineRef.current?.teleportToLocation(
          dr.targetLocation,
          dr.targetSpawn,
          dr.targetYaw,
          Boolean(dr.isElevator)
        );
        showToast(LOCATIONS[dr.targetLocation].name, 2200);
      }
    },
    [collectEvidence, persistSave, showToast]
  );

  // Unified back / escape handler used by both keyboard Escape and Android Back button
  const handleBackAction = useCallback((): boolean => {
    if (confirmRestartRef.current) {
      setConfirmRestartOpen(false);
      return true;
    }
    if (titleModalRef.current !== 'none') {
      setTitleModal('none');
      return true;
    }
    const m = modeRef.current;
    if (m === 'playing') {
      setPauseSettingsOpen(false);
      setMode('paused');
      engineRef.current?.setMode('paused');
      return true;
    }
    if (m === 'paused') {
      if (pauseSettingsRef.current) {
        setPauseSettingsOpen(false);
      } else {
        setMode('playing');
        engineRef.current?.setMode('playing');
      }
      return true;
    }
    if (m === 'board' || m === 'journal' || m === 'keypad' || m === 'puzzle' || m === 'terminal' || m === 'close_case') {
      setKeypadCtx(null);
      setMode('playing');
      engineRef.current?.setMode('playing');
      return true;
    }
    if (m === 'dialogue') {
      if (showPresentRef.current) {
        setShowPresent(false);
      } else {
        setActiveCharId(null);
        setDialogueNode(null);
        setDialogueHistory([]);
        setMode('playing');
        engineRef.current?.setMode('playing');
      }
      return true;
    }
    if (m === 'prologue') {
      engineRef.current?.skipPrologueBeat();
      return true;
    }
    return false;
  }, []);

  // Show migration toast once if legacy save was recovered
  useEffect(() => {
    if (bootSaveRef.current.migratedFrom) {
      showToast('Previous investigation progress migrated safely.', 3500);
    }
  }, [showToast]);

  // Dynamic touch capability & orientation detection (independent of viewport width!)
  useEffect(() => {
    const onResize = () => {
      setIsPortrait(window.innerHeight > window.innerWidth * 1.05);
      if (detectTouchCapability()) setIsTouchDevice(true);
    };
    const onFirstTouch = (e: PointerEvent) => {
      if (e.pointerType === 'touch') setIsTouchDevice(true);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.addEventListener('pointerdown', onFirstTouch, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.removeEventListener('pointerdown', onFirstTouch);
    };
  }, []);

  // Persist the latest in-memory state on browser page hide and before a tab/window unload.
  // This complements native appStateChange persistence and prevents progress loss on mobile
  // browser eviction or a WebView process being terminated shortly after an action.
  useEffect(() => {
    const persistOnExit = () => {
      try {
        localStorage.setItem(
          STORAGE_SAVE_KEY,
          JSON.stringify({ ...saveRef.current, version: SAVE_VERSION, savedAt: formatClock() })
        );
      } catch {
        // Storage can be unavailable during shutdown; the in-memory state cannot be recovered
        // from a process that is terminated, so this is deliberately a best-effort save.
      }
    };
    window.addEventListener('pagehide', persistOnExit);
    window.addEventListener('beforeunload', persistOnExit);
    return () => {
      window.removeEventListener('pagehide', persistOnExit);
      window.removeEventListener('beforeunload', persistOnExit);
    };
  }, []);

  // Native Android Capacitor lifecycle (status bar, splash, back button, background pause/audio)
  useEffect(() => {
    let cleanup = () => {};
    let active = true;
    initNativeAndroid({
      onBackButton: () => handleBackAction(),
      onPause: () => {
        noirAudio.suspend();
        engineRef.current?.setSuspended(true);
        if (modeRef.current === 'playing') {
          try {
            localStorage.setItem(STORAGE_SAVE_KEY, JSON.stringify({ ...saveRef.current, savedAt: formatClock() }));
          } catch {
            // ignore
          }
          setMode('paused');
          engineRef.current?.setMode('paused');
        }
      },
      onResume: () => {
        engineRef.current?.setSuspended(false);
        // Audio is only resumed once the player is back in an interactive state (autoplay policy
        // allows it because the app was already unlocked before being backgrounded).
        noirAudio.resume();
      },
    }).then((fn) => {
      if (active) cleanup = fn;
      else fn();
    });
    return () => {
      active = false;
      cleanup();
    };
  }, [handleBackAction]);

  // Mount Three.js engine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new NoirEngine(el, settings, {
      onInteractTargetChange: setInteractTarget,
      onFocusMarkersChange: setFocusMarkers,
      onDustProgress: (progress, active) => setDustState({ progress, active }),
      onDustComplete: (evidenceId) => {
        const cur = saveRef.current;
        const ev = EVIDENCE_LIST.find((e) => e.id === evidenceId);
        const next: SaveState = {
          ...cur,
          dustedEvidence: cur.dustedEvidence.includes(evidenceId)
            ? cur.dustedEvidence
            : [...cur.dustedEvidence, evidenceId],
          collectedEvidence: cur.collectedEvidence.includes(evidenceId)
            ? cur.collectedEvidence
            : [...cur.collectedEvidence, evidenceId],
        };
        persistSave(next);
        showToast(`Print Lifted & Logged — ${ev?.title ?? 'Evidence'}`, 3400);
      },
      onPointerLockChange: setPointerLocked,
      onInteract: handleInteract,
      onPrologueBeat: (idx, done) => {
        setPrologueIdx(idx);
        if (done) {
          const cur = saveRef.current;
          engine.teleportToLocation(cur.location, undefined, undefined, false, true);
          engine.syncSaveState(cur);
          setMode('playing');
          engine.setMode('playing');
        }
      },
      onFocusStateChange: setFocusActive,
      onCameraModeChange: (cm) => {
        setCameraMode(cm);
        setSettings((prev) => {
          const next = { ...prev, cameraMode: cm };
          try {
            localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        showToast(cm === 'third' ? 'Camera · Third Person' : 'Camera · First Person', 1600);
      },
      onCrouchChange: setTouchCrouching,
      onContextLost: () => setContextLost(true),
      onContextRestored: () => {
        setContextLost(false);
        showToast('Graphics context restored.', 2200);
      },
    });

    engine.syncSaveState(saveRef.current);
    engineRef.current = engine;
    if (import.meta.env.DEV) {
      (window as unknown as { __engine?: NoirEngine }).__engine = engine;
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
      noirAudio.dispose();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const m = modeRef.current;
      const code = e.code;

      if (code === 'Escape') {
        handleBackAction();
      } else if (code === 'KeyB' && !e.repeat) {
        if (m === 'playing') {
          setMode('board');
          engineRef.current?.setMode('board');
        } else if (m === 'board') {
          setMode('playing');
          engineRef.current?.setMode('playing');
        }
      } else if ((code === 'KeyJ' || code === 'KeyM') && !e.repeat) {
        if (m === 'playing') {
          setMode('journal');
          engineRef.current?.setMode('journal');
        } else if (m === 'journal') {
          setMode('playing');
          engineRef.current?.setMode('playing');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleBackAction]);

  const executeNewGame = () => {
    noirAudio.unlock();
    resetTransientUiState();
    const fresh = { ...INITIAL_SAVE };
    persistSave(fresh);
    setActiveEnding(null);
    setTitleModal('none');
    setMode('prologue');
    setPrologueIdx(0);
    engineRef.current?.teleportToLocation('plaza', undefined, undefined, false, true);
    engineRef.current?.syncSaveState(fresh);
    engineRef.current?.setMode('prologue');
  };

  const requestNewGame = () => {
    if (hasSavedGame && save.collectedEvidence.length > 0) {
      setConfirmRestartOpen(true);
    } else {
      executeNewGame();
    }
  };

  const continueGame = () => {
    noirAudio.unlock();
    resetTransientUiState();
    setTitleModal('none');
    const cur = saveRef.current;
    engineRef.current?.teleportToLocation(cur.location, undefined, undefined, false, true);
    engineRef.current?.syncSaveState(cur);
    setMode('playing');
    engineRef.current?.setMode('playing');
  };

  const handleCloseModalToPlay = () => {
    setKeypadCtx(null);
    setConfirmRestartOpen(false);
    setMode('playing');
    engineRef.current?.setMode('playing');
  };

  const handleTravel = (loc: LocationId) => {
    if (engineRef.current?.isTransitioning()) return;
    const cur = saveRef.current;
    if (loc !== cur.location && !cur.visitedLocations.includes(loc)) {
      const inbound = DOORS.filter((d) => d.targetLocation === loc);
      if (inbound.length > 0 && !inbound.some((d) => isDoorUnlocked(d, cur))) {
        showToast(inbound[0].lockHint ?? 'Access sealed. Investigate related sectors.');
        return;
      }
    }
    resetTransientUiState();
    const visited = cur.visitedLocations.includes(loc)
      ? cur.visitedLocations
      : [...cur.visitedLocations, loc];
    persistSave({ ...cur, location: loc, visitedLocations: visited });
    engineRef.current?.teleportToLocation(loc, undefined, undefined, loc === 'rooftop');
    setMode('playing');
    engineRef.current?.setMode('playing');
    showToast(LOCATIONS[loc].name, 2200);
  };

  const handleDialogueChoose = (
    nextId: string,
    choice?: {
      setsFlag?: string;
      trustDelta?: Record<string, number>;
      contradictionId?: string;
      label?: string;
    }
  ) => {
    const ch = CHARACTERS.find((c) => c.id === activeCharId);
    if (!ch) return;
    let cur = saveRef.current;
    let dirty = false;
    const nextFlags = [...cur.flags];
    const nextContradictions = [...(cur.exposedContradictions ?? [])];
    const nextAsked = [...(cur.dialogueAsked ?? [])];
    let nextTrust = cur.trust;

    if (choice?.setsFlag && !nextFlags.includes(choice.setsFlag)) {
      nextFlags.push(choice.setsFlag);
      dirty = true;
    }
    if (choice?.trustDelta) {
      nextTrust = applyTrustDelta(nextTrust, choice.trustDelta);
      dirty = true;
    }
    if (choice?.contradictionId && !nextContradictions.includes(choice.contradictionId)) {
      nextContradictions.push(choice.contradictionId);
      dirty = true;
      showToast('Contradiction Exposed', 2600);
    }
    if (choice?.label) {
      const key = `${ch.id}:${choice.label.slice(0, 28)}`;
      if (!nextAsked.includes(key)) {
        nextAsked.push(key);
        dirty = true;
      }
    }

    const nextNode = ch.nodes[nextId];
    if (nextNode?.setsFlag && !nextFlags.includes(nextNode.setsFlag)) {
      nextFlags.push(nextNode.setsFlag);
      dirty = true;
    }
    if (dirty) {
      cur = {
        ...cur,
        flags: nextFlags,
        trust: nextTrust,
        exposedContradictions: nextContradictions,
        dialogueAsked: nextAsked,
      };
      persistSave(cur);
    }

    if (!nextNode) {
      setDialogueNode(null);
      setDialogueHistory([]);
      setActiveCharId(null);
      handleCloseModalToPlay();
      return;
    }
    noirAudio.playTypeTick(ch.voicePitch);
    setDialogueNode(nextNode);
    setDialogueHistory((prev) => [...prev.slice(-14), { speaker: nextNode.speaker, text: nextNode.text }]);
  };

  const handlePresentEvidence = (evId: string) => {
    const ch = CHARACTERS.find((c) => c.id === activeCharId);
    if (!ch) return;
    setShowPresent(false);
    const rx = ch.presentReactions[evId];
    if (rx) {
      noirAudio.playDeductionChord();
      const cur = saveRef.current;
      const nextFlags = [...cur.flags];
      const nextContradictions = [...(cur.exposedContradictions ?? [])];
      let nextTrust = cur.trust;
      let dirty = false;

      if (rx.unlocksFlag && !nextFlags.includes(rx.unlocksFlag)) {
        nextFlags.push(rx.unlocksFlag);
        dirty = true;
      }
      if (rx.trustDelta) {
        nextTrust = applyTrustDelta(nextTrust, rx.trustDelta);
        dirty = true;
      }
      if (rx.contradictionId && !nextContradictions.includes(rx.contradictionId)) {
        nextContradictions.push(rx.contradictionId);
        dirty = true;
        showToast('Contradiction Exposed', 2800);
      }
      if (dirty) {
        persistSave({
          ...cur,
          flags: nextFlags,
          trust: nextTrust,
          exposedContradictions: nextContradictions,
        });
      }

      setDialogueNode({
        id: `rx_${evId}`,
        speaker: rx.speaker,
        role: rx.role,
        text: rx.text,
        next: rx.nextNode,
        endsDialogue: !rx.nextNode,
      });
      setDialogueHistory((prev) => [...prev.slice(-14), { speaker: rx.speaker, text: rx.text }]);
    } else {
      noirAudio.playTypeTick(ch.voicePitch);
      setDialogueNode({
        id: `def_${evId}`,
        speaker: ch.name,
        role: ch.role,
        text: ch.defaultPresentLine,
        endsDialogue: true,
      });
      setDialogueHistory((prev) => [...prev.slice(-14), { speaker: ch.name, text: ch.defaultPresentLine }]);
    }
  };

  // Stable TouchControls callbacks so TouchControls' lifecycle effect doesn't churn on HUD renders
  const handleTouchMove = useCallback((x: number, y: number) => {
    engineRef.current?.setTouchInput({ moveX: x, moveY: y });
  }, []);
  const handleTouchLook = useCallback((dx: number, dy: number) => {
    engineRef.current?.addLookDelta(dx, dy);
  }, []);
  const handleTouchRun = useCallback((running: boolean) => {
    engineRef.current?.setTouchInput({ running });
  }, []);
  const handleTouchCrouch = useCallback((crouching: boolean) => {
    setTouchCrouching(crouching);
    engineRef.current?.setTouchInput({ crouching });
  }, []);
  const handleTouchJump = useCallback(() => {
    engineRef.current?.triggerJump();
  }, []);
  const handleTouchCamera = useCallback(() => {
    engineRef.current?.toggleCameraMode();
  }, []);
  const handleTouchFocus = useCallback((focusing: boolean) => {
    engineRef.current?.setTouchInput({ focusing });
  }, []);
  const handleTouchDust = useCallback((dusting: boolean) => {
    engineRef.current?.setTouchInput({ dusting });
  }, []);
  const handleTouchInteract = useCallback(() => {
    engineRef.current?.triggerPrimaryInteract();
  }, []);
  const handleOpenBoard = useCallback(() => {
    setMode('board');
    engineRef.current?.setMode('board');
  }, []);
  const handleOpenJournal = useCallback(() => {
    setMode('journal');
    engineRef.current?.setMode('journal');
  }, []);
  const handleOpenPause = useCallback(() => {
    setPauseSettingsOpen(false);
    setMode('paused');
    engineRef.current?.setMode('paused');
  }, []);

  const locMeta = LOCATIONS[save.location];
  const activeMission = getActiveMission(save);
  const currentPrologue = PROLOGUE_BEATS[prologueIdx] ?? PROLOGUE_BEATS[0];

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#060608] text-[#f2f2f0]">
      {/* 3D WebGL Viewport */}
      <div
        ref={mountRef}
        className="absolute inset-0 cursor-crosshair touch-none"
        onMouseDown={(e) => {
          if (isTouchDevice) return;
          pointerDownXY.current = { x: e.clientX, y: e.clientY };
        }}
        onClick={(e) => {
          if (mode !== 'playing' || isTouchDevice) return;
          const start = pointerDownXY.current;
          pointerDownXY.current = null;
          if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) return;
          noirAudio.unlock();
          engineRef.current?.requestPointerLock();
        }}
      />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060608] p-8 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-white/55">Graphics Context Lost</p>
          <h2 className="mt-2 font-display text-2xl tracking-[0.14em]">RENDERER INTERRUPTED</h2>
          <p className="mt-2 max-w-sm font-body text-xs text-white/60">
            Waiting for automatic GPU recovery. If the screen stays paused, reload below.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 border border-white bg-white px-5 py-2.5 font-mono text-xs uppercase tracking-[0.22em] text-black cursor-pointer"
          >
            Reload Session
          </button>
        </div>
      )}

      {/* Offline badge */}
      {!isOnline && (
        <div
          className="fixed right-4 z-40 flex items-center gap-1.5 border border-white/25 bg-[#0b0b0e]/90 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/75"
          style={{ bottom: 'max(14px, env(safe-area-inset-bottom))' }}
        >
          <WifiOff className="h-3 w-3" /> Offline Mode
        </div>
      )}

      {/* TITLE SCREEN (responsive in both portrait & landscape!) */}
      {mode === 'title' && (
        <div className="title-screen pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto noir-scrollbar bg-gradient-to-r from-[#060608]/90 via-[#060608]/40 to-transparent p-5 pt-safe pb-safe pl-safe pr-safe sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/60">
              Paris · 2054 · Case 54-1109
            </span>
            {canInstall && !isInstalled && (
              <button
                onClick={() => promptInstall()}
                className="pointer-events-auto flex items-center gap-2 border border-white/30 bg-black/60 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-white/85 transition hover:border-white hover:bg-white hover:text-black cursor-pointer"
              >
                <Download className="h-3 w-3" /> Install App
              </button>
            )}
          </div>

          <div className="my-6 max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.32em] text-white/60">
              Chapter One · The Quiet Departure
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-[0.14em] text-white sm:text-6xl">
              RENAISSANCE
              <span className="mt-1 block text-xl font-normal tracking-[0.26em] text-white/85 sm:text-3xl">
                BLACK VEIL
              </span>
            </h1>
            <p className="mt-3 max-w-md font-body text-sm leading-relaxed text-white/70">
              Pure chiaroscuro neo-noir thriller across thirteen interconnected streets, river crossings, and interiors. Walk Tour Méridien Plaza, cross Boulevard Saint-Méridien and Pont de l’Éclipse, search Ivry Sector 02, uncover hidden archives, and decide Paris’s memory atop Zenith Spire.
            </p>

            <div className="pointer-events-auto mt-6 flex flex-wrap gap-3">
              <button
                onClick={hasSavedGame ? continueGame : executeNewGame}
                className="flex items-center gap-2 border border-white bg-white px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-black transition hover:bg-white/85 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-black" />
                {hasSavedGame ? 'Continue Case' : 'Begin Investigation'}
              </button>
              {hasSavedGame && (
                <button
                  onClick={requestNewGame}
                  className="border border-white/40 bg-black/50 px-5 py-3 font-mono text-xs uppercase tracking-[0.22em] text-white transition hover:border-white hover:bg-white hover:text-black cursor-pointer"
                >
                  New Case
                </button>
              )}
            </div>

            <div className="pointer-events-auto mt-5 flex flex-wrap gap-5 font-mono text-[10px] uppercase tracking-[0.24em] text-white/65">
              <button onClick={() => setTitleModal('chapters')} className="hover:text-white cursor-pointer">
                Chapters
              </button>
              <button onClick={() => setTitleModal('settings')} className="hover:text-white cursor-pointer">
                Settings
              </button>
              <button onClick={() => setTitleModal('controls')} className="hover:text-white cursor-pointer">
                Controls
              </button>
              <button onClick={() => setTitleModal('about')} className="hover:text-white cursor-pointer">
                About & Install
              </button>
            </div>
          </div>

          <div className="font-mono text-[9px] uppercase tracking-[0.24em] text-white/45 sm:text-[10px]">
            35 Clues · 11 Deductions · 4 Side Leads · 3 Endings · Offline PWA
          </div>
        </div>
      )}

      {/* PROLOGUE CINEMATIC */}
      {mode === 'prologue' && currentPrologue && (
        <div
          className="fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-t from-black/85 via-transparent to-black/65 p-6 pt-safe pb-safe pl-safe pr-safe sm:p-14"
          onClick={() => engineRef.current?.skipPrologueBeat()}
        >
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.3em] text-white/60">
            <span>{currentPrologue.title}</span>
            <span>Tap / Click to Advance</span>
          </div>
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-display text-xl tracking-[0.1em] text-white sm:text-3xl">
              {currentPrologue.caption}
            </p>
            <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.24em] text-white/60">
              {currentPrologue.sub}
            </p>
          </div>
          <div className="flex justify-center gap-2">
            {PROLOGUE_BEATS.map((b, i) => (
              <span
                key={b.id}
                className={`h-0.5 w-10 ${i <= prologueIdx ? 'bg-white' : 'bg-white/25'}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* PLAYING HUD */}
      {mode === 'playing' && (
        <>
          {/* Top-left District & Mission Strip with safe-area insets */}
          <div
            className="pointer-events-none fixed z-10 max-w-[230px] sm:max-w-sm"
            style={{
              top: 'max(12px, env(safe-area-inset-top))',
              left: 'max(12px, env(safe-area-inset-left))',
            }}
          >
            <div className="border-l-2 border-white bg-[#09090c]/82 px-3 py-2">
              <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-white/60">
                {locMeta.districtTag} · {locMeta.timeStamp}
              </p>
              <p className="font-display text-xs tracking-[0.12em] text-white sm:text-base">
                {locMeta.name}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-white/65">
                Clues {save.collectedEvidence.length}/{EVIDENCE_LIST.length} · Links {save.unlockedDeductions.length}/{DEDUCTIONS.length}
              </p>
            </div>
            <div className="mt-1.5 border border-white/15 bg-[#09090c]/75 px-2.5 py-1.5 hidden sm:block">
              <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-white/55">
                {String(activeMission.index).padStart(2, '0')} · {activeMission.title}
              </p>
              <p className="mt-0.5 font-body text-[11px] text-white/80">{activeMission.objective}</p>
            </div>
          </div>

          {/* Gentle Landscape Hint on narrow portrait touch phones during active play */}
          {isTouchDevice && isPortrait && (
            <div className="pointer-events-none fixed left-1/2 top-24 z-10 flex -translate-x-1/2 items-center gap-2 border border-white/30 bg-[#0b0b0e]/90 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/80">
              <RotateCw className="h-3.5 w-3.5" /> Rotate to Landscape for best view
            </div>
          )}

          {/* Top-right Desktop Bar (hidden when TouchControls handles actions on phones/tablets) */}
          {!isTouchDevice && (
            <div className="fixed right-4 top-4 z-10 flex items-center gap-2">
              <button
                onClick={() => engineRef.current?.toggleCameraMode()}
                className="flex items-center gap-1.5 border border-white/25 bg-[#09090c]/82 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white/85 transition hover:border-white hover:bg-white hover:text-black cursor-pointer"
                title="Toggle Camera (V)"
              >
                <Camera className="h-3.5 w-3.5" />
                {cameraMode === 'third' ? '3P [V]' : '1P [V]'}
              </button>
              <button
                onClick={() => {
                  setMode('board');
                  engineRef.current?.setMode('board');
                }}
                className="flex items-center gap-1.5 border border-white/25 bg-[#09090c]/82 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white/85 transition hover:border-white hover:bg-white hover:text-black cursor-pointer"
              >
                <Waypoints className="h-3.5 w-3.5" /> Board [B]
              </button>
              <button
                onClick={() => {
                  setMode('journal');
                  engineRef.current?.setMode('journal');
                }}
                className="flex items-center gap-1.5 border border-white/25 bg-[#09090c]/82 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-white/85 transition hover:border-white hover:bg-white hover:text-black cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" /> Journal [J]
              </button>
              <button
                onClick={() => {
                  setPauseSettingsOpen(false);
                  setMode('paused');
                  engineRef.current?.setMode('paused');
                }}
                className="flex items-center border border-white/25 bg-[#09090c]/82 p-2 text-white/85 transition hover:border-white hover:bg-white hover:text-black cursor-pointer"
                aria-label="Pause"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Center Crosshair */}
          <div className="pointer-events-none fixed left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
            <div
              className={`h-1.5 w-1.5 rounded-full border border-white transition-transform ${
                interactTarget ? 'scale-150 bg-white' : 'bg-white/40'
              }`}
            />
          </div>

          {/* Forensic Focus Screen Markers */}
          {focusActive &&
            focusMarkers.map((mk) => (
              <div
                key={`${mk.type}_${mk.id}`}
                className="pointer-events-none fixed z-10 -translate-x-1/2 -translate-y-1/2"
                style={{ left: mk.x, top: mk.y }}
              >
                <div className="border border-white/80 bg-[#08080a]/88 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-white whitespace-nowrap">
                  {mk.label} · {mk.distance}m
                </div>
              </div>
            ))}

          {/* Context Interaction Prompt */}
          {interactTarget && (
            <div
              className="pointer-events-none fixed left-1/2 z-10 -translate-x-1/2"
              style={{
                bottom: isTouchDevice ? 'max(148px, calc(env(safe-area-inset-bottom) + 128px))' : '40px',
              }}
            >
              <div className="flex flex-col items-center gap-1 border border-white/55 bg-[#09090c]/92 px-4 py-2 text-center shadow-[0_0_40px_rgba(0,0,0,0.85)]">
                <div className="flex items-center gap-2">
                  <span className="border border-white bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-black">
                    {isTouchDevice
                      ? interactTarget.needsDust
                        ? 'HOLD DUST'
                        : 'ACT'
                      : interactTarget.needsDust
                        ? 'HOLD E'
                        : 'E'}
                  </span>
                  <span className="font-display text-xs tracking-[0.1em] text-white sm:text-sm">
                    {interactTarget.label}
                  </span>
                </div>
                {interactTarget.sublabel && (
                  <p className="font-mono text-[10px] text-white/65">{interactTarget.sublabel}</p>
                )}
                {dustState.active && (
                  <div className="mt-1 flex w-44 items-center gap-2">
                    <Fingerprint className="h-3.5 w-3.5 text-white" />
                    <div className="h-1.5 flex-1 bg-white/20">
                      <div
                        className="h-full bg-white transition-all duration-75"
                        style={{ width: `${Math.round(dustState.progress * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Pointer Lock hint on desktop only */}
          {!isTouchDevice && !pointerLocked && (
            <div className="pointer-events-none fixed bottom-3 right-4 z-10 font-mono text-[9px] uppercase tracking-[0.22em] text-white/40">
              Click viewport to lock look · Hold Q Focus · Space Jump · V Camera
            </div>
          )}
        </>
      )}

      {/* Toast Notification (positioned cleanly below HUD bar on mobile touch screens) */}
      {toast && (
        <div
          className="pointer-events-none fixed left-1/2 z-50 -translate-x-1/2 border border-white/70 bg-[#0b0b0e]/95 px-4 py-2 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-white shadow-[0_0_40px_rgba(0,0,0,0.9)] sm:text-[11px]"
          style={{
            top:
              mode === 'playing' && isTouchDevice
                ? 'max(68px, calc(env(safe-area-inset-top) + 56px))'
                : 'max(18px, env(safe-area-inset-top))',
          }}
        >
          {toast}
        </div>
      )}

      {/* Touch Controls — shown whenever touch capability is detected (phones AND tablets!) */}
      <TouchControls
        visible={mode === 'playing' && isTouchDevice}
        cameraMode={cameraMode}
        target={interactTarget}
        crouching={touchCrouching}
        onMove={handleTouchMove}
        onLook={handleTouchLook}
        onToggleRun={handleTouchRun}
        onToggleCrouch={handleTouchCrouch}
        onJump={handleTouchJump}
        onToggleCamera={handleTouchCamera}
        onFocusChange={handleTouchFocus}
        onDustChange={handleTouchDust}
        onInteract={handleTouchInteract}
        onOpenBoard={handleOpenBoard}
        onOpenJournal={handleOpenJournal}
        onPause={handleOpenPause}
      />

      {/* Title Screen Modals */}
      {mode === 'title' && titleModal === 'chapters' && (
        <ChaptersModal onClose={() => setTitleModal('none')} onPlay={hasSavedGame ? continueGame : executeNewGame} />
      )}
      {mode === 'title' && titleModal === 'settings' && (
        <SettingsModal settings={settings} onChange={updateSettings} onClose={() => setTitleModal('none')} />
      )}
      {mode === 'title' && titleModal === 'controls' && (
        <ControlsModal onClose={() => setTitleModal('none')} />
      )}
      {mode === 'title' && titleModal === 'about' && (
        <AboutModal
          onClose={() => setTitleModal('none')}
          canInstall={canInstall}
          isInstalled={isInstalled}
          isIOS={isIOS}
          onInstall={() => promptInstall()}
        />
      )}

      {/* Dialogue Overlay */}
      {mode === 'dialogue' && dialogueNode && (
        <DialogueOverlay
          node={dialogueNode}
          charId={activeCharId}
          save={save}
          evidenceItems={EVIDENCE_LIST.filter((e) => save.collectedEvidence.includes(e.id))}
          history={dialogueHistory}
          showPresent={showPresent}
          onTogglePresent={() => setShowPresent((s) => !s)}
          onChoose={(next, choice) => handleDialogueChoose(next, choice)}
          onContinue={() => {
            if (dialogueNode.next) {
              handleDialogueChoose(dialogueNode.next);
            } else {
              setDialogueNode(null);
              setDialogueHistory([]);
              setActiveCharId(null);
              handleCloseModalToPlay();
            }
          }}
          onPresentEvidence={handlePresentEvidence}
          onClose={() => {
            setDialogueNode(null);
            setDialogueHistory([]);
            setActiveCharId(null);
            handleCloseModalToPlay();
          }}
        />
      )}

      {/* Evidence Board */}
      {mode === 'board' && (
        <EvidenceBoardModal
          save={save}
          onUnlockDeduction={(id) => {
            noirAudio.playDeductionChord();
            const ded = DEDUCTIONS.find((d) => d.id === id);
            persistSave({
              ...saveRef.current,
              unlockedDeductions: [...saveRef.current.unlockedDeductions, id],
            });
            if (ded) showToast(`Deduction Confirmed — ${ded.title}`, 3400);
          }}
          onClose={handleCloseModalToPlay}
        />
      )}

      {/* Journal + Map + Multi-Slot Save/Load */}
      {mode === 'journal' && (
        <JournalModal
          save={save}
          saveSlots={saveSlots}
          onSaveSlot={handleSaveSlot}
          onLoadSlot={handleLoadSlot}
          onTravel={handleTravel}
          onOpenCloseCase={() => {
            setMode('close_case');
            engineRef.current?.setMode('close_case');
          }}
          onClose={handleCloseModalToPlay}
        />
      )}

      {/* Security Keypad */}
      {mode === 'keypad' && keypadCtx && (
        <KeypadModal
          title={keypadCtx === 'corporate_door' ? 'HALDEN LAB HATCH' : 'CRYO-VAULT PEDESTAL'}
          subtitle={keypadCtx === 'corporate_door' ? 'Meridian Halden Street Access' : 'Encrypted Optical Drive NOCTURNE'}
          expectedCode={ARCHIVE_KEYCODE}
          onSuccess={() => {
            if (keypadCtx === 'corporate_door') {
              persistSave({ ...saveRef.current, archiveUnlocked: true });
              showToast('Meridian Halden Hatch Unlocked.');
              setKeypadCtx(null);
              handleCloseModalToPlay();
            } else {
              persistSave({ ...saveRef.current, driveUnlocked: true });
              collectEvidence('nocturne_drive');
              setKeypadCtx(null);
              handleCloseModalToPlay();
            }
          }}
          onClose={handleCloseModalToPlay}
        />
      )}

      {/* Tunnel Relay Breaker Puzzle */}
      {mode === 'puzzle' && (
        <RelayPuzzleModal
          alreadySolved={save.relaySolved}
          onSolved={() => {
            if (!saveRef.current.relaySolved) {
              persistSave({ ...saveRef.current, relaySolved: true });
              showToast('Relay Restored — Halden Lab Bulkhead Unsealed!', 3800);
            }
            handleCloseModalToPlay();
          }}
          onClose={handleCloseModalToPlay}
        />
      )}

      {/* Generalized Terminal Modal */}
      {mode === 'terminal' && (
        <TerminalModal terminalId={activeTerminalId} onClose={handleCloseModalToPlay} />
      )}

      {/* Pause Menu */}
      {mode === 'paused' && !pauseSettingsOpen && !confirmRestartOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060608]/88 p-4 pt-safe pb-safe pl-safe pr-safe">
          <div className="max-h-[90dvh] w-full max-w-sm overflow-y-auto noir-scrollbar border border-white/30 bg-[#0b0b0e] p-6 sm:p-7">
            <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-white/55">
              Case Paused · {locMeta.name}
            </p>
            <h2 className="mt-1 font-display text-2xl tracking-[0.16em]">PAUSED</h2>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                onClick={handleCloseModalToPlay}
                className="flex items-center justify-center gap-2 border border-white bg-white py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-black cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-black" /> Resume
              </button>
              <button
                onClick={() => {
                  setMode('journal');
                  engineRef.current?.setMode('journal');
                }}
                className="flex items-center justify-center gap-2 border border-white/30 py-2.5 font-mono text-xs uppercase tracking-[0.2em] text-white/90 hover:border-white hover:bg-white hover:text-black cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" /> Journal & Save Slots
              </button>
              <button
                onClick={() => setPauseSettingsOpen(true)}
                className="flex items-center justify-center gap-2 border border-white/30 py-2.5 font-mono text-xs uppercase tracking-[0.2em] text-white/90 hover:border-white hover:bg-white hover:text-black cursor-pointer"
              >
                <Sliders className="h-3.5 w-3.5" /> Settings
              </button>
              <button
                onClick={() => {
                  resetTransientUiState();
                  setMode('title');
                  engineRef.current?.setMode('title');
                }}
                className="flex items-center justify-center gap-2 border border-white/25 py-2.5 font-mono text-xs uppercase tracking-[0.2em] text-white/75 hover:border-white hover:text-white cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5" /> Title Screen
              </button>
              <button
                onClick={requestNewGame}
                className="flex items-center justify-center gap-2 border border-white/15 py-2.5 font-mono text-xs uppercase tracking-[0.2em] text-white/55 hover:border-white/60 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restart Case
              </button>
            </div>
          </div>
        </div>
      )}
      {mode === 'paused' && pauseSettingsOpen && (
        <SettingsModal settings={settings} onChange={updateSettings} onClose={() => setPauseSettingsOpen(false)} />
      )}

      {/* Restart / New Case Confirmation Modal (protects existing progress!) */}
      {confirmRestartOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060608]/92 p-4 pt-safe pb-safe pl-safe pr-safe">
          <div className="max-h-[90dvh] w-full max-w-sm overflow-y-auto noir-scrollbar border border-white/35 bg-[#0b0b0e] p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-white/55">Overwrite Autosave?</p>
            <h3 className="mt-1 font-display text-xl tracking-[0.12em]">START NEW CASE</h3>
            <p className="mt-3 font-body text-sm text-white/70">
              You have {save.collectedEvidence.length}/{EVIDENCE_LIST.length} clues logged. Starting a new investigation resets autosave (manual save slots remain intact).
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                onClick={() => setConfirmRestartOpen(false)}
                className="border border-white/30 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-white/85 hover:border-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={executeNewGame}
                className="border border-white bg-white px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-black hover:bg-white/85 cursor-pointer"
              >
                Start Fresh
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Close Case & Endings */}
      {mode === 'close_case' && (
        <CloseCaseModal
          save={save}
          onSelectEnding={(end) => {
            setActiveEnding(end);
            setMode('ending');
            engineRef.current?.setMode('ending');
          }}
          onClose={handleCloseModalToPlay}
        />
      )}
      {mode === 'ending' && activeEnding && (
        <CaseClosedOverlay
          ending={activeEnding}
          save={save}
          onRestart={executeNewGame}
          onTitle={() => {
            resetTransientUiState();
            setActiveEnding(null);
            setMode('title');
            engineRef.current?.setMode('title');
          }}
        />
      )}
    </div>
  );
}
