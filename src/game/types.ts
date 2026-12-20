export type LocationId =
  | 'plaza'
  | 'boulevard'
  | 'seine_quai'
  | 'industrial_yard'
  | 'press_loft'
  | 'residential'
  | 'transit'
  | 'corporate'
  | 'government'
  | 'rooftop'
  | 'drain_office'
  | 'safehouse'
  | 'archive_vault';

export type GameMode =
  | 'title'
  | 'prologue'
  | 'playing'
  | 'dialogue'
  | 'board'
  | 'journal'
  | 'keypad'
  | 'puzzle'
  | 'terminal'
  | 'paused'
  | 'close_case'
  | 'ending';

export type CameraMode = 'third' | 'first';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY?: number; // optional low box height for ground stepping
}

export interface GroundBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

export type EvidenceRelationKind = 'supports' | 'contradicts' | 'reveals' | 'unlocks';

export interface EvidenceRelation {
  targetId: string;
  kind: EvidenceRelationKind;
  note: string;
}

export interface EvidenceDef {
  id: string;
  title: string;
  location: LocationId;
  category: 'physical' | 'document' | 'biometric' | 'audio';
  spotLabel: string;
  position: Vec3;
  summary: string;
  detail: string;
  dustable?: boolean;
  printNote?: string;
  requiresCode?: string;
  optional?: boolean;
  relations?: EvidenceRelation[];
  hint?: string;
  propType:
    | 'paper'
    | 'case'
    | 'watch'
    | 'mug'
    | 'frame'
    | 'dictaphone'
    | 'ledger'
    | 'tape'
    | 'pass'
    | 'drive'
    | 'gauze'
    | 'button'
    | 'card'
    | 'badge'
    | 'key'
    | 'dossier'
    | 'radio'
    | 'letter'
    | 'film';
}

export interface DeductionDef {
  id: string;
  pair: [string, string];
  title: string;
  insight: string;
  optional?: boolean;
  hint?: string;
}

export interface DialogueChoice {
  label: string;
  next: string;
  setsFlag?: string;
  requiresEvidence?: string;
  requiresFlag?: string;
  hideIfFlag?: string;
  trustDelta?: Record<string, number>;
  contradictionId?: string;
  tag?: 'evidence' | 'contradict' | 'trust' | 'followup';
}

export interface DialogueNode {
  id: string;
  speaker: string;
  role: string;
  text: string;
  choices?: DialogueChoice[];
  next?: string;
  endsDialogue?: boolean;
  setsFlag?: string;
}

export interface PresentReaction {
  speaker: string;
  role: string;
  text: string;
  unlocksFlag?: string;
  contradictionId?: string;
  trustDelta?: Record<string, number>;
  nextNode?: string;
}

export interface CharacterDef {
  id: string;
  name: string;
  role: string;
  location: LocationId;
  position: Vec3;
  rotationY: number;
  voicePitch: number;
  hasHat?: boolean;
  coatStyle: 'trench' | 'suit' | 'lab' | 'cardigan' | 'uniform';
  heightScale?: number;
  patrol?: Vec3[];
  patrolSpeed?: number;
  startNode: string;
  nodes: Record<string, DialogueNode>;
  presentReactions: Record<string, PresentReaction>;
  defaultPresentLine: string;
}

export type DoorLockKind =
  | 'archive_code'
  | 'transit_relay'
  | 'safehouse_clue'
  | 'archive_access'
  | 'drain_hatch'
  | 'newsroom_access'
  | 'industrial_gate';

export interface DoorDef {
  id: string;
  label: string;
  signTitle: string;
  signSub?: string;
  location: LocationId;
  position: Vec3;
  rotationY: number;
  targetLocation: LocationId;
  targetSpawn: Vec3;
  targetYaw: number;
  lockedBy?: DoorLockKind;
  lockHint?: string;
  isElevator?: boolean;
}

export type TerminalMode =
  | 'districts'
  | 'transit_logs'
  | 'halden_logs'
  | 'office_logs'
  | 'archive_logs'
  | 'press_logs'
  | 'newsroom_logs';

export interface TerminalDef {
  id: string;
  title: string;
  subtitle: string;
  location: LocationId;
  position: Vec3;
  rotationY: number;
  mode: TerminalMode;
}

export interface TerminalLogEntry {
  id: string;
  code: string;
  title: string;
  timestamp: string;
  body: string;
  clearance: string;
}

export interface PuzzleObjectDef {
  id: string;
  label: string;
  sublabel: string;
  location: LocationId;
  position: Vec3;
}

export interface LocationMeta {
  id: LocationId;
  name: string;
  subtitle: string;
  timeStamp: string;
  surface: 'wet' | 'wood' | 'concrete' | 'tile' | 'marble' | 'steel';
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  spawn: Vec3;
  spawnYaw: number;
  description: string;
  districtTag: string;
  optional?: boolean;
}

export interface MissionDef {
  id: string;
  index: number;
  title: string;
  objective: string;
  locationHint: LocationId;
}

export interface SideLeadDef {
  id: string;
  title: string;
  subtitle: string;
  locationHint: LocationId;
  description: string;
  hint: string;
  requiredEvidence?: string[];
  requiredAnyFlags?: string[];
  requiredDeductions?: string[];
  completionNote: string;
}

export interface SideLeadStatus {
  def: SideLeadDef;
  completed: boolean;
  progress: number;
  total: number;
}

export interface OpenQuestion {
  id: string;
  question: string;
  locationHint: LocationId;
  priority: 'core' | 'optional';
}

export interface EndingDef {
  id: EndingId;
  numeral: string;
  title: string;
  subtitle: string;
  description: string;
  requiredEvidence?: string[];
  requiredDeductions?: number;
  epilogue: string[];
}

export type EndingId = 'quiet_departure' | 'scapegoat' | 'black_veil';

export interface DecisionFactor {
  label: string;
  impact: 'positive' | 'negative' | 'neutral';
  detail: string;
}

export interface CharacterTrustSummary {
  id: string;
  name: string;
  role: string;
  score: number;
  stance: 'Hostile' | 'Guarded' | 'Neutral' | 'Cooperative' | 'Allied';
}

export interface EndingEvaluation {
  endingId: EndingId;
  outcomeLabel: string;
  headline: string;
  factors: DecisionFactor[];
  epilogueAddons: string[];
  trustSummary: CharacterTrustSummary[];
  coreEvidenceCount: number;
  coreEvidenceTotal: number;
  optionalEvidenceCount: number;
  optionalEvidenceTotal: number;
  contradictionsCount: number;
  completedLeadsCount: number;
  totalLeadsCount: number;
  overlookedEvidence: string[];
}

export interface SaveState {
  version?: number;
  location: LocationId;
  visitedLocations: LocationId[];
  collectedEvidence: string[];
  dustedEvidence: string[];
  unlockedDeductions: string[];
  talkedCharacters: string[];
  flags: string[];
  archiveUnlocked: boolean;
  driveUnlocked: boolean;
  relaySolved: boolean;
  savedAt?: string;
  // Chapter One expansion fields (all optional for full v1 / legacy compatibility)
  trust?: Record<string, number>;
  exposedContradictions?: string[];
  completedLeads?: string[];
  dialogueAsked?: string[];
}

export interface SaveSlotSummary {
  slotId: string;
  label: string;
  state: SaveState;
}

export type QualityPreset = 'low' | 'medium' | 'high';

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  ambienceVolume: number;
  sfxVolume: number;
  muted?: boolean;
  mouseSensitivity: number;
  quality: QualityPreset;
  adaptiveQuality: boolean;
  filmGrain: boolean;
  invertY: boolean;
  cameraMode: CameraMode;
}

export interface InteractTarget {
  type: 'evidence' | 'character' | 'door' | 'terminal' | 'puzzle';
  id: string;
  label: string;
  sublabel?: string;
  dustable?: boolean;
  needsDust?: boolean;
  locked?: boolean;
  distance: number;
}

export interface FocusMarker {
  id: string;
  label: string;
  x: number;
  y: number;
  inFront: boolean;
  distance: number;
  type: 'evidence' | 'character' | 'door' | 'terminal' | 'puzzle';
}

export interface PrologueBeat {
  id: string;
  title: string;
  caption: string;
  sub: string;
  duration: number;
  cameraPos: Vec3;
  lookAt: Vec3;
}

export interface DistrictEntry {
  id: string;
  numeral: string;
  name: string;
  classification: string;
  status: string;
  architecture: string;
  log: string;
  surveillanceNote: string;
}

export interface CityMapNode {
  id: LocationId;
  x: number; // SVG coordinate 0..760
  y: number; // SVG coordinate 0..500
  w: number;
  h: number;
  sectorCode: string;
  shortName: string;
  kind: 'exterior' | 'interior' | 'underground' | 'secret' | 'apex';
  landmarkLabel?: string;
}

export interface CityMapEdge {
  from: LocationId;
  to: LocationId;
  routeKind: 'street' | 'bridge' | 'rail' | 'lift' | 'secret' | 'passage';
}

