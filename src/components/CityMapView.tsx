import React, { useMemo, useState } from 'react';
import {
  Compass,
  EyeOff,
  Lock,
  MapPin,
  Navigation,
  Sparkles,
  Unlock,
} from 'lucide-react';
import {
  CHARACTERS,
  DOORS,
  EVIDENCE_LIST,
  LOCATIONS,
} from '../game/storyData';
import {
  getDoorUnlockReason,
  isDoorUnlocked,
  isLocationDiscovered,
} from '../game/caseLogic';
import { CityMapEdge, CityMapNode, LocationId, SaveState } from '../game/types';

export const CITY_MAP_NODES: CityMapNode[] = [
  { id: 'rooftop', x: 380, y: 42, w: 126, h: 42, sectorCode: 'APEX · 340M', shortName: 'Zenith Spire', kind: 'apex', landmarkLabel: 'HELIPAD' },
  { id: 'residential', x: 146, y: 126, w: 126, h: 48, sectorCode: 'SEC 03', shortName: 'Tower 18 · Apt. 4B', kind: 'interior' },
  { id: 'safehouse', x: 42, y: 204, w: 112, h: 42, sectorCode: 'SUB 03', shortName: 'Cellar Annex', kind: 'secret' },
  { id: 'plaza', x: 380, y: 132, w: 146, h: 56, sectorCode: 'SEC 01 · HUB', shortName: 'Méridien Plaza', kind: 'exterior', landmarkLabel: 'CRIME SCENE' },
  { id: 'corporate', x: 618, y: 126, w: 132, h: 48, sectorCode: 'SEC 05', shortName: 'Halden Lab 03', kind: 'interior' },
  { id: 'transit', x: 170, y: 226, w: 126, h: 48, sectorCode: 'SEC 04', shortName: 'Ligne 14 Metro', kind: 'underground' },
  { id: 'drain_office', x: 122, y: 304, w: 116, h: 42, sectorCode: 'SEC 06', shortName: 'Ops Office', kind: 'secret' },
  { id: 'press_loft', x: 276, y: 286, w: 118, h: 42, sectorCode: 'PRESS 51', shortName: 'Newsroom Loft', kind: 'secret' },
  { id: 'boulevard', x: 380, y: 230, w: 146, h: 50, sectorCode: 'SEC 01 · W', shortName: 'Bd. St-Méridien', kind: 'exterior', landmarkLabel: 'TRAMWAY' },
  { id: 'government', x: 604, y: 230, w: 132, h: 48, sectorCode: 'SEC 07', shortName: 'Préfecture Hall', kind: 'interior' },
  { id: 'archive_vault', x: 678, y: 318, w: 116, h: 42, sectorCode: 'VAULT 09', shortName: 'Sealed Vault 09', kind: 'secret' },
  { id: 'seine_quai', x: 432, y: 332, w: 142, h: 48, sectorCode: 'SEINE', shortName: 'Pont de l’Éclipse', kind: 'exterior', landmarkLabel: 'RIVER BRIDGE' },
  { id: 'industrial_yard', x: 432, y: 424, w: 142, h: 46, sectorCode: 'SEC 02 · IVRY', shortName: 'Ivry Coolant Yard', kind: 'exterior' },
];

export const CITY_MAP_EDGES: CityMapEdge[] = [
  { from: 'plaza', to: 'rooftop', routeKind: 'lift' },
  { from: 'corporate', to: 'rooftop', routeKind: 'lift' },
  { from: 'government', to: 'rooftop', routeKind: 'lift' },
  { from: 'plaza', to: 'residential', routeKind: 'street' },
  { from: 'residential', to: 'safehouse', routeKind: 'secret' },
  { from: 'plaza', to: 'transit', routeKind: 'rail' },
  { from: 'transit', to: 'drain_office', routeKind: 'secret' },
  { from: 'transit', to: 'corporate', routeKind: 'rail' },
  { from: 'plaza', to: 'corporate', routeKind: 'passage' },
  { from: 'plaza', to: 'government', routeKind: 'street' },
  { from: 'government', to: 'archive_vault', routeKind: 'secret' },
  { from: 'plaza', to: 'boulevard', routeKind: 'street' },
  { from: 'boulevard', to: 'press_loft', routeKind: 'secret' },
  { from: 'boulevard', to: 'seine_quai', routeKind: 'bridge' },
  { from: 'government', to: 'seine_quai', routeKind: 'passage' },
  { from: 'seine_quai', to: 'industrial_yard', routeKind: 'bridge' },
  { from: 'transit', to: 'industrial_yard', routeKind: 'rail' },
];

interface CityMapViewProps {
  save: SaveState;
  missionLoc: LocationId;
  onTravel: (loc: LocationId) => void;
}

export const CityMapView: React.FC<CityMapViewProps> = ({
  save,
  missionLoc,
  onTravel,
}) => {
  const [selectedId, setSelectedId] = useState<LocationId>(save.location);

  const nodeById = useMemo(() => {
    const map = new Map<LocationId, CityMapNode>();
    for (const n of CITY_MAP_NODES) map.set(n.id, n);
    return map;
  }, []);

  const discoveryMap = useMemo(() => {
    const m = new Map<LocationId, boolean>();
    for (const n of CITY_MAP_NODES) {
      m.set(n.id, isLocationDiscovered(n.id, save));
    }
    return m;
  }, [save]);

  const discoveredCount = useMemo(
    () => CITY_MAP_NODES.filter((n) => discoveryMap.get(n.id)).length,
    [discoveryMap]
  );

  const canAccess = (locId: LocationId): { ok: boolean; reason: string | null; unlockedNote: string | null } => {
    if (locId === save.location || save.visitedLocations.includes(locId)) {
      return { ok: true, reason: null, unlockedNote: null };
    }
    const inbound = DOORS.filter((d) => d.targetLocation === locId);
    if (inbound.length === 0) return { ok: true, reason: null, unlockedNote: null };
    const openDoor = inbound.find((d) => isDoorUnlocked(d, save));
    if (openDoor) {
      return { ok: true, reason: null, unlockedNote: getDoorUnlockReason(openDoor, save) };
    }
    return {
      ok: false,
      reason: inbound[0].lockHint ?? 'Sealed — explore adjacent districts to unlock.',
      unlockedNote: null,
    };
  };

  const selectedDiscovered = discoveryMap.get(selectedId) ?? false;
  const selectedMeta = LOCATIONS[selectedId];
  const selectedNode = nodeById.get(selectedId)!;
  const selectedAccess = canAccess(selectedId);
  const selectedEvidence = EVIDENCE_LIST.filter((e) => e.location === selectedId);
  const selectedFound = selectedEvidence.filter((e) => save.collectedEvidence.includes(e.id)).length;
  const selectedWitnesses = CHARACTERS.filter((c) => c.location === selectedId);
  const connectedRoutes = CITY_MAP_EDGES.filter(
    (e) => e.from === selectedId || e.to === selectedId
  ).map((e) => {
    const other = e.from === selectedId ? e.to : e.from;
    return {
      id: other,
      routeKind: e.routeKind,
      discovered: discoveryMap.get(other) ?? false,
      name: LOCATIONS[other].name,
    };
  });

  return (
    <div className="space-y-4">
      {/* Header Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em] text-zinc-400">
        <div className="flex items-center gap-2 text-zinc-200">
          <Compass className="h-3.5 w-3.5" />
          <span>Paris 2054 · Schematic City Grid</span>
          <span className="border border-white/20 px-1.5 py-0.5 text-[9px] text-zinc-300">
            {discoveredCount}/{CITY_MAP_NODES.length} Mapped
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[9px] text-zinc-400">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-white" /> Current
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 border border-white" /> Objective
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 border border-dashed border-zinc-500" /> Unmapped
          </span>
        </div>
      </div>

      {/* Interactive Architectural SVG Map */}
      <div className="relative overflow-hidden border border-white/20 bg-[#050507]">
        <svg
          viewBox="0 0 760 470"
          className="block h-auto w-full select-none"
          role="img"
          aria-label="Interactive Paris 2054 City Navigation Map"
        >
          {/* Drafting Grid */}
          <defs>
            <pattern id="parisGrid" width="38" height="38" patternUnits="userSpaceOnUse">
              <path
                d="M 38 0 L 0 0 0 38"
                fill="none"
                stroke="rgba(255,255,255,0.045)"
                strokeWidth="1"
              />
            </pattern>
            <linearGradient id="seineBand" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(255,255,255,0.06)" />
              <stop offset="50%" stopColor="rgba(255,255,255,0.14)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.06)" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="760" height="470" fill="url(#parisGrid)" />

          {/* Stylized Seine River Band */}
          <path
            d="M 0 330 Q 170 370 340 336 T 760 326 L 760 368 Q 520 356 340 374 T 0 366 Z"
            fill="url(#seineBand)"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="1"
          />
          <text
            x="24"
            y="354"
            fill="rgba(255,255,255,0.28)"
            fontSize="9"
            letterSpacing="4"
            fontFamily="monospace"
          >
            LA SEINE · 2054
          </text>

          {/* Compass Indicator */}
          <g transform="translate(718, 42)" opacity="0.6">
            <circle cx="0" cy="0" r="18" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
            <path d="M 0 -14 L 3 2 L -3 2 Z" fill="#fff" />
            <text x="0" y="-22" textAnchor="middle" fill="#fff" fontSize="8" letterSpacing="2">
              N
            </text>
          </g>

          {/* Sector Watermarks */}
          <text x="20" y="28" fill="rgba(255,255,255,0.14)" fontSize="9" letterSpacing="3">
            RIVE DROITE · FINANCIAL / RESIDENTIAL
          </text>
          <text x="20" y="454" fill="rgba(255,255,255,0.14)" fontSize="9" letterSpacing="3">
            RIVE GAUCHE · IVRY / INDUSTRIAL BELT
          </text>

          {/* Connection Routes (only drawn between discovered districts to preserve fog-of-war) */}
          {CITY_MAP_EDGES.map((edge) => {
            const a = nodeById.get(edge.from);
            const b = nodeById.get(edge.to);
            if (!a || !b) return null;
            const aDisc = discoveryMap.get(edge.from);
            const bDisc = discoveryMap.get(edge.to);
            if (!aDisc && !bDisc) return null;
            const bothDisc = Boolean(aDisc && bDisc);
            const dashed =
              edge.routeKind === 'rail' ||
              edge.routeKind === 'secret' ||
              edge.routeKind === 'lift' ||
              !bothDisc;
            return (
              <line
                key={`${edge.from}-${edge.to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={
                  !bothDisc
                    ? 'rgba(255,255,255,0.12)'
                    : edge.routeKind === 'bridge'
                      ? 'rgba(255,255,255,0.62)'
                      : edge.routeKind === 'secret'
                        ? 'rgba(255,255,255,0.34)'
                        : 'rgba(255,255,255,0.42)'
                }
                strokeWidth={edge.routeKind === 'bridge' || edge.routeKind === 'street' ? 1.8 : 1.1}
                strokeDasharray={dashed ? '4 4' : undefined}
              />
            );
          })}

          {/* Location Nodes */}
          {CITY_MAP_NODES.map((node) => {
            const discovered = discoveryMap.get(node.id) ?? false;
            const isCurrent = save.location === node.id;
            const isSelected = selectedId === node.id;
            const isMission = missionLoc === node.id && discovered;
            const visited = save.visitedLocations.includes(node.id);
            const access = canAccess(node.id);
            const evTotal = EVIDENCE_LIST.filter((e) => e.location === node.id).length;
            const evFound = EVIDENCE_LIST.filter(
              (e) => e.location === node.id && save.collectedEvidence.includes(e.id)
            ).length;
            const rx = node.x - node.w / 2;
            const ry = node.y - node.h / 2;

            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={discovered ? `${node.shortName} (${node.sectorCode})` : 'Undiscovered sector'}
                onClick={() => setSelectedId(node.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
                style={{ cursor: 'pointer', outline: 'none' }}
                opacity={discovered ? 1 : 0.42}
              >
                {/* Objective pulsing outer frame */}
                {isMission && !isCurrent && (
                  <rect
                    x={rx - 4}
                    y={ry - 4}
                    width={node.w + 8}
                    height={node.h + 8}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                )}
                {/* Selected highlight frame */}
                {isSelected && (
                  <rect
                    x={rx - 2.5}
                    y={ry - 2.5}
                    width={node.w + 5}
                    height={node.h + 5}
                    fill="none"
                    stroke="rgba(255,255,255,0.85)"
                    strokeWidth="1.2"
                  />
                )}
                {/* Main Node Box */}
                <rect
                  x={rx}
                  y={ry}
                  width={node.w}
                  height={node.h}
                  fill={
                    !discovered
                      ? 'rgba(10,10,12,0.85)'
                      : isCurrent
                        ? '#f4f4f0'
                        : visited
                          ? 'rgba(255,255,255,0.12)'
                          : 'rgba(12,12,16,0.92)'
                  }
                  stroke={
                    !discovered
                      ? 'rgba(255,255,255,0.22)'
                      : isCurrent
                        ? '#ffffff'
                        : access.ok
                          ? 'rgba(255,255,255,0.52)'
                          : 'rgba(255,255,255,0.28)'
                  }
                  strokeWidth={isCurrent ? 2 : 1}
                  strokeDasharray={!discovered ? '3 3' : undefined}
                />
                {discovered ? (
                  <>
                    <text
                      x={node.x}
                      y={node.y - 8}
                      textAnchor="middle"
                      fill={isCurrent ? '#0a0a0c' : 'rgba(255,255,255,0.55)'}
                      fontSize="7.5"
                      letterSpacing="1.6"
                      fontFamily="monospace"
                    >
                      {node.sectorCode}
                      {!access.ok ? ' · LOCKED' : ''}
                    </text>
                    <text
                      x={node.x}
                      y={node.y + 5}
                      textAnchor="middle"
                      fill={isCurrent ? '#050507' : '#f4f4f0'}
                      fontSize="10"
                      fontWeight="600"
                      letterSpacing="0.5"
                    >
                      {node.shortName}
                    </text>
                    <text
                      x={node.x}
                      y={node.y + 17}
                      textAnchor="middle"
                      fill={isCurrent ? '#26262b' : 'rgba(255,255,255,0.48)'}
                      fontSize="7.5"
                      letterSpacing="1"
                      fontFamily="monospace"
                    >
                      {isCurrent
                        ? 'CURRENT POSITION'
                        : `${evFound}/${evTotal} CLUES${LOCATIONS[node.id].optional ? ' · OPT' : ''}`}
                    </text>
                  </>
                ) : (
                  <>
                    <text
                      x={node.x}
                      y={node.y - 3}
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.42)"
                      fontSize="9"
                      fontFamily="monospace"
                      letterSpacing="2"
                    >
                      UNMAPPED
                    </text>
                    <text
                      x={node.x}
                      y={node.y + 10}
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.28)"
                      fontSize="8"
                      fontFamily="monospace"
                    >
                      ? ? ?
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected District Inspector Panel */}
      <div className="border border-white/20 bg-white/[0.03] p-4">
        {selectedDiscovered ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[9px] uppercase tracking-[0.24em] text-zinc-400">
                  <span>{selectedMeta.districtTag}</span>
                  {selectedMeta.optional && (
                    <span className="inline-flex items-center gap-1 border border-white/20 px-1.5 py-0.5 text-zinc-300">
                      <Sparkles className="h-2.5 w-2.5" /> Optional Sector
                    </span>
                  )}
                  {selectedNode.landmarkLabel && (
                    <span className="border border-white/15 px-1.5 py-0.5 text-zinc-400">
                      {selectedNode.landmarkLabel}
                    </span>
                  )}
                  {save.location === selectedId && (
                    <span className="bg-white px-1.5 py-0.5 text-black font-semibold">
                      Here
                    </span>
                  )}
                </div>
                <h4 className="mt-1.5 font-serif text-lg text-white">
                  {selectedMeta.name}
                </h4>
                <div className="text-[11px] text-zinc-400">{selectedMeta.subtitle}</div>
              </div>

              <button
                type="button"
                disabled={!selectedAccess.ok || save.location === selectedId}
                onClick={() => onTravel(selectedId)}
                className={`inline-flex items-center gap-1.5 border px-4 py-2 text-[10px] uppercase tracking-[0.2em] transition ${
                  save.location === selectedId
                    ? 'border-white/20 bg-white/10 text-zinc-400 cursor-default'
                    : selectedAccess.ok
                      ? 'border-white bg-white text-black hover:bg-zinc-200 cursor-pointer'
                      : 'border-white/15 bg-transparent text-zinc-500 cursor-not-allowed'
                }`}
              >
                {save.location === selectedId ? (
                  <>
                    <MapPin className="h-3 w-3" /> Current Location
                  </>
                ) : selectedAccess.ok ? (
                  <>
                    <Navigation className="h-3 w-3" /> Travel Here
                  </>
                ) : (
                  <>
                    <Lock className="h-3 w-3" /> Locked
                  </>
                )}
              </button>
            </div>

            <p className="text-xs leading-relaxed text-zinc-300">
              {selectedMeta.description}
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-3 text-[10px] uppercase tracking-[0.16em] text-zinc-400">
              <span>
                Evidence:{' '}
                <strong className="text-zinc-100">
                  {selectedFound}/{selectedEvidence.length}
                </strong>
              </span>
              <span>
                Witnesses:{' '}
                <strong className="text-zinc-100">
                  {selectedWitnesses.length > 0
                    ? selectedWitnesses.map((w) => w.name).join(', ')
                    : 'None'}
                </strong>
              </span>
              {selectedAccess.unlockedNote && (
                <span className="inline-flex items-center gap-1 text-zinc-200">
                  <Unlock className="h-3 w-3" /> {selectedAccess.unlockedNote}
                </span>
              )}
            </div>

            {!selectedAccess.ok && selectedAccess.reason && (
              <div className="border border-white/15 bg-black/50 px-3 py-2 text-[11px] text-zinc-300">
                <Lock className="mr-1.5 inline h-3 w-3 text-zinc-400" />
                {selectedAccess.reason}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[9px] uppercase tracking-[0.2em] text-zinc-500">
                Connected:
              </span>
              {connectedRoutes.map((r) => (
                <button
                  key={`${r.id}-${r.routeKind}`}
                  type="button"
                  onClick={() => setSelectedId(r.id)}
                  className="border border-white/15 px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] text-zinc-300 transition hover:border-white/50 hover:text-white cursor-pointer"
                >
                  {r.discovered ? `${r.name} · ${r.routeKind}` : 'Unmapped Route'}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 py-2 text-zinc-400">
            <EyeOff className="h-5 w-5 shrink-0 text-zinc-500" />
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-zinc-200">
                Unmapped Sector
              </div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                This location remains concealed until you explore adjacent streets, question witnesses, or recover a lead pointing toward it.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
