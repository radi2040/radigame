import {
  CharacterDef,
  ColliderBox,
  DeductionDef,
  DistrictEntry,
  DoorDef,
  EndingDef,
  EvidenceDef,
  GameSettings,
  GroundBox,
  LocationId,
  LocationMeta,
  MissionDef,
  PrologueBeat,
  PuzzleObjectDef,
  SideLeadDef,
  TerminalDef,
  TerminalLogEntry,
  TerminalMode,
} from './types';

export const ARCHIVE_KEYCODE = '0411';
export const RELAY_SOLUTION = [true, false, true, true] as const; // BUS-A ON, AUX OFF, COIL ON, SEAL ON

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.78,
  musicVolume: 0.58,
  ambienceVolume: 0.65,
  sfxVolume: 0.85,
  muted: false,
  mouseSensitivity: 1.0,
  quality: 'high',
  adaptiveQuality: true,
  filmGrain: true,
  invertY: false,
  cameraMode: 'third',
};

export const PROLOGUE_BEATS: PrologueBeat[] = [
  {
    id: 'p1',
    title: 'PARIS · 2054',
    caption: 'Above the flooded Seine, brutalist glass splits the storm into black and white.',
    sub: '11 November · 01:47 CET · Financial Sector',
    duration: 4.4,
    cameraPos: { x: -4.2, y: 11.5, z: 24 },
    lookAt: { x: 0, y: 3.4, z: -8 },
  },
  {
    id: 'p2',
    title: 'PROTOCOL NOCTURNE',
    caption: 'At 23:58, Prefect Delacroix stamped Dr. Hélène Sorel’s file closed: Voluntary Departure.',
    sub: 'Case 54-1109 · Sealed by Executive Decree',
    duration: 4.6,
    cameraPos: { x: 8.5, y: 5.2, z: 12 },
    lookAt: { x: -1.5, y: 2.0, z: -6 },
  },
  {
    id: 'p3',
    title: 'THE QUIET CITY',
    caption: 'Thirteen interconnected streets, rooms, and river sectors bound by rain, rail, and sealed ink.',
    sub: 'Inspector Julien Vasseur · Internal Homicide',
    duration: 4.6,
    cameraPos: { x: -7.2, y: 2.8, z: 8.5 },
    lookAt: { x: 2.0, y: 1.5, z: -4 },
  },
  {
    id: 'p4',
    title: 'RENAISSANCE: BLACK VEIL',
    caption: 'Walk the plaza. Trace the rail. Break the story they wrote before sunrise.',
    sub: 'Hold Q for Forensic Focus · V toggles camera · E interacts',
    duration: 4.0,
    cameraPos: { x: 0.4, y: 2.4, z: 14.5 },
    lookAt: { x: 0, y: 1.6, z: 0 },
  },
];

export const LOCATIONS: Record<LocationId, LocationMeta> = {
  plaza: {
    id: 'plaza',
    name: 'Tour Méridien Plaza',
    subtitle: 'Central Financial District & Rue Gaudriot',
    timeStamp: '02:04 CET',
    surface: 'wet',
    districtTag: 'SECTOR 01 · 03',
    bounds: { minX: -14.5, maxX: 14.5, minZ: -18.5, maxZ: 18.5 },
    spawn: { x: 0.0, y: 0, z: 11.8 },
    spawnYaw: 0,
    description:
      'Wet cobblestones, brutalist financial towers, elevated mag-rail viaduct, autonomous Prefecture cruisers, and portals to every sector of the city.',
  },
  residential: {
    id: 'residential',
    name: 'Tower 18 · Residential',
    subtitle: 'Brutalist Megastructure · Apt. 4B',
    timeStamp: '02:19 CET',
    surface: 'wood',
    districtTag: 'SECTOR 03',
    bounds: { minX: -7.4, maxX: 7.4, minZ: -6.4, maxZ: 6.4 },
    spawn: { x: 0, y: 0, z: 4.8 },
    spawnYaw: 0,
    description:
      'Dr. Hélène Sorel’s rain-streaked fourth-floor studio. Venetian shadows across parquet, interrupted coffee, and a concealed door behind the east wall.',
  },
  safehouse: {
    id: 'safehouse',
    name: 'Rue Gaudriot · Cellar Annex',
    subtitle: 'Dr. Sorel’s Hidden Contingency Room',
    timeStamp: '02:27 CET',
    surface: 'wood',
    districtTag: 'SECTOR 03 · SUB',
    bounds: { minX: -5.1, maxX: 5.1, minZ: -4.2, maxZ: 4.2 },
    spawn: { x: 0, y: 0, z: 3.1 },
    spawnYaw: 0,
    optional: true,
    description:
      'A narrow concrete-and-timber cellar behind Tower 18’s stairwell. Emergency transceiver, spare cot, and the proof Hélène never planned to leave Paris.',
  },
  transit: {
    id: 'transit',
    name: 'Station Gaudriot · Ligne 14',
    subtitle: 'Underground Transit & Abandoned Tunnel',
    timeStamp: '02:34 CET',
    surface: 'tile',
    districtTag: 'SECTOR 04 · 06',
    bounds: { minX: -9.2, maxX: 9.2, minZ: -7.4, maxZ: 7.4 },
    spawn: { x: -6.4, y: 0.25, z: 4.6 },
    spawnYaw: -Math.PI / 2,
    description:
      'Wet tiled metro platform, phantom express corridor, power junction panel, a locked maintenance office, and the sub-Seine hatch to Meridian Halden.',
  },
  drain_office: {
    id: 'drain_office',
    name: 'Ligne 14 · Maintenance Office',
    subtitle: 'Abandoned Transit Office · Sector 06',
    timeStamp: '02:41 CET',
    surface: 'concrete',
    districtTag: 'SECTOR 06 · OPS',
    bounds: { minX: -5.2, maxX: 5.2, minZ: -4.2, maxZ: 4.2 },
    spawn: { x: 0, y: 0, z: 3.1 },
    spawnYaw: 0,
    optional: true,
    description:
      'Water-stained foreman’s office off Platform 2. Forgotten dispatch orders, coerced shift logs, and the cellar tag leading under Rue Gaudriot.',
  },
  corporate: {
    id: 'corporate',
    name: 'Meridian Halden HQ',
    subtitle: 'Corporate Enclave · Restricted Lab 03',
    timeStamp: '02:51 CET',
    surface: 'concrete',
    districtTag: 'SECTOR 05',
    bounds: { minX: -8.6, maxX: 8.6, minZ: -7.2, maxZ: 7.2 },
    spawn: { x: 0, y: 0, z: 5.5 },
    spawnYaw: 0,
    description:
      'Sterile titanium research annex beneath the boulevard. Examination bay, spinning tape reels, server monoliths, and the Nocturne cryo-vault.',
  },
  government: {
    id: 'government',
    name: 'Préfecture Centrale',
    subtitle: 'Governmental Hall & Executive Archive',
    timeStamp: '03:08 CET',
    surface: 'marble',
    districtTag: 'SECTOR 07',
    bounds: { minX: -8.6, maxX: 8.6, minZ: -8.6, maxZ: 8.6 },
    spawn: { x: 0, y: 0, z: 6.8 },
    spawnYaw: 0,
    description:
      'Monumental colonnaded limestone chamber ruled by overhead shafts of light, towering sealed files, and a restricted vault off the east arcade.',
  },
  archive_vault: {
    id: 'archive_vault',
    name: 'Sealed Vault 09 · Prefecture',
    subtitle: 'Restricted Cohort Fourteen Records',
    timeStamp: '03:17 CET',
    surface: 'marble',
    districtTag: 'SECTOR 07 · SEALED',
    bounds: { minX: -6.0, maxX: 6.0, minZ: -5.2, maxZ: 5.2 },
    spawn: { x: 0, y: 0, z: 3.9 },
    spawnYaw: 0,
    optional: true,
    description:
      'Cold subterranean microfilm vault guarded by towering steel stacks. Houses the original 2049 charter drafts and the erased file on Subject 09.',
  },
  rooftop: {
    id: 'rooftop',
    name: 'Zenith Spire Rooftop',
    subtitle: 'Extraction Helipad · 340m Elevation',
    timeStamp: '03:26 CET',
    surface: 'steel',
    districtTag: 'SECTOR 01 · APEX',
    bounds: { minX: -10.5, maxX: 10.5, minZ: -10.5, maxZ: 10.5 },
    spawn: { x: 0, y: 0, z: 7.4 },
    spawnYaw: 0,
    description:
      'Storm-swept steel deck above the clouds. Rotating radar array, industrial turbines, flashing beacons, and Prefect Delacroix awaiting your verdict.',
  },
  boulevard: {
    id: 'boulevard',
    name: 'Boulevard Saint-Méridien',
    subtitle: 'Commercial Promenade & Skywalk Arcade',
    timeStamp: '02:11 CET',
    surface: 'wet',
    districtTag: 'SECTOR 01 · WEST',
    bounds: { minX: -12.6, maxX: 12.6, minZ: -25.8, maxZ: 25.8 },
    spawn: { x: 0, y: 0, z: -22.2 },
    spawnYaw: Math.PI,
    description:
      'A grand rain-lashed commercial boulevard framed by Haussmann-brutalist arcades, luminous monochrome displays, tram tracks, skybridges, and the shuttered entrance to Le Méridien Libre.',
  },
  seine_quai: {
    id: 'seine_quai',
    name: 'Pont de l’Éclipse',
    subtitle: 'Seine Embankment & River Crossing',
    timeStamp: '02:23 CET',
    surface: 'wet',
    districtTag: 'SEINE CORRIDOR',
    bounds: { minX: -13.8, maxX: 13.8, minZ: -21.8, maxZ: 21.8 },
    spawn: { x: 0, y: 0, z: -18.2 },
    spawnYaw: Math.PI,
    description:
      'Monumental steel-truss bridge arching over the dark rain-rippled Seine. River barges drift beneath floodlit stone piers connecting the boulevard to Préfecture Centrale and Ivry Sector 02.',
  },
  industrial_yard: {
    id: 'industrial_yard',
    name: 'Ivry Sector 02',
    subtitle: 'Abandoned Coolant Yards & Rail Spur',
    timeStamp: '02:38 CET',
    surface: 'concrete',
    districtTag: 'SECTOR 02 · IVRY',
    bounds: { minX: -13.2, maxX: 13.2, minZ: -18.2, maxZ: 18.2 },
    spawn: { x: 0, y: 0, z: -14.8 },
    spawnYaw: Math.PI,
    optional: true,
    description:
      'Flooded brutalist utility yard ringed by steaming parabolic cooling stacks, rusted freight rails, cryo-conduit pipes, and a locked service gate tying back into Ligne 14.',
  },
  press_loft: {
    id: 'press_loft',
    name: 'Le Méridien Libre',
    subtitle: 'Shuttered Newsroom · 2051 Archive Loft',
    timeStamp: '02:29 CET',
    surface: 'wood',
    districtTag: 'SECTOR 01 · PRESS',
    bounds: { minX: -6.2, maxX: 6.2, minZ: -5.0, maxZ: 5.0 },
    spawn: { x: 0, y: 0, z: 3.8 },
    spawnYaw: 0,
    optional: true,
    description:
      'Darkened editorial loft sealed after journalist Lucile Renaud vanished in 2051. Abandoned layout desks, press boards, and her locked drafts linking Cohort Fourteen to the Senate.',
  },
};

export const GROUND_BOXES: Record<LocationId, GroundBox[]> = {
  plaza: [
    { minX: -15.5, maxX: -6.8, minZ: -20, maxZ: 20, y: 0.16 },
    { minX: 6.8, maxX: 15.5, minZ: -20, maxZ: 20, y: 0.16 },
  ],
  residential: [],
  safehouse: [],
  transit: [
    { minX: -10, maxX: 10, minZ: 0.2, maxZ: 8.2, y: 0.25 },
  ],
  drain_office: [],
  corporate: [],
  government: [
    { minX: -3.8, maxX: 3.8, minZ: -8.8, maxZ: -4.2, y: 0.24 },
  ],
  archive_vault: [],
  rooftop: [
    { minX: -4.6, maxX: 4.6, minZ: -4.6, maxZ: 4.6, y: 0.08 },
  ],
  boulevard: [
    { minX: -13.5, maxX: -6.6, minZ: -26.5, maxZ: 26.5, y: 0.16 },
    { minX: 6.6, maxX: 13.5, minZ: -26.5, maxZ: 26.5, y: 0.16 },
  ],
  seine_quai: [],
  industrial_yard: [],
  press_loft: [],
};

export const DOORS: DoorDef[] = [
  // PLAZA -> 5 interconnected districts
  {
    id: 'plaza_to_residential',
    label: 'Tower 18 · Sorel Apartment',
    signTitle: 'TOWER 18',
    signSub: 'RESIDENTIAL',
    location: 'plaza',
    position: { x: -9.85, y: 0.16, z: -2.0 },
    rotationY: Math.PI / 2,
    targetLocation: 'residential',
    targetSpawn: { x: 0, y: 0, z: 4.8 },
    targetYaw: 0,
  },
  {
    id: 'plaza_to_transit',
    label: 'Metro Station Ligne 14',
    signTitle: 'METRO 14',
    signSub: 'UNDERGROUND',
    location: 'plaza',
    position: { x: -9.85, y: 0.16, z: 8.4 },
    rotationY: Math.PI / 2,
    targetLocation: 'transit',
    targetSpawn: { x: -6.4, y: 0.25, z: 4.6 },
    targetYaw: -Math.PI / 2,
  },
  {
    id: 'plaza_to_corporate',
    label: 'Meridian Halden Lab Hatch',
    signTitle: 'HALDEN 03',
    signSub: 'KEYPAD LOCK',
    location: 'plaza',
    position: { x: 9.85, y: 0.16, z: -5.2 },
    rotationY: -Math.PI / 2,
    targetLocation: 'corporate',
    targetSpawn: { x: 0, y: 0, z: 5.5 },
    targetYaw: 0,
    lockedBy: 'archive_code',
    lockHint: 'Find the 4-digit Facility 03 code in Tower 18 or bypass via the Underground Tunnel.',
  },
  {
    id: 'plaza_to_government',
    label: 'Préfecture Centrale Hall',
    signTitle: 'PRÉFECTURE',
    signSub: 'EXECUTIVE',
    location: 'plaza',
    position: { x: 9.85, y: 0.16, z: 6.4 },
    rotationY: -Math.PI / 2,
    targetLocation: 'government',
    targetSpawn: { x: 0, y: 0, z: 6.8 },
    targetYaw: 0,
  },
  {
    id: 'plaza_to_rooftop',
    label: 'Zenith Spire Express Lift',
    signTitle: 'ZENITH LIFT',
    signSub: 'ROOFTOP 340M',
    location: 'plaza',
    position: { x: 0, y: 0, z: -17.6 },
    rotationY: 0,
    targetLocation: 'rooftop',
    targetSpawn: { x: 0, y: 0, z: 7.4 },
    targetYaw: 0,
    isElevator: true,
  },

  // RESIDENTIAL -> PLAZA & SAFEHOUSE (optional hidden annex)
  {
    id: 'residential_to_plaza',
    label: 'Return to Tour Méridien Plaza',
    signTitle: 'PLAZA EXIT',
    location: 'residential',
    position: { x: 0, y: 0, z: 6.65 },
    rotationY: Math.PI,
    targetLocation: 'plaza',
    targetSpawn: { x: -7.5, y: 0.16, z: -2.0 },
    targetYaw: -Math.PI / 2,
  },
  {
    id: 'residential_to_safehouse',
    label: 'Concealed Cellar Hatch',
    signTitle: 'CELLAR ANNEX',
    signSub: 'HIDDEN ACCESS',
    location: 'residential',
    position: { x: 7.65, y: 0, z: -0.6 },
    rotationY: -Math.PI / 2,
    targetLocation: 'safehouse',
    targetSpawn: { x: 0, y: 0, z: 3.1 },
    targetYaw: 0,
    lockedBy: 'safehouse_clue',
    lockHint: 'Find Sorel’s keycard stub, Claire’s clue, or the cellar tag in Ligne 14’s office.',
  },
  {
    id: 'safehouse_to_residential',
    label: 'Ascend to Tower 18 Suite',
    signTitle: 'SUITE 4B',
    location: 'safehouse',
    position: { x: 0, y: 0, z: 4.55 },
    rotationY: Math.PI,
    targetLocation: 'residential',
    targetSpawn: { x: 6.1, y: 0, z: -0.6 },
    targetYaw: Math.PI / 2,
  },

  // TRANSIT -> PLAZA, CORPORATE, & MAINTENANCE OFFICE (optional)
  {
    id: 'transit_to_plaza',
    label: 'Climb to Tour Méridien Plaza',
    signTitle: 'STREET EXIT',
    location: 'transit',
    position: { x: -9.45, y: 0.25, z: 4.6 },
    rotationY: Math.PI / 2,
    targetLocation: 'plaza',
    targetSpawn: { x: -7.5, y: 0.16, z: 8.4 },
    targetYaw: -Math.PI / 2,
  },
  {
    id: 'transit_to_corporate',
    label: 'Sub-Seine Service Bulkhead',
    signTitle: 'LAB BULKHEAD',
    signSub: 'RELAY LOCKED',
    location: 'transit',
    position: { x: 9.45, y: 0.25, z: 4.6 },
    rotationY: -Math.PI / 2,
    targetLocation: 'corporate',
    targetSpawn: { x: 0, y: 0, z: 5.5 },
    targetYaw: 0,
    lockedBy: 'transit_relay',
    lockHint: 'Restore the abandoned tunnel power relay junction panel.',
  },
  {
    id: 'transit_to_drain_office',
    label: 'Abandoned Maintenance Office',
    signTitle: 'OPS OFFICE',
    signSub: 'SECTOR 06',
    location: 'transit',
    position: { x: -6.2, y: 0.25, z: 7.45 },
    rotationY: Math.PI,
    targetLocation: 'drain_office',
    targetSpawn: { x: 0, y: 0, z: 3.1 },
    targetYaw: 0,
    lockedBy: 'drain_hatch',
    lockHint: 'Question Tomasz or Nadia, or recover Hélène’s dictaphone on the platform.',
  },
  {
    id: 'drain_office_to_transit',
    label: 'Return to Ligne 14 Platform',
    signTitle: 'PLATFORM 2',
    location: 'drain_office',
    position: { x: 0, y: 0, z: 4.55 },
    rotationY: Math.PI,
    targetLocation: 'transit',
    targetSpawn: { x: -6.2, y: 0.25, z: 6.1 },
    targetYaw: 0,
  },

  // CORPORATE -> PLAZA & ROOFTOP
  {
    id: 'corporate_to_plaza',
    label: 'Exit to Tour Méridien Plaza',
    signTitle: 'PLAZA EXIT',
    location: 'corporate',
    position: { x: 0, y: 0, z: 7.45 },
    rotationY: Math.PI,
    targetLocation: 'plaza',
    targetSpawn: { x: 7.5, y: 0.16, z: -5.2 },
    targetYaw: Math.PI / 2,
  },
  {
    id: 'corporate_to_rooftop',
    label: 'Security Lift to Zenith Spire',
    signTitle: 'SPIRE LIFT',
    signSub: 'ROOFTOP',
    location: 'corporate',
    position: { x: 8.75, y: 0, z: -4.2 },
    rotationY: -Math.PI / 2,
    targetLocation: 'rooftop',
    targetSpawn: { x: 0, y: 0, z: 7.4 },
    targetYaw: 0,
    isElevator: true,
  },

  // GOVERNMENT -> PLAZA, ROOFTOP & SEALED VAULT 09 (optional)
  {
    id: 'government_to_plaza',
    label: 'Return to Tour Méridien Plaza',
    signTitle: 'PLAZA EXIT',
    location: 'government',
    position: { x: 0, y: 0, z: 8.75 },
    rotationY: Math.PI,
    targetLocation: 'plaza',
    targetSpawn: { x: 7.5, y: 0.16, z: 6.4 },
    targetYaw: Math.PI / 2,
  },
  {
    id: 'government_to_rooftop',
    label: 'Executive Lift to Rooftop',
    signTitle: 'HELIPAD LIFT',
    location: 'government',
    position: { x: -8.75, y: 0, z: -5.0 },
    rotationY: Math.PI / 2,
    targetLocation: 'rooftop',
    targetSpawn: { x: 0, y: 0, z: 7.4 },
    targetYaw: 0,
    isElevator: true,
  },
  {
    id: 'government_to_archive_vault',
    label: 'Sealed Vault 09 · Basement Door',
    signTitle: 'VAULT 09',
    signSub: 'SEALED ARCHIVE',
    location: 'government',
    position: { x: 8.85, y: 0, z: -3.6 },
    rotationY: -Math.PI / 2,
    targetLocation: 'archive_vault',
    targetSpawn: { x: 0, y: 0, z: 3.9 },
    targetYaw: 0,
    lockedBy: 'archive_access',
    lockHint: 'Secure a Prefecture pass, the closure order, or Vidal’s confession to unseal.',
  },
  {
    id: 'archive_vault_to_government',
    label: 'Return to Préfecture Hall',
    signTitle: 'MAIN HALL',
    location: 'archive_vault',
    position: { x: 0, y: 0, z: 5.55 },
    rotationY: Math.PI,
    targetLocation: 'government',
    targetSpawn: { x: 7.3, y: 0, z: -3.6 },
    targetYaw: Math.PI / 2,
  },

  // ROOFTOP -> PLAZA
  {
    id: 'rooftop_to_plaza',
    label: 'Descend to Tour Méridien Plaza',
    signTitle: 'LIFT DOWN',
    location: 'rooftop',
    position: { x: 0, y: 0, z: 9.8 },
    rotationY: Math.PI,
    targetLocation: 'plaza',
    targetSpawn: { x: 0, y: 0, z: -14.2 },
    targetYaw: Math.PI,
    isElevator: true,
  },

  // PLAZA <-> BOULEVARD SAINT-MÉRIDIEN
  {
    id: 'plaza_to_boulevard',
    label: 'Boulevard Saint-Méridien',
    signTitle: 'BOULEVARD',
    signSub: 'COMMERCIAL WEST',
    location: 'plaza',
    position: { x: 0, y: 0, z: 17.8 },
    rotationY: Math.PI,
    targetLocation: 'boulevard',
    targetSpawn: { x: 0, y: 0, z: -22.2 },
    targetYaw: Math.PI,
  },
  {
    id: 'boulevard_to_plaza',
    label: 'Return to Tour Méridien Plaza',
    signTitle: 'PLAZA NORD',
    signSub: 'SECTOR 01',
    location: 'boulevard',
    position: { x: 0, y: 0, z: -25.1 },
    rotationY: 0,
    targetLocation: 'plaza',
    targetSpawn: { x: 0, y: 0, z: 15.0 },
    targetYaw: 0,
  },

  // BOULEVARD <-> SEINE QUAI (Pont de l'Éclipse)
  {
    id: 'boulevard_to_seine_quai',
    label: 'Pont de l’Éclipse & Seine Quai',
    signTitle: 'SEINE QUAI',
    signSub: 'PONT ÉCLIPSE',
    location: 'boulevard',
    position: { x: 0, y: 0, z: 25.1 },
    rotationY: Math.PI,
    targetLocation: 'seine_quai',
    targetSpawn: { x: 0, y: 0, z: -18.2 },
    targetYaw: Math.PI,
  },
  {
    id: 'seine_quai_to_boulevard',
    label: 'Boulevard Saint-Méridien',
    signTitle: 'BOULEVARD',
    signSub: 'RIGHT BANK',
    location: 'seine_quai',
    position: { x: 0, y: 0, z: -21.2 },
    rotationY: 0,
    targetLocation: 'boulevard',
    targetSpawn: { x: 0, y: 0, z: 22.0 },
    targetYaw: 0,
  },

  // BOULEVARD <-> PRESS LOFT (optional secret interior)
  {
    id: 'boulevard_to_press_loft',
    label: 'Le Méridien Libre · Newsroom',
    signTitle: 'PRESSE LIBRE',
    signSub: '2051 LOFT',
    location: 'boulevard',
    position: { x: -11.4, y: 0.16, z: -6.0 },
    rotationY: Math.PI / 2,
    targetLocation: 'press_loft',
    targetSpawn: { x: 0, y: 0, z: 3.8 },
    targetYaw: 0,
    lockedBy: 'newsroom_access',
    lockHint: 'Speak with Solène Varenne, find the press wire, or recover Lucile’s Vault 09 file.',
  },
  {
    id: 'press_loft_to_boulevard',
    label: 'Exit to Boulevard Saint-Méridien',
    signTitle: 'BOULEVARD',
    location: 'press_loft',
    position: { x: 0, y: 0, z: 5.15 },
    rotationY: Math.PI,
    targetLocation: 'boulevard',
    targetSpawn: { x: -8.6, y: 0.16, z: -6.0 },
    targetYaw: -Math.PI / 2,
  },

  // SEINE QUAI <-> INDUSTRIAL YARD (Ivry Sector 02)
  {
    id: 'seine_quai_to_industrial_yard',
    label: 'Ivry Sector 02 · Coolant Yards',
    signTitle: 'IVRY 02',
    signSub: 'COOLANT YARD',
    location: 'seine_quai',
    position: { x: 0, y: 0, z: 21.2 },
    rotationY: Math.PI,
    targetLocation: 'industrial_yard',
    targetSpawn: { x: 0, y: 0, z: -14.8 },
    targetYaw: Math.PI,
  },
  {
    id: 'industrial_yard_to_seine_quai',
    label: 'Return to Pont de l’Éclipse',
    signTitle: 'SEINE BRIDGE',
    signSub: 'NORTH BANK',
    location: 'industrial_yard',
    position: { x: 0, y: 0, z: -17.6 },
    rotationY: 0,
    targetLocation: 'seine_quai',
    targetSpawn: { x: 0, y: 0, z: 18.0 },
    targetYaw: 0,
  },

  // SEINE QUAI <-> GOVERNMENT (alternate waterfront entrance)
  {
    id: 'seine_quai_to_government',
    label: 'Préfecture River Arcade',
    signTitle: 'PRÉFECTURE',
    signSub: 'QUAI ENTRY',
    location: 'seine_quai',
    position: { x: 13.4, y: 0, z: -14.2 },
    rotationY: -Math.PI / 2,
    targetLocation: 'government',
    targetSpawn: { x: -6.8, y: 0, z: 3.4 },
    targetYaw: -Math.PI / 2,
  },
  {
    id: 'government_to_seine_quai',
    label: 'Seine Embankment Arcade',
    signTitle: 'SEINE QUAI',
    signSub: 'WEST EXIT',
    location: 'government',
    position: { x: -8.75, y: 0, z: 3.4 },
    rotationY: Math.PI / 2,
    targetLocation: 'seine_quai',
    targetSpawn: { x: 10.6, y: 0, z: -14.2 },
    targetYaw: Math.PI / 2,
  },

  // INDUSTRIAL YARD <-> TRANSIT (alternate underground freight route)
  {
    id: 'industrial_yard_to_transit',
    label: 'Sub-Seine Freight Hatch → Ligne 14',
    signTitle: 'LIGNE 14',
    signSub: 'FREIGHT HATCH',
    location: 'industrial_yard',
    position: { x: 12.6, y: 0, z: 2.0 },
    rotationY: -Math.PI / 2,
    targetLocation: 'transit',
    targetSpawn: { x: -1.8, y: 0.25, z: 5.8 },
    targetYaw: 0,
    lockedBy: 'industrial_gate',
    lockHint: 'Find the Ivry coolant invoice, convoy plate, or solve the Ligne 14 relay panel.',
  },
  {
    id: 'transit_to_industrial_yard',
    label: 'Flooded Freight Stair → Ivry 02',
    signTitle: 'IVRY 02',
    signSub: 'COOLANT YARD',
    location: 'transit',
    position: { x: -1.8, y: 0.25, z: 7.45 },
    rotationY: Math.PI,
    targetLocation: 'industrial_yard',
    targetSpawn: { x: 9.8, y: 0, z: 2.0 },
    targetYaw: Math.PI / 2,
    lockedBy: 'industrial_gate',
    lockHint: 'Find the Ivry coolant invoice, convoy plate, or solve the Ligne 14 relay panel.',
  },
];

export const TERMINALS: TerminalDef[] = [
  {
    id: 'term_sector_index',
    title: 'PARIS 2054 · SECTOR INDEX',
    subtitle: 'Municipal public terminal — Node #13-08',
    location: 'plaza',
    position: { x: 5.1, y: 0, z: 7.4 },
    rotationY: -1.12,
    mode: 'districts',
  },
  {
    id: 'term_transit_relay',
    title: 'LIGNE 14 · TELEMETRY DECK',
    subtitle: 'Underground transit substation — Relay diagnostic',
    location: 'transit',
    position: { x: 2.2, y: 0.25, z: 6.3 },
    rotationY: Math.PI,
    mode: 'transit_logs',
  },
  {
    id: 'term_drain_office',
    title: 'SECTOR 06 · DISPATCH LOG',
    subtitle: 'Abandoned foreman terminal — Offline cache',
    location: 'drain_office',
    position: { x: 3.6, y: 0, z: 1.6 },
    rotationY: -Math.PI / 2,
    mode: 'office_logs',
  },
  {
    id: 'term_halden_archive',
    title: 'MERIDIAN HALDEN · CORE LOG',
    subtitle: 'Restricted clinical node — Clearance III',
    location: 'corporate',
    position: { x: 5.4, y: 0, z: 2.2 },
    rotationY: -Math.PI / 2,
    mode: 'halden_logs',
  },
  {
    id: 'term_prefect_records',
    title: 'VAULT 09 · MICROFILM INDEX',
    subtitle: 'Prefecture executive archive — Cohort 14',
    location: 'archive_vault',
    position: { x: 2.2, y: 0, z: -4.2 },
    rotationY: 0,
    mode: 'archive_logs',
  },
  {
    id: 'term_press_kiosk',
    title: 'LE MÉRIDIEN LIBRE · WIRE',
    subtitle: 'Boulevard Saint-Méridien — Cached night dispatches',
    location: 'boulevard',
    position: { x: 7.8, y: 0.16, z: -4.5 },
    rotationY: -Math.PI / 2,
    mode: 'press_logs',
  },
  {
    id: 'term_newsroom',
    title: 'NEWSROOM · 2051 DRAFT CACHE',
    subtitle: 'Lucile Renaud — Offline editorial terminal',
    location: 'press_loft',
    position: { x: 0.6, y: 0, z: -3.9 },
    rotationY: 0,
    mode: 'newsroom_logs',
  },
];

export const PUZZLE_OBJECTS: PuzzleObjectDef[] = [
  {
    id: 'transit_relay_panel',
    label: 'Tunnel Relay Breaker Panel',
    sublabel: 'Route emergency power to unseal Lab Bulkhead',
    location: 'transit',
    position: { x: 6.8, y: 0.25, z: 6.4 },
  },
];

export const EVIDENCE_LIST: EvidenceDef[] = [
  // PLAZA (3 core + 1 optional)
  {
    id: 'broken_watch',
    title: 'Broken Wristwatch',
    location: 'plaza',
    category: 'physical',
    spotLabel: 'Gutter beside Prefecture sedan',
    position: { x: 1.5, y: 0.02, z: -2.4 },
    summary: 'Stopped sharply at 23:42.',
    detail:
      'Brushed steel women’s dress watch engraved “H.S. — 2049”. Cracked sapphire crystal over the eleven marker, consistent with a struggle beside the sedan door.',
    propType: 'watch',
    relations: [
      { targetId: 'metro_stub', kind: 'contradicts', note: '23:42 struggle refutes the 23:14 southbound departure stub.' },
      { targetId: 'bloodied_gauze', kind: 'supports', note: 'Confirms physical resistance during the transfer.' },
    ],
  },
  {
    id: 'metro_stub',
    title: 'Torn Metro Stub',
    location: 'plaza',
    category: 'document',
    spotLabel: 'Rain-soaked plaza bench',
    position: { x: -4.8, y: 0.525, z: 3.4 },
    summary: 'Stamped Gare d’Austerlitz, 23:14, 11 November.',
    detail:
      'A southbound ticket stub tucked under the iron bench slats. Never validated at any exit gate — planted to stage a voluntary departure.',
    propType: 'paper',
    relations: [
      { targetId: 'broken_watch', kind: 'contradicts', note: 'Ticket timing cannot be reconciled with the shattered watch.' },
      { targetId: 'closure_dossier', kind: 'supports', note: 'Matches the premature narrative prepared before midnight.' },
    ],
  },
  {
    id: 'cigarette_case',
    title: 'Wet Cigarette Case',
    location: 'plaza',
    category: 'physical',
    spotLabel: 'Service drain near Café',
    position: { x: 5.6, y: 0.03, z: 2.8 },
    summary: 'Brushed silver, monogrammed “M.V.”',
    detail:
      'Dropped beside the east drainage grate. Still dry inside — tossed minutes before your shift began. Holds unfiltered Caporal stubs.',
    dustable: true,
    printNote: 'Partial thumbprint matches Inspector Marcel Vidal’s Prefecture file.',
    propType: 'case',
    relations: [
      { targetId: 'coat_button', kind: 'supports', note: 'Places Prefecture staff beside Halden escorts.' },
      { targetId: 'transfer_order', kind: 'reveals', note: 'Explains why Vidal panicked and cleared the scene early.' },
    ],
  },
  {
    id: 'cafe_receipt',
    title: 'Night Café Receipt',
    location: 'plaza',
    category: 'document',
    spotLabel: 'Phone kiosk steel shelf',
    position: { x: -6.05, y: 1.02, z: -8.95 },
    summary: 'Two black coffees paid cash · 23:31.',
    detail:
      'Damp thermal slip crumpled behind the coin slot. Penciled on the back: “Wait until streetlamp 13-44 reboots. No names on the wire.”',
    propType: 'paper',
    optional: true,
    hint: 'Check inside the glass phone kiosk near the north-west corner of the plaza.',
    relations: [
      { targetId: 'cigarette_case', kind: 'supports', note: 'Places a second conspirator near the plaza before 23:40.' },
      { targetId: 'broken_watch', kind: 'supports', note: 'Sets the surveillance blackout nine minutes before the struggle.' },
    ],
  },

  // RESIDENTIAL (3 core)
  {
    id: 'coffee_mug',
    title: 'Overturned Coffee Mug',
    location: 'residential',
    category: 'physical',
    spotLabel: 'Kitchen counter',
    position: { x: -4.3, y: 0.92, z: -2.0 },
    summary: 'Dark espresso cooling beside the sink.',
    detail:
      'Rim still faintly warm at 02:19. Faint lipstick crescent on the far edge — Hélène was interrupted mid-sip, not packing a suitcase.',
    propType: 'mug',
    relations: [
      { targetId: 'shredded_rx', kind: 'supports', note: 'Sudden interruption fits forced sedation.' },
    ],
  },
  {
    id: 'shredded_rx',
    title: 'Shredded Prescription',
    location: 'residential',
    category: 'document',
    spotLabel: 'Beside drafting desk wastebin',
    position: { x: 3.0, y: 0.025, z: -2.5 },
    summary: 'Mnemo-Suppressant Class IV, signed Dr. A. Mercier.',
    detail:
      'Taped strips reveal an unauthorized high-dose sedative prescribed to “Patient 14 / H.S.” — designed to trigger 48-hour selective amnesia.',
    propType: 'paper',
    relations: [
      { targetId: 'coffee_mug', kind: 'supports', note: 'Explains how Hélène was incapacitated inside her studio.' },
      { targetId: 'consent_ledger', kind: 'supports', note: 'Links Mercier’s prescription directly to Black Veil intake #14.' },
    ],
  },
  {
    id: 'keycard_stub',
    title: 'Facility Keycard Stub',
    location: 'residential',
    category: 'document',
    spotLabel: 'Bookshelf reading ledge',
    position: { x: -5.45, y: 1.05, z: 1.8 },
    summary: 'Stamped HALDEN 03 · 0411.',
    detail:
      'Snapped security card wedged between neurology monographs. Confirms the four-digit sub-level vault code: 0411 — and scratches on the back note a concealed cellar hatch off the east wall.',
    propType: 'card',
    relations: [
      { targetId: 'nocturne_drive', kind: 'unlocks', note: 'Provides the keypad code for Lab 03 and its cryo-vault.' },
      { targetId: 'sorel_cassette', kind: 'unlocks', note: 'Points toward Hélène’s hidden cellar annex behind Tower 18.' },
    ],
  },

  // SAFEHOUSE (3 optional)
  {
    id: 'sorel_cassette',
    title: 'Hélène’s Cellar Cassette',
    location: 'safehouse',
    category: 'audio',
    spotLabel: 'Emergency radio workbench',
    position: { x: -1.75, y: 0.86, z: -2.8 },
    summary: '“I stayed in Paris to finish what Lucile started.”',
    detail:
      'A personal microcassette recorded at 21:05: “If I disappear, do not believe the ticket stub. Delacroix believes order means forgetting. I built Nocturne so the Senate cannot look away.”',
    propType: 'tape',
    optional: true,
    relations: [
      { targetId: 'beacon_key', kind: 'supports', note: 'Confirms Hélène prepared an internal Paris beacon rather than fleeing.' },
      { targetId: 'subject09_file', kind: 'reveals', note: 'Names Lucile — the missing witness erased as Subject 09.' },
    ],
  },
  {
    id: 'radio_log',
    title: 'Shortwave Beacon Transceiver',
    location: 'safehouse',
    category: 'audio',
    spotLabel: 'Workbench left tray',
    position: { x: -3.35, y: 0.86, z: -2.8 },
    summary: 'Burst encrypted ping · 01:12 CET.',
    detail:
      'A matte-steel transceiver tuned to an old maritime band. Its paper log lists a single automated handshake received from Zenith Spire’s radar mast.',
    propType: 'radio',
    optional: true,
    relations: [
      { targetId: 'beacon_key', kind: 'supports', note: 'Pairs directly with the cipher key clipped to the rooftop mast.' },
    ],
  },
  {
    id: 'unsent_letter',
    title: 'Unsent Letter to Claire',
    location: 'safehouse',
    category: 'document',
    spotLabel: 'Canvas storage trunk',
    position: { x: -3.9, y: 0.56, z: 0.9 },
    summary: '“Lock the stairwell before midnight, Claire.”',
    detail:
      'Handwritten in fountain ink on torn stationary. Hélène begs the concierge to keep her studio sealed if Dr. Mercier returns alone.',
    propType: 'letter',
    optional: true,
    relations: [
      { targetId: 'shredded_rx', kind: 'supports', note: 'Confirms Hélène expected Mercier to force compliance.' },
    ],
  },

  // TRANSIT (3 core)
  {
    id: 'coat_button',
    title: 'Meridian Coat Button',
    location: 'transit',
    category: 'physical',
    spotLabel: 'Platform drainage lip',
    position: { x: -2.8, y: 0.27, z: 1.4 },
    summary: 'Black horn stamped “MH-03”.',
    detail:
      'Sheared cleanly off a tailored security overcoat beside the northbound turnstile. Ivory thread still knotted through the eyelet.',
    propType: 'button',
    relations: [
      { targetId: 'cigarette_case', kind: 'supports', note: 'Links Halden muscle directly to Vidal’s street cordon.' },
      { targetId: 'maintenance_badge', kind: 'supports', note: 'Identifies the escort team’s division.' },
    ],
  },
  {
    id: 'maintenance_badge',
    title: 'Dropped Security Badge',
    location: 'transit',
    category: 'biometric',
    spotLabel: 'Abandoned tunnel pillar',
    position: { x: 4.5, y: 0.27, z: 2.0 },
    summary: 'Temp clearance: Sub-Seine Escort.',
    detail:
      'Issued at 23:30 tonight for an unmarked freight transfer through Platform 2. Expired automatically when the relay breaker tripped.',
    dustable: true,
    printNote: 'Clean ridge match to Meridian Halden contractor unit 07.',
    propType: 'badge',
    relations: [
      { targetId: 'coat_button', kind: 'supports', note: 'Confirms contractor escorts moved through Platform 2.' },
      { targetId: 'duty_roster', kind: 'supports', note: 'Matches the unscheduled shift cut signed before midnight.' },
    ],
  },
  {
    id: 'dictaphone',
    title: 'Voicemail Dictaphone',
    location: 'transit',
    category: 'audio',
    spotLabel: 'Station payphone booth',
    position: { x: -0.4, y: 0.28, z: 5.5 },
    summary: '“Relay pattern is ON · OFF · ON · ON.”',
    detail:
      'Hélène’s frantic final memo recorded above a passing express: “If the hatch code fails, kill AUX on the tunnel breaker — BUS-A, COIL, and SEAL stay live.”',
    propType: 'dictaphone',
    relations: [
      { targetId: 'nocturne_drive', kind: 'unlocks', note: 'Creates an alternate path straight into Meridian Halden Lab 03.' },
    ],
  },

  // DRAIN OFFICE (3 optional)
  {
    id: 'transfer_order',
    title: 'Vidal’s Sealed Transfer Order',
    location: 'drain_office',
    category: 'document',
    spotLabel: 'Foreman’s steel desk',
    position: { x: -2.6, y: 0.84, z: -2.5 },
    summary: 'Demotion order signed “H.D.” — effective 12 Nov.',
    detail:
      'A duplicate courier copy slipped inside a transit pouch. Threatens Insp. Marcel Vidal with immediate internal suspension unless Case 54-1109 closes cleanly before dawn.',
    propType: 'dossier',
    optional: true,
    relations: [
      { targetId: 'cigarette_case', kind: 'reveals', note: 'Proves Vidal acted under coercion, not malice.' },
      { targetId: 'closure_dossier', kind: 'supports', note: 'Shows Delacroix leveraged internal officers to force quick ink.' },
    ],
  },
  {
    id: 'cellar_tag',
    title: 'Brass Cellar Key Tag',
    location: 'drain_office',
    category: 'physical',
    spotLabel: 'Top of filing cabinet',
    position: { x: 3.7, y: 1.16, z: -3.2 },
    summary: 'Stamped “GAUDRIOT 18 · SUB-EAST”.',
    detail:
      'Old utility tag left behind by the maintenance crew after Hélène secretly re-keyed the east stairwell annex beneath Tower 18.',
    propType: 'key',
    optional: true,
    relations: [
      { targetId: 'sorel_cassette', kind: 'unlocks', note: 'Provides direct access to Hélène’s hidden cellar annex.' },
    ],
  },
  {
    id: 'duty_roster',
    title: 'Altered Night Duty Roster',
    location: 'drain_office',
    category: 'document',
    spotLabel: 'Concrete supply crate',
    position: { x: -4.1, y: 0.64, z: 1.1 },
    summary: 'Tomasz Kowal’s pension flagged for review.',
    detail:
      'Red pencil notes strike out midnight track maintenance and add a quiet warning: “Engineer K. silent or reassigned out of Paris.”',
    propType: 'paper',
    optional: true,
    relations: [
      { targetId: 'maintenance_badge', kind: 'supports', note: 'Explains why the platform emptied right before the convoy arrived.' },
    ],
  },

  // CORPORATE (3 core)
  {
    id: 'consent_ledger',
    title: 'Signed Consent Ledger',
    location: 'corporate',
    category: 'document',
    spotLabel: 'Specimen cabinet top',
    position: { x: 5.0, y: 1.12, z: -2.6 },
    summary: 'Fourteen redacted citizens.',
    detail:
      'Clinical logbook listing fourteen nocturnal intakes marked “BLACK VEIL”. Hélène slashed REFUSED across the final authorization margin.',
    propType: 'ledger',
    relations: [
      { targetId: 'nocturne_drive', kind: 'supports', note: 'Hard-copy proof matching the encrypted vault archive.' },
      { targetId: 'subject09_file', kind: 'reveals', note: 'Entry #09 cross-references the sealed Prefecture dossier.' },
    ],
  },
  {
    id: 'reel_tape',
    title: 'Reel-to-Reel Tape',
    location: 'corporate',
    category: 'audio',
    spotLabel: 'Analog recorder deck',
    position: { x: -4.8, y: 0.96, z: -2.8 },
    summary: 'Mercier briefing the Prefecture.',
    detail:
      'Recorded 09 November. Mercier whispers: “Sorel wants to publish the cohort list. Delacroix approved quiet extraction before the Senate hearing.”',
    dustable: true,
    printNote: 'Right-hand latent prints confirm Dr. Arnaud Mercier handled the reel tonight.',
    propType: 'tape',
    relations: [
      { targetId: 'consent_ledger', kind: 'supports', note: 'Voices the conspiracy behind the fourteen signatures.' },
      { targetId: 'transit_pass', kind: 'supports', note: 'Directly ties the Prefecture to Lab 03.' },
    ],
  },
  {
    id: 'nocturne_drive',
    title: 'Encrypted Drive “NOCTURNE”',
    location: 'corporate',
    category: 'audio',
    spotLabel: 'Locked Cryo-Vault',
    position: { x: 0.0, y: 1.05, z: -4.8 },
    summary: 'Complete Black Veil logs & safe-house key.',
    detail:
      'Cold-storage optical cartridge hidden inside the Halden vault. Contains raw memory-wipe schematics, executive transfer keys, and Sorel’s live beacon.',
    requiresCode: ARCHIVE_KEYCODE,
    propType: 'drive',
    relations: [
      { targetId: 'consent_ledger', kind: 'supports', note: 'Full digital mirror of the fourteen-subject ledger.' },
      { targetId: 'charter_draft', kind: 'supports', note: 'Connects Nocturne straight back to the 2049 charter rewrite.' },
    ],
  },

  // GOVERNMENT (3 core)
  {
    id: 'transit_pass',
    title: 'Executive Transit Pass',
    location: 'government',
    category: 'document',
    spotLabel: 'Prefect’s lectern corner',
    position: { x: 1.9, y: 0.27, z: -5.2 },
    summary: 'Signed diplomatic cordon bypass · H. Delacroix.',
    detail:
      'Authorizes one unmarked black sedan to cross the 13th arrondissement cordon at 23:45 without camera archiving.',
    propType: 'pass',
    relations: [
      { targetId: 'shattered_frame', kind: 'supports', note: 'Places Delacroix’s signature behind the operational cover-up.' },
      { targetId: 'subject09_file', kind: 'unlocks', note: 'Grants entry into Sealed Vault 09 behind the east colonnade.' },
    ],
  },
  {
    id: 'shattered_frame',
    title: 'Shattered Symposium Photo',
    location: 'government',
    category: 'biometric',
    spotLabel: 'Archive table below dais',
    position: { x: -4.5, y: 0.025, z: -1.6 },
    summary: 'Hélène Sorel & Prefect Delacroix, 2049.',
    detail:
      'Glass smashed inward to blot out the Prefect’s hand signing the original Neuro-Ethics charter alongside Dr. Sorel.',
    dustable: true,
    printNote: 'Clean index print matches Prefect Henri Delacroix.',
    propType: 'frame',
    relations: [
      { targetId: 'transit_pass', kind: 'supports', note: 'Confirms Delacroix knew Sorel personally long before tonight.' },
      { targetId: 'charter_draft', kind: 'reveals', note: 'The smashed photo hides the very draft stored inside Vault 09.' },
    ],
  },
  {
    id: 'closure_dossier',
    title: 'Pre-Signed Closure Order',
    location: 'government',
    category: 'document',
    spotLabel: 'Sealed filing plinth',
    position: { x: 4.8, y: 0.98, z: 1.2 },
    summary: 'Timestamped 23:12 — thirty minutes early.',
    detail:
      'Case 54-1109 was stamped “Voluntary Departure” thirty minutes before Hélène’s watch shattered on the plaza cobblestones.',
    propType: 'dossier',
    relations: [
      { targetId: 'heli_manifest', kind: 'supports', note: 'Both documents pre-arranged Sorel’s disappearance ahead of time.' },
      { targetId: 'metro_stub', kind: 'contradicts', note: 'Order signed before the fake metro ticket was even punched.' },
    ],
  },

  // ARCHIVE VAULT (2 optional)
  {
    id: 'subject09_file',
    title: 'Cohort File · Subject 09',
    location: 'archive_vault',
    category: 'biometric',
    spotLabel: 'Microfilm steel pedestal',
    position: { x: -0.68, y: 0.96, z: -2.8 },
    summary: 'Lucile Renaud — investigative journalist, 2051.',
    detail:
      'Marked “RELOCATED ABROAD” in public registries. Internally stamped BLACK VEIL · COMPLETE. Marginalia in Sorel’s handwriting reads: “She was my sister’s friend. Never again.”',
    dustable: true,
    printNote: 'Fresh thumbprint matches Deputy Clerk Étienne Moreau — pulled from cold storage minutes ago.',
    propType: 'dossier',
    optional: true,
    relations: [
      { targetId: 'sorel_cassette', kind: 'supports', note: 'Explains the personal vow Hélène voiced in the cellar tape.' },
      { targetId: 'consent_ledger', kind: 'supports', note: 'Proves the ledger spans years, not a single incident.' },
    ],
  },
  {
    id: 'charter_draft',
    title: '2049 Charter Microfilm',
    location: 'archive_vault',
    category: 'document',
    spotLabel: 'Microfilm viewer tray',
    position: { x: 0.68, y: 0.96, z: -2.8 },
    summary: 'Delacroix hand-edited Clause VII.',
    detail:
      'Silver-halide slide preserving the red-ink edit removing informed consent whenever “state equilibrium” is invoked. Signed H. Delacroix, 14 March 2049.',
    propType: 'film',
    optional: true,
    relations: [
      { targetId: 'shattered_frame', kind: 'supports', note: 'Matches the exact charter displayed in the shattered photo.' },
      { targetId: 'nocturne_drive', kind: 'supports', note: 'Establishes executive legal intent behind Protocol Nocturne.' },
    ],
  },

  // ROOFTOP (3 core)
  {
    id: 'heli_manifest',
    title: 'Extraction Flight Manifest',
    location: 'rooftop',
    category: 'document',
    spotLabel: 'Helipad edge case',
    position: { x: 3.6, y: 0.1, z: 1.8 },
    summary: 'Unmarked rotor departure · 04:00 CET.',
    detail:
      'Lists one sedated “diplomatic courier” bound for an off-shore clinic wing north of Cherbourg. Zero customs filing.',
    propType: 'paper',
    relations: [
      { targetId: 'closure_dossier', kind: 'supports', note: 'Closes the premeditated timeline from desk to helipad.' },
    ],
  },
  {
    id: 'bloodied_gauze',
    title: 'Bloodied Surgical Gauze',
    location: 'rooftop',
    category: 'biometric',
    spotLabel: 'Behind turbine housing',
    position: { x: -4.2, y: 0.105, z: -3.4 },
    summary: 'Fresh stain, AB-negative.',
    detail:
      'Snagged on the rooftop vent grille during transfer. Matches Dr. Sorel’s clinic file and indicates she fought off sedation.',
    propType: 'gauze',
    relations: [
      { targetId: 'broken_watch', kind: 'supports', note: 'Traces Hélène’s struggle from the sedan all the way to 340m.' },
    ],
  },
  {
    id: 'beacon_key',
    title: 'Safe-House Cipher Key',
    location: 'rooftop',
    category: 'physical',
    spotLabel: 'Radar mast junction',
    position: { x: 0.0, y: 0.96, z: -6.4 },
    summary: 'Decrypts Hélène’s live Paris transmitter.',
    detail:
      'A matte-black hardware key clipped to the rooftop mast relay — proof Hélène anticipated the extraction and stayed inside the city grid.',
    propType: 'key',
    relations: [
      { targetId: 'radio_log', kind: 'supports', note: 'Unlocks the shortwave handshake recorded under Rue Gaudriot.' },
    ],
  },

  // BOULEVARD SAINT-MÉRIDIEN (2 optional)
  {
    id: 'press_wire',
    title: 'Redacted Press Wire',
    location: 'boulevard',
    category: 'document',
    spotLabel: 'West arcade newsstand counter',
    position: { x: -7.4, y: 0.985, z: -14.2 },
    summary: 'Killed copy · Le Méridien Libre, 2051.',
    detail:
      'A thermal galley proof flagged “PULLED BY PREFECTURE” hours before Lucile Renaud missed her deadline. Notes in the margin reference an unlocked loft above the west arcade.',
    propType: 'paper',
    optional: true,
    hint: 'Inspect the shuttered steel newsstand beneath the north-west arcade.',
    relations: [
      { targetId: 'subject09_file', kind: 'supports', note: 'Confirms Lucile was silenced before finishing her municipal memory exposé.' },
      { targetId: 'lucile_notebook', kind: 'unlocks', note: 'Points straight into the shuttered newsroom upstairs.' },
    ],
  },
  {
    id: 'tram_receipt',
    title: 'Encrypted Tram Receipt',
    location: 'boulevard',
    category: 'document',
    spotLabel: 'East boulevard bench',
    position: { x: 7.4, y: 0.55, z: 8.6 },
    summary: 'River crossing pass · 23:21 CET.',
    detail:
      'Single-use courier fare paid by a Halden logistics token heading south across Pont de l’Éclipse toward Ivry Sector 02.',
    propType: 'paper',
    optional: true,
    relations: [
      { targetId: 'cryo_invoice', kind: 'supports', note: 'Traces the unmarked transfer south across the Seine.' },
    ],
  },

  // PONT DE L'ÉCLIPSE & SEINE QUAI (2 optional)
  {
    id: 'drowned_tag',
    title: 'Drowned Transponder Tag',
    location: 'seine_quai',
    category: 'biometric',
    spotLabel: 'South embankment parapet',
    position: { x: -7.6, y: 0.94, z: 13.5 },
    summary: 'Medical anklet · Cohort 14-07.',
    detail:
      'Corroded titanium anklet wedged between the wet granite balustrade stones. Its waterproof serial matches an erased cohort intake from the Halden ledger.',
    dustable: true,
    printNote: 'Micro-scratches match the restraint clamps logged inside Lab 03.',
    propType: 'badge',
    optional: true,
    relations: [
      { targetId: 'consent_ledger', kind: 'supports', note: 'Physical proof that Cohort Fourteen subjects passed over the Seine.' },
      { targetId: 'convoy_plate', kind: 'supports', note: 'Pairs with the abandoned plate on the Ivry rail spur.' },
    ],
  },
  {
    id: 'barge_manifest',
    title: 'Sub-Seine Barge Manifest',
    location: 'seine_quai',
    category: 'document',
    spotLabel: 'North quai mooring crate',
    position: { x: 7.4, y: 0.62, z: -13.8 },
    summary: 'Midnight cargo · “Industrial Coolant”.',
    detail:
      'Carbon-copy river manifest stamped for pier #02 at Ivry Sector 02 — signed at 23:05 by an offshore subsidiary of Meridian Halden.',
    propType: 'ledger',
    optional: true,
    relations: [
      { targetId: 'cryo_invoice', kind: 'supports', note: 'Shows how heavy hardware crossed the river off police radar.' },
    ],
  },

  // IVRY SECTOR 02 COOLANT YARDS (2 optional)
  {
    id: 'cryo_invoice',
    title: 'Diverted Cryo-Coolant Invoice',
    location: 'industrial_yard',
    category: 'document',
    spotLabel: 'Steel conduit supply crate',
    position: { x: -6.6, y: 0.86, z: -5.2 },
    summary: 'Liquid nitrogen rerouted to Sector 05.',
    detail:
      'Forged maintenance requisition funneling forty percent of Ivry Sector 02’s cooling capacity directly beneath Tour Méridien Plaza into Lab 03’s cryo-vault.',
    propType: 'dossier',
    optional: true,
    relations: [
      { targetId: 'nocturne_drive', kind: 'supports', note: 'Explains how Halden powered its secret subterranean vault.' },
      { targetId: 'barge_manifest', kind: 'supports', note: 'Confirms midnight shipments crossed beneath Pont de l’Éclipse.' },
    ],
  },
  {
    id: 'convoy_plate',
    title: 'Abandoned Convoy Plate',
    location: 'industrial_yard',
    category: 'physical',
    spotLabel: 'Rusted rail spur buffer',
    position: { x: 6.8, y: 0.42, z: -8.6 },
    summary: 'Diplomatically shielded · PR-54-09.',
    detail:
      'Bent matte-black license plate pried off an escort van and dumped beside the flooded rail spur. Stamped with a Prefecture diplomatic override.',
    dustable: true,
    printNote: 'Clear glove ridge impression matches Halden contractor unit 07.',
    propType: 'case',
    optional: true,
    relations: [
      { targetId: 'transit_pass', kind: 'supports', note: 'Links the Prefecture diplomatic pass straight to the Ivry dump site.' },
      { targetId: 'maintenance_badge', kind: 'supports', note: 'Same escort unit spotted on Ligne 14 Platform 2.' },
    ],
  },

  // LE MÉRIDIEN LIBRE NEWSROOM (2 optional)
  {
    id: 'lucile_notebook',
    title: 'Lucile’s Press Notebook',
    location: 'press_loft',
    category: 'document',
    spotLabel: 'Corner editorial desk',
    position: { x: -3.2, y: 0.86, z: -2.2 },
    summary: '“Ask Hélène about the 2049 edit.”',
    detail:
      'Clothbound reporter’s notebook hidden under old galley proofs. Pages chronicle three vanished witnesses, a municipal cooling siphon at Ivry, and her sister’s friendship with Dr. Sorel.',
    propType: 'ledger',
    optional: true,
    relations: [
      { targetId: 'sorel_cassette', kind: 'supports', note: 'Completes the personal bond behind Hélène’s vow on the cellar tape.' },
      { targetId: 'subject09_file', kind: 'supports', note: 'Corroborates Lucile’s final week before disappearing.' },
    ],
  },
  {
    id: 'senate_draft',
    title: 'Redacted Senate Draft',
    location: 'press_loft',
    category: 'document',
    spotLabel: 'Shuttered layout printer',
    position: { x: 3.4, y: 0.9, z: -1.8 },
    summary: 'Prepared for front-page print · 2051.',
    detail:
      'Four-column layout still loaded on the backup press drum, naming Meridian Halden and the Prefecture’s off-ledger cognitive fund. Only the Prefect’s faxed injunction stopped the run.',
    propType: 'paper',
    optional: true,
    relations: [
      { targetId: 'charter_draft', kind: 'supports', note: 'Connects the killed 2051 article directly to Clause VII.' },
    ],
  },
];

export const DEDUCTIONS: DeductionDef[] = [
  {
    id: 'ded_staged_exit',
    pair: ['metro_stub', 'broken_watch'],
    title: 'Staged Departure',
    insight:
      'The metro stub was stamped at 23:14, yet Hélène’s watch shattered beside the sedan at 23:42. She never boarded the southbound train.',
    hint: 'Compare the two items recovered on Tour Méridien Plaza that contradict each other in time.',
  },
  {
    id: 'ded_vidal_coverup',
    pair: ['cigarette_case', 'coat_button'],
    title: 'Inside Complicity',
    insight:
      'Vidal’s monogrammed case lay above ground while a Meridian Halden button rolled straight onto the metro platform. Both agencies cleared the corridor together.',
    hint: 'Pair a personal item dropped near the plaza drain with something torn off an escort underground.',
  },
  {
    id: 'ded_mercier_drugged',
    pair: ['coffee_mug', 'shredded_rx'],
    title: 'Chemical Extraction',
    insight:
      'Hélène left her coffee half-warm while Dr. Mercier’s Class IV suppressant sat beside her desk. She was sedated before being carried out.',
    hint: 'Link the evidence of an interrupted evening in Tower 18 with what was thrown beside her desk.',
  },
  {
    id: 'ded_prefect_tie',
    pair: ['shattered_frame', 'transit_pass'],
    title: 'Executive Corridor',
    insight:
      'Delacroix’s fingerprints coat the broken symposium photo — and his transit pass cleared the unmarked sedan straight through the cordon.',
    hint: 'Connect the Prefect’s personal past in Préfecture Hall with his signature on tonight’s bypass.',
  },
  {
    id: 'ded_timeline_fraud',
    pair: ['closure_dossier', 'heli_manifest'],
    title: 'Premeditated Silence',
    insight:
      'The closure order was stamped thirty minutes before the struggle, while a 04:00 extraction rotor waited on Zenith Spire.',
    hint: 'Pair the pre-signed official report with the unmarked departure scheduled at 04:00.',
  },
  {
    id: 'ded_black_veil',
    pair: ['consent_ledger', 'nocturne_drive'],
    title: 'Protocol Black Veil',
    insight:
      'Fourteen redacted intakes and the Nocturne cartridge prove Meridian Halden isn’t treating memory loss — it’s manufacturing silence for the state.',
    hint: 'Combine Lab 03’s paper ledger with the encrypted optical drive locked inside the cryo-vault.',
  },
  // 3 Optional Deeper Deductions
  {
    id: 'ded_vidal_coerced',
    pair: ['cigarette_case', 'transfer_order'],
    title: 'The Reluctant Partner',
    insight:
      'Vidal’s cigarette case wasn’t proof he ran the abduction — the sealed transfer order proves Delacroix threatened his badge unless he stamped the plaza quiet.',
    optional: true,
    hint: 'Check the abandoned maintenance office off Ligne 14 and pair what concerns Vidal with his plaza drop.',
  },
  {
    id: 'ded_lucile_vow',
    pair: ['sorel_cassette', 'subject09_file'],
    title: 'Why She Stayed',
    insight:
      'Hélène built Nocturne because Lucile Renaud — Subject 09 — was erased two years earlier. She hid a cellar room beneath Rue Gaudriot instead of running.',
    optional: true,
    hint: 'Connect Hélène’s personal recording beneath Tower 18 with the missing Cohort Fourteen file in Vault 09.',
  },
  {
    id: 'ded_original_sin',
    pair: ['shattered_frame', 'charter_draft'],
    title: 'The 2049 Amendment',
    insight:
      'Delacroix didn’t merely look away from Protocol Black Veil — he personally wrote the clause removing consent from the 2049 Neuro-Ethics Charter.',
    optional: true,
    hint: 'Match the broken symposium photo against the microfilm slide sealed inside Vault 09.',
  },
  // 2 New World Expansion Optional Deductions
  {
    id: 'ded_cooling_trail',
    pair: ['barge_manifest', 'cryo_invoice'],
    title: 'The Sub-Seine Conduit',
    insight:
      'Halden disguised its nocturnal convoy as municipal coolant barges crossing Pont de l’Éclipse — siphoning power straight from Ivry Sector 02 into Lab 03.',
    optional: true,
    hint: 'Pair the midnight river shipping manifest from Seine Quai with the diverted utility invoice in Ivry Sector 02.',
  },
  {
    id: 'ded_last_draft',
    pair: ['lucile_notebook', 'senate_draft'],
    title: 'The Killed Front Page',
    insight:
      'Lucile Renaud was hours from exposing Protocol Black Veil in 2051 before a faxed injunction shut down Le Méridien Libre and erased her into Cohort Fourteen.',
    optional: true,
    hint: 'Combine the two artifacts preserved inside Le Méridien Libre’s shuttered newsroom loft.',
  },
];

export const SIDE_LEADS: SideLeadDef[] = [
  {
    id: 'lead_vidal',
    title: 'The Reluctant Partner',
    subtitle: 'Optional Lead · Insp. Marcel Vidal',
    locationHint: 'drain_office',
    description: 'Uncover why Vidal pushed so hard to close Case 54-1109 before sunrise — and confront him with the truth.',
    hint: 'Unseal the abandoned maintenance office off Ligne 14 Platform 2.',
    requiredEvidence: ['transfer_order'],
    requiredAnyFlags: ['vidal_motive_known', 'vidal_confessed'],
    completionNote: 'You uncovered the coercion order holding Vidal hostage inside Homicide.',
  },
  {
    id: 'lead_safehouse',
    title: 'Beneath Rue Gaudriot',
    subtitle: 'Optional Lead · Hélène’s Contingency',
    locationHint: 'safehouse',
    description: 'Find Dr. Sorel’s hidden cellar room behind Tower 18 and learn why she stayed inside the city.',
    hint: 'Look for the concealed hatch along the east wall of Tower 18 Apt. 4B.',
    requiredEvidence: ['sorel_cassette', 'radio_log'],
    completionNote: 'You traced Hélène’s secret transmitter and understood her refusal to flee Paris.',
  },
  {
    id: 'lead_cohort14',
    title: 'Cohort Fourteen',
    subtitle: 'Optional Lead · Sealed Vault 09',
    locationHint: 'archive_vault',
    description: 'Breach Sealed Vault 09 off Préfecture Centrale to uncover Subject 09 and the 2049 charter edit.',
    hint: 'Secure a Prefecture pass, closure order, or Vidal’s confession to unlock Vault 09’s east door.',
    requiredEvidence: ['subject09_file', 'charter_draft'],
    completionNote: 'You exposed the forgotten journalist behind Hélène’s crusade and Delacroix’s 2049 signature.',
  },
  {
    id: 'lead_press',
    title: 'The Forgotten Desk',
    subtitle: 'Optional Lead · Le Méridien Libre',
    locationHint: 'boulevard',
    description: 'Find Lucile Renaud’s shuttered newsroom off Boulevard Saint-Méridien and recover the story the Prefecture killed in 2051.',
    hint: 'Speak with Night Editor Solène Varenne along Boulevard Saint-Méridien.',
    requiredEvidence: ['lucile_notebook', 'senate_draft'],
    completionNote: 'You reclaimed the front-page investigation Lucile Renaud started before disappearing into Cohort Fourteen.',
  },
];

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'vidal',
    name: 'Insp. Marcel Vidal',
    role: 'Homicide · Prefecture Partner',
    location: 'plaza',
    position: { x: 2.8, y: 0, z: 6.4 },
    rotationY: -0.6,
    voicePitch: 132,
    hasHat: true,
    coatStyle: 'trench',
    heightScale: 1.02,
    patrol: [
      { x: 2.8, y: 0, z: 6.4 },
      { x: 2.6, y: 0, z: 1.4 },
      { x: 0.4, y: 0, z: 1.8 },
    ],
    patrolSpeed: 0.9,
    startNode: 'intro',
    defaultPresentLine: '“Interesting scrap, Vasseur. Doesn’t change the signature at the top of the folder.”',
    presentReactions: {
      cigarette_case: {
        speaker: 'Insp. Marcel Vidal',
        role: 'Homicide · Prefecture Partner',
        text: '“Lower your voice. I was ordered to confirm she left quietly. I didn’t know there’d be blood or a watch in the gutter. Check Tower 18 before Delacroix reaches the rooftop — and if you need into Vault 09, use my duty badge code on the east door.”',
        unlocksFlag: 'vidal_confessed',
        contradictionId: 'contra_vidal_case',
        trustDelta: { vidal: -1 },
      },
      broken_watch: {
        speaker: 'Insp. Marcel Vidal',
        role: 'Homicide · Prefecture Partner',
        text: '“That’s hers. Engraved 2049. People don’t smash sapphire glass beside a Prefecture sedan on their way to a train.”',
        unlocksFlag: 'vidal_shaken',
        contradictionId: 'contra_vidal_watch',
        trustDelta: { vidal: 1 },
      },
      transfer_order: {
        speaker: 'Insp. Marcel Vidal',
        role: 'Homicide · Prefecture Partner',
        text: '“...You went down into Sector 06. Twenty-two years on this force, Julien. Delacroix put that order on my desk at 23:00. If I keep my mouth shut, my pension survives. If you bury him with real proof, I’ll testify before dawn.”',
        unlocksFlag: 'vidal_motive_known',
        contradictionId: 'contra_vidal_order',
        trustDelta: { vidal: 2 },
      },
    },
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Insp. Marcel Vidal',
        role: 'Homicide · Prefecture Partner',
        text: '“You’re late, Vasseur. Prefecture closed Sorel’s file before midnight — voluntary departure, southbound metro. Sign off and we get out of this storm.”',
        choices: [
          { label: 'Why close a missing-person file before dawn?', next: 'why_close' },
          { label: 'Who signed the closure stamp?', next: 'who_signed' },
          {
            label: 'Your case was beside the drain — you were here early.',
            next: 'press_case',
            requiresEvidence: 'cigarette_case',
            hideIfFlag: 'vidal_confessed',
            setsFlag: 'vidal_confessed',
            contradictionId: 'contra_vidal_case',
            trustDelta: { vidal: -1 },
            tag: 'contradict',
          },
          {
            label: 'I found the transfer order. You don’t have to cover for him.',
            next: 'offer_truce',
            requiresEvidence: 'transfer_order',
            hideIfFlag: 'vidal_motive_known',
            setsFlag: 'vidal_motive_known',
            trustDelta: { vidal: 2 },
            tag: 'trust',
          },
          {
            label: 'We’re past keeping secrets. Will you back me at dawn?',
            next: 'allied_note',
            requiresFlag: 'vidal_motive_known',
            tag: 'followup',
          },
          { label: 'I’m sweeping the plaza myself.', next: 'bye' },
        ],
      },
      why_close: {
        id: 'why_close',
        speaker: 'Insp. Marcel Vidal',
        role: 'Homicide · Prefecture Partner',
        text: '“She audited Meridian Halden’s restricted annex. When sensitive scientists vanish, the city prefers dry ink to loud questions.”',
        choices: [
          { label: 'Who gave the order?', next: 'who_signed' },
          { label: 'Stay clear of the sedan.', next: 'bye' },
        ],
      },
      who_signed: {
        id: 'who_signed',
        speaker: 'Insp. Marcel Vidal',
        role: 'Homicide · Prefecture Partner',
        text: '“Prefect Delacroix. He’s waiting on Zenith Spire until the 04:00 rotor arrives. Don’t climb that lift empty-handed.”',
        endsDialogue: true,
        setsFlag: 'knows_delacroix',
      },
      press_case: {
        id: 'press_case',
        speaker: 'Insp. Marcel Vidal',
        role: 'Homicide · Prefecture Partner',
        text: '“Keep it down, damn you. I was told to sweep the plaza and sign off. I didn’t know they’d touch her watch. Take what you need — the east vault at Préfecture opens on my badge flag now.”',
        endsDialogue: true,
        setsFlag: 'knows_vault_key',
      },
      offer_truce: {
        id: 'offer_truce',
        speaker: 'Insp. Marcel Vidal',
        role: 'Homicide · Prefecture Partner',
        text: '“You always read the fine print, Julien. Delacroix held my suspension paper over my head since 23:00. Bring me Nocturne or the charter draft and I’ll walk into the magistrate’s office right behind you.”',
        endsDialogue: true,
        setsFlag: 'vidal_confessed',
      },
      allied_note: {
        id: 'allied_note',
        speaker: 'Insp. Marcel Vidal',
        role: 'Homicide · Prefecture Partner',
        text: '“My coat stays dry until you say the word. Don’t forget the cellar beneath Rue Gaudriot if you haven’t checked Claire’s east stairwell.”',
        endsDialogue: true,
      },
      bye: {
        id: 'bye',
        speaker: 'Insp. Marcel Vidal',
        role: 'Homicide · Prefecture Partner',
        text: '“Check her flat in Tower 18, the metro stairs behind it, and the Prefecture Hall across the avenue.”',
        endsDialogue: true,
      },
    },
  },
  {
    id: 'nadia',
    name: 'Nadia Okafor',
    role: 'Night Florist · Plaza Arcade',
    location: 'plaza',
    position: { x: -5.4, y: 0, z: 1.6 },
    rotationY: 1.25,
    voicePitch: 245,
    coatStyle: 'cardigan',
    heightScale: 0.94,
    startNode: 'intro',
    defaultPresentLine: '“I only saw what passed under the streetlamp, Inspector.”',
    presentReactions: {
      coat_button: {
        speaker: 'Nadia Okafor',
        role: 'Night Florist · Plaza Arcade',
        text: '“Yes — dark wool coats with brass-rimmed buttons like that! Two men carried a limp woman straight past the metro grate toward Halden’s hatch.”',
        unlocksFlag: 'nadia_witnessed',
        trustDelta: { nadia: 1 },
      },
      cafe_receipt: {
        speaker: 'Nadia Okafor',
        role: 'Night Florist · Plaza Arcade',
        text: '“Oh — I remember the man who dropped that in the phone box. Pale coat, smelled like tobacco. He stood watching streetlamp 13-44 flicker out before nodding to the sedan.”',
        unlocksFlag: 'nadia_saw_blackout',
        trustDelta: { nadia: 1 },
      },
    },
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Nadia Okafor',
        role: 'Night Florist · Plaza Arcade',
        text: '“A black sedan idled under the arcade at 23:40 with its headlights killed. No plates catching the rain.”',
        choices: [
          { label: 'Which way did they take Dr. Sorel?', next: 'direction' },
          {
            label: 'Did anyone wait at the phone kiosk before 23:40?',
            next: 'kiosk_tip',
            requiresEvidence: 'cafe_receipt',
            trustDelta: { nadia: 1 },
            tag: 'evidence',
          },
          { label: 'Thank you, Nadia. Stay inside.', next: 'bye', trustDelta: { nadia: 1 } },
        ],
      },
      direction: {
        id: 'direction',
        speaker: 'Nadia Okafor',
        role: 'Night Florist · Plaza Arcade',
        text: '“Straight down the stairs into Ligne 14. One of them dropped a keycard before kicking the grate shut. Tomasz leaves the old ops office unbolted if you mention the storm tunnel.”',
        endsDialogue: true,
        setsFlag: 'knows_tunnel_route',
      },
      kiosk_tip: {
        id: 'kiosk_tip',
        speaker: 'Nadia Okafor',
        role: 'Night Florist · Plaza Arcade',
        text: '“Two men bought black coffee at 23:31 — one wore a Prefecture cuff, the other carried a white clinic folio. That streetlamp didn’t fail by accident.”',
        endsDialogue: true,
        setsFlag: 'nadia_saw_blackout',
      },
      bye: {
        id: 'bye',
        speaker: 'Nadia Okafor',
        role: 'Night Florist · Plaza Arcade',
        text: '“Watch the drone lights above the plaza, Inspector.”',
        endsDialogue: true,
      },
    },
  },
  {
    id: 'claire',
    name: 'Claire Beaumont',
    role: 'Concierge · Tower 18',
    location: 'residential',
    position: { x: 4.1, y: 0, z: 2.2 },
    rotationY: -1.9,
    voicePitch: 268,
    coatStyle: 'cardigan',
    heightScale: 0.92,
    startNode: 'intro',
    defaultPresentLine: '“I only opened the studio because of your warrant, monsieur.”',
    presentReactions: {
      shredded_rx: {
        speaker: 'Claire Beaumont',
        role: 'Concierge · Tower 18',
        text: '“Dr. Mercier visited before midnight with a white envelope. Hélène threw him out and tore something straight beside her drafting desk.”',
        unlocksFlag: 'claire_saw_mercier',
        contradictionId: 'contra_mercier_visit',
        trustDelta: { claire: 1 },
      },
      keycard_stub: {
        speaker: 'Claire Beaumont',
        role: 'Concierge · Tower 18',
        text: '“0411 — the fourth of November. That unlocks Halden’s hatch and vault. And… there’s a narrow service hatch behind the east wall. Hélène used it on nights she didn’t trust the lift.”',
        unlocksFlag: 'claire_confirmed_code',
        trustDelta: { claire: 1 },
      },
      unsent_letter: {
        speaker: 'Claire Beaumont',
        role: 'Concierge · Tower 18',
        text: '“She wrote this for me? …Lord. I kept the stairwell chained until your knock. Promise me the men who took her won’t walk away untouched.”',
        unlocksFlag: 'claire_trusted',
        trustDelta: { claire: 2 },
      },
    },
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Claire Beaumont',
        role: 'Concierge · Tower 18',
        text: '“Her lights were still burning at eleven-thirty. I heard glass strike the floor and a calm, practiced voice telling her she only needed to forget one ledger.”',
        choices: [
          { label: 'Did she leave any code or notes behind?', next: 'clue' },
          {
            label: 'She left a private letter warning you — I’ll protect the stairwell.',
            next: 'letter_ack',
            requiresEvidence: 'unsent_letter',
            hideIfFlag: 'claire_trusted',
            setsFlag: 'claire_trusted',
            trustDelta: { claire: 2 },
            tag: 'trust',
          },
          {
            label: 'What is behind the east wall hatch?',
            next: 'cellar_hint',
            requiresFlag: 'claire_confirmed_code',
            tag: 'followup',
          },
          { label: 'Let me examine the room.', next: 'bye' },
        ],
      },
      clue: {
        id: 'clue',
        speaker: 'Claire Beaumont',
        role: 'Concierge · Tower 18',
        text: '“She kept an old security stub on the bookshelf ledge by the left wall, and her coffee never even cooled.”',
        endsDialogue: true,
      },
      letter_ack: {
        id: 'letter_ack',
        speaker: 'Claire Beaumont',
        role: 'Concierge · Tower 18',
        text: '“Thank you, Inspector. I’ll keep reporters off the landing until you file your report. Don’t let them tell Paris she chose to vanish.”',
        endsDialogue: true,
      },
      cellar_hint: {
        id: 'cellar_hint',
        speaker: 'Claire Beaumont',
        role: 'Concierge · Tower 18',
        text: '“An old coal cellar she wired with a shortwave radio. Try the latch now that you have her stub.”',
        endsDialogue: true,
        setsFlag: 'found_safehouse_lead',
      },
      bye: {
        id: 'bye',
        speaker: 'Claire Beaumont',
        role: 'Concierge · Tower 18',
        text: '“Close the door softly when you descend to the plaza.”',
        endsDialogue: true,
      },
    },
  },
  {
    id: 'tomas',
    name: 'Tomasz Kowal',
    role: 'Night Track Engineer · Ligne 14',
    location: 'transit',
    position: { x: -1.6, y: 0.25, z: 3.4 },
    rotationY: -0.4,
    voicePitch: 148,
    coatStyle: 'uniform',
    heightScale: 0.98,
    patrol: [
      { x: -1.6, y: 0.25, z: 3.4 },
      { x: 3.4, y: 0.25, z: 3.4 },
    ],
    patrolSpeed: 0.85,
    startNode: 'intro',
    defaultPresentLine: '“I just grease relays and dodge trains, Inspector.”',
    presentReactions: {
      dictaphone: {
        speaker: 'Tomasz Kowal',
        role: 'Night Track Engineer · Ligne 14',
        text: '“That’s her voice! Yeah — kill the AUX breaker, leave BUS-A, COIL, and SEAL live on the east panel. The bulkhead to Meridian Halden pops right open.”',
        unlocksFlag: 'tomas_helped',
        trustDelta: { tomas: 1 },
      },
      duty_roster: {
        speaker: 'Tomasz Kowal',
        role: 'Night Track Engineer · Ligne 14',
        text: '“Keep your voice down… Thirty years under this river and they threaten my pension over one freight convoy. Go ahead and take the substation log when you break this open — I’ll back your testimony.”',
        unlocksFlag: 'tomas_backed',
        trustDelta: { tomas: 2 },
      },
    },
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Tomasz Kowal',
        role: 'Night Track Engineer · Ligne 14',
        text: '“Midnight maintenance was cancelled without a memo. Two men in tailored coats marched straight down the east tunnel and tripped the relay box.”',
        choices: [
          { label: 'How do I unseal the Halden bulkhead?', next: 'relay' },
          { label: 'Did you see Dr. Sorel?', next: 'sorel' },
          {
            label: 'They threatened your pension in the ops office, didn’t they?',
            next: 'pension_ack',
            requiresEvidence: 'duty_roster',
            hideIfFlag: 'tomas_backed',
            setsFlag: 'tomas_backed',
            trustDelta: { tomas: 2 },
            tag: 'trust',
          },
          { label: 'I’ll inspect the panel.', next: 'bye' },
        ],
      },
      relay: {
        id: 'relay',
        speaker: 'Tomasz Kowal',
        role: 'Night Track Engineer · Ligne 14',
        text: '“East wall panel. Check the telemetry screen next to it or keep AUX OFF while BUS-A, COIL, and SEAL are ON. Power floods straight to the magnetic seal. Oh — the old ops office door behind the bench is unlatched now.”',
        endsDialogue: true,
        setsFlag: 'knows_relay_hint',
      },
      sorel: {
        id: 'sorel',
        speaker: 'Tomasz Kowal',
        role: 'Night Track Engineer · Ligne 14',
        text: '“Dropped her little black dictaphone right beside the payphone before they dragged her through the bulkhead.”',
        endsDialogue: true,
      },
      pension_ack: {
        id: 'pension_ack',
        speaker: 'Tomasz Kowal',
        role: 'Night Track Engineer · Ligne 14',
        text: '“Didn’t want my family losing our flat in Ivry. If you nail the Prefect, print the unedited relay timestamps — I’ll sign the witness sheet myself.”',
        endsDialogue: true,
      },
      bye: {
        id: 'bye',
        speaker: 'Tomasz Kowal',
        role: 'Night Track Engineer · Ligne 14',
        text: '“Mind the track edge when the express rolls through.”',
        endsDialogue: true,
      },
    },
  },
  {
    id: 'mercier',
    name: 'Dr. Arnaud Mercier',
    role: 'Chief Archivist · Meridian Halden',
    location: 'corporate',
    position: { x: -3.2, y: 0, z: -0.9 },
    rotationY: 0.95,
    voicePitch: 158,
    coatStyle: 'lab',
    heightScale: 0.99,
    startNode: 'intro',
    defaultPresentLine: '“Speculation is not clinical proof, Inspector.”',
    presentReactions: {
      consent_ledger: {
        speaker: 'Dr. Arnaud Mercier',
        role: 'Chief Archivist · Meridian Halden',
        text: '“Quiet! Those fourteen names were designated for memory recalibration under executive contract. Delacroix promised Hélène would comply after forty-eight hours.”',
        unlocksFlag: 'mercier_broke',
        contradictionId: 'contra_mercier_ledger',
        trustDelta: { mercier: -1 },
      },
      reel_tape: {
        speaker: 'Dr. Arnaud Mercier',
        role: 'Chief Archivist · Meridian Halden',
        text: '“You dusted the reel… Then take Nocturne from the vault with 0411 and end this. I never signed off on a rooftop extraction.”',
        unlocksFlag: 'mercier_confessed',
        contradictionId: 'contra_mercier_reel',
        trustDelta: { mercier: 1 },
      },
      shredded_rx: {
        speaker: 'Dr. Arnaud Mercier',
        role: 'Chief Archivist · Meridian Halden',
        text: '“Class IV amnesia is temporary — forty-eight hours! I went to her flat to protect her from Delacroix’s extraction team. She refused to listen!”',
        unlocksFlag: 'claire_saw_mercier',
        contradictionId: 'contra_mercier_rx',
        trustDelta: { mercier: -1 },
      },
    },
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Dr. Arnaud Mercier',
        role: 'Chief Archivist · Meridian Halden',
        text: '“Persistent, Inspector. Regardless, this annex operates under Prefecture license. Dr. Sorel requested extended leave.”',
        choices: [
          { label: 'What is Protocol Black Veil?', next: 'veil' },
          { label: 'Where is the vault drive?', next: 'vault' },
          {
            label: 'You said voluntary leave — Claire heard you at her flat with a sedative.',
            next: 'confront_rx',
            requiresEvidence: 'shredded_rx',
            hideIfFlag: 'mercier_broke',
            setsFlag: 'mercier_broke',
            contradictionId: 'contra_mercier_rx',
            trustDelta: { mercier: -1 },
            tag: 'contradict',
          },
          {
            label: 'The 2049 charter makes you an accomplice, not a scientist.',
            next: 'confront_charter',
            requiresEvidence: 'charter_draft',
            trustDelta: { mercier: -1 },
            tag: 'evidence',
          },
          { label: 'I’ll inspect the lab myself.', next: 'bye' },
        ],
      },
      veil: {
        id: 'veil',
        speaker: 'Dr. Arnaud Mercier',
        role: 'Chief Archivist · Meridian Halden',
        text: '“Selective archival hygiene for high-risk witnesses. Ask Prefect Delacroix on Zenith Spire if you want philosophy.”',
        endsDialogue: true,
      },
      vault: {
        id: 'vault',
        speaker: 'Dr. Arnaud Mercier',
        role: 'Chief Archivist · Meridian Halden',
        text: '“Locked steel at the north pedestal. Four digits — the day our first ledger disappeared.”',
        endsDialogue: true,
      },
      confront_rx: {
        id: 'confront_rx',
        speaker: 'Dr. Arnaud Mercier',
        role: 'Chief Archivist · Meridian Halden',
        text: '“Fine! I offered her a gentle erasure instead of an offshore clinic cell. If you think me the villain, look inside the Prefecture’s own Vault 09.”',
        endsDialogue: true,
      },
      confront_charter: {
        id: 'confront_charter',
        speaker: 'Dr. Arnaud Mercier',
        role: 'Chief Archivist · Meridian Halden',
        text: '“Delacroix wrote Clause VII long before I signed a Halden contract. Indict me alone if you want a tidy headline — he’ll build Facility Four before the ink dries.”',
        endsDialogue: true,
      },
      bye: {
        id: 'bye',
        speaker: 'Dr. Arnaud Mercier',
        role: 'Chief Archivist · Meridian Halden',
        text: '“Touch nothing without gloves.”',
        endsDialogue: true,
      },
    },
  },
  {
    id: 'moreau',
    name: 'Étienne Moreau',
    role: 'Deputy Records Clerk · Vault 09',
    location: 'archive_vault',
    position: { x: -2.2, y: 0, z: -2.0 },
    rotationY: 0.75,
    voicePitch: 138,
    coatStyle: 'suit',
    heightScale: 0.96,
    startNode: 'intro',
    defaultPresentLine: '“I only catalog ink after the Prefect finishes deciding what existed.”',
    presentReactions: {
      subject09_file: {
        speaker: 'Étienne Moreau',
        role: 'Deputy Records Clerk · Vault 09',
        text: '“...I pulled that folder twenty minutes ago to burn it — and couldn’t bring myself to strike the match. Lucile Renaud sat across from my desk in 2051. If you take Nocturne to the magistrate, include her name.”',
        unlocksFlag: 'moreau_confessed',
        contradictionId: 'contra_moreau_prints',
        trustDelta: { moreau: 2 },
      },
      sorel_cassette: {
        speaker: 'Étienne Moreau',
        role: 'Deputy Records Clerk · Vault 09',
        text: '“Dr. Sorel’s voice… She used to check out the 2049 microfilm every Tuesday. She never forgave herself for signing beside Delacroix at the symposium.”',
        unlocksFlag: 'moreau_helped',
        trustDelta: { moreau: 1 },
      },
    },
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Étienne Moreau',
        role: 'Deputy Records Clerk · Vault 09',
        text: '“No one comes down past the colonnade after midnight unless they carry a sealed warrant… or they already know about Cohort Fourteen.”',
        choices: [
          { label: 'Who was Subject 09?', next: 'subject09' },
          { label: 'What is on the 2049 charter microfilm?', next: 'charter_info' },
          {
            label: 'Your thumbprint is fresh on Subject 09’s dossier. Were you ordered to destroy it?',
            next: 'confess',
            requiresEvidence: 'subject09_file',
            hideIfFlag: 'moreau_confessed',
            setsFlag: 'moreau_confessed',
            contradictionId: 'contra_moreau_prints',
            trustDelta: { moreau: 2 },
            tag: 'contradict',
          },
          { label: 'Leave the vault door unlocked behind you.', next: 'bye' },
        ],
      },
      subject09: {
        id: 'subject09',
        speaker: 'Étienne Moreau',
        role: 'Deputy Records Clerk · Vault 09',
        text: '“Lucile Renaud — a quiet reporter who tried to audit the Prefecture’s municipal memory fund in 2051. Her dossier sits on the steel pedestal behind me.”',
        endsDialogue: true,
      },
      charter_info: {
        id: 'charter_info',
        speaker: 'Étienne Moreau',
        role: 'Deputy Records Clerk · Vault 09',
        text: '“The original red-ink amendment to Clause VII. Delacroix claims Halden acted alone — that slide proves the order began under this roof.”',
        endsDialogue: true,
      },
      confess: {
        id: 'confess',
        speaker: 'Étienne Moreau',
        role: 'Deputy Records Clerk · Vault 09',
        text: '“I kept one duplicate tray off the shredder roster. Take both the dossier and the microfilm. Just don’t leave Paris pretending Subject 09 never lived.”',
        endsDialogue: true,
      },
      bye: {
        id: 'bye',
        speaker: 'Étienne Moreau',
        role: 'Deputy Records Clerk · Vault 09',
        text: '“The lift to Zenith Spire sits on the west side of the main hall.”',
        endsDialogue: true,
      },
    },
  },
  {
    id: 'solene',
    name: 'Solène Varenne',
    role: 'Night Editor · Le Méridien Libre',
    location: 'boulevard',
    position: { x: 4.8, y: 0, z: -10.5 },
    rotationY: -0.9,
    voicePitch: 205,
    coatStyle: 'trench',
    heightScale: 0.96,
    patrol: [
      { x: 4.8, y: 0, z: -10.5 },
      { x: 4.6, y: 0, z: -4.2 },
    ],
    patrolSpeed: 0.65,
    startNode: 'intro',
    defaultPresentLine: '“Bring me signatures or serial numbers, Inspector — the Prefecture already owns enough rumors.”',
    presentReactions: {
      subject09_file: {
        speaker: 'Solène Varenne',
        role: 'Night Editor · Le Méridien Libre',
        text: '“Lucile… God, I told myself she really moved to Lisbon. Take my spare brass key to the west arcade loft. If you bring me Nocturne, I’ll wake the presses myself before sunrise.”',
        unlocksFlag: 'solene_trusted',
        contradictionId: 'contra_solene_lucile',
        trustDelta: { solene: 2 },
      },
      press_wire: {
        speaker: 'Solène Varenne',
        role: 'Night Editor · Le Méridien Libre',
        text: '“You dug that out of the shuttered newsstand. Fine — the old newsroom door across the tramline isn’t bolted on my end. Read what Lucile left on the drum.”',
        unlocksFlag: 'solene_gave_key',
        trustDelta: { solene: 1 },
      },
      cryo_invoice: {
        speaker: 'Solène Varenne',
        role: 'Night Editor · Le Méridien Libre',
        text: '“So Ivry Sector 02 really is feeding Lab 03 under the river. That explains the midnight barges under Pont de l’Éclipse — I’m logging this under our off-grid mirror.”',
        unlocksFlag: 'knows_industrial_route',
        trustDelta: { solene: 1 },
      },
    },
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Solène Varenne',
        role: 'Night Editor · Le Méridien Libre',
        text: '“You’re far from the plaza tape, Inspector. Half of Boulevard Saint-Méridien pretends it didn’t see the black convoy turn toward Pont de l’Éclipse at 23:45.”',
        choices: [
          { label: 'What happened to the shuttered newsroom across the street?', next: 'newsroom' },
          { label: 'What’s south across Pont de l’Éclipse?', next: 'river' },
          {
            label: 'I have the redacted wire pulled from the newsstand. Let me upstairs.',
            next: 'grant_key',
            requiresEvidence: 'press_wire',
            hideIfFlag: 'solene_gave_key',
            setsFlag: 'solene_gave_key',
            trustDelta: { solene: 1 },
            tag: 'evidence',
          },
          {
            label: 'Lucile Renaud didn’t move abroad — she’s listed as Subject 09.',
            next: 'lucile_truth',
            requiresEvidence: 'subject09_file',
            hideIfFlag: 'solene_trusted',
            setsFlag: 'solene_trusted',
            contradictionId: 'contra_solene_lucile',
            trustDelta: { solene: 2 },
            tag: 'trust',
          },
          { label: 'Keep your coat collar up. Goodnight.', next: 'bye' },
        ],
      },
      newsroom: {
        id: 'newsroom',
        speaker: 'Solène Varenne',
        role: 'Night Editor · Le Méridien Libre',
        text: '“We locked the west arcade loft in 2051 after a faxed injunction killed our lead story — and the reporter writing it vanished a week later. Check the newsstand north of here if you want in.”',
        endsDialogue: true,
        setsFlag: 'solene_gave_key',
      },
      river: {
        id: 'river',
        speaker: 'Solène Varenne',
        role: 'Night Editor · Le Méridien Libre',
        text: '“Pont de l’Éclipse crosses straight to Ivry Sector 02’s flooded coolant yards. Unmarked river barges run under the arches after curfew — and an east arcade stairs straight to Préfecture Centrale.”',
        endsDialogue: true,
        setsFlag: 'knows_industrial_route',
      },
      grant_key: {
        id: 'grant_key',
        speaker: 'Solène Varenne',
        role: 'Night Editor · Le Méridien Libre',
        text: '“Fair enough. The lock sticks in the rain, so lean hard on the west arcade handle. Don’t tell Delacroix you got the key from me.”',
        endsDialogue: true,
      },
      lucile_truth: {
        id: 'lucile_truth',
        speaker: 'Solène Varenne',
        role: 'Night Editor · Le Méridien Libre',
        text: '“Three years of polite silence, shattered in one folder. If you file Nocturne with the magistrate, I’ll print her byline across every wall between here and the Seine.”',
        endsDialogue: true,
      },
      bye: {
        id: 'bye',
        speaker: 'Solène Varenne',
        role: 'Night Editor · Le Méridien Libre',
        text: '“Watch the tram rails — and check the press wire terminal east of the skybridge.”',
        endsDialogue: true,
      },
    },
  },
  {
    id: 'delacroix',
    name: 'Prefect Henri Delacroix',
    role: 'Prefect of Police · Paris',
    location: 'rooftop',
    position: { x: 0.0, y: 0.08, z: -2.0 },
    rotationY: 0,
    voicePitch: 118,
    hasHat: true,
    coatStyle: 'suit',
    heightScale: 1.05,
    startNode: 'intro',
    defaultPresentLine: '“Paper burns cleanly at this altitude, Vasseur. Bring me proof that survives a court clerk.”',
    presentReactions: {
      nocturne_drive: {
        speaker: 'Prefect Henri Delacroix',
        role: 'Prefect of Police · Paris',
        text: '“...So Sorel hid Nocturne in cold steel. Then you hold the city’s pulse in your coat pocket. Open your Journal and close this case before the 04:00 rotor touches down.”',
        unlocksFlag: 'delacroix_exposed',
        contradictionId: 'contra_delacroix_drive',
        trustDelta: { delacroix: -1 },
      },
      closure_dossier: {
        speaker: 'Prefect Henri Delacroix',
        role: 'Prefect of Police · Paris',
        text: '“Timelines are an administrative convenience. When order fractures, someone writes the morning edition before midnight.”',
        unlocksFlag: 'delacroix_cornered',
        contradictionId: 'contra_delacroix_time',
        trustDelta: { delacroix: -1 },
      },
      charter_draft: {
        speaker: 'Prefect Henri Delacroix',
        role: 'Prefect of Police · Paris',
        text: '“You breached Vault 09… Very well. Yes, I drafted Clause VII in 2049. A city of twelve million survives by choosing what to forget. Let’s see what kind of inspector you really are.”',
        unlocksFlag: 'delacroix_charter_faced',
        contradictionId: 'contra_delacroix_charter',
        trustDelta: { delacroix: -2 },
      },
    },
    nodes: {
      intro: {
        id: 'intro',
        speaker: 'Prefect Henri Delacroix',
        role: 'Prefect of Police · Paris',
        text: '“Three hundred and forty meters above the noise, Inspector. Do you see how quiet Paris looks when you stop reading every rumor? Are you ready to file your theory?”',
        choices: [
          { label: 'Where is Dr. Hélène Sorel?', next: 'where' },
          { label: 'You sealed the case before her watch even broke.', next: 'stamp' },
          {
            label: 'Your own handwriting rewrote Clause VII in 2049.',
            next: 'charter_face',
            requiresEvidence: 'charter_draft',
            hideIfFlag: 'delacroix_charter_faced',
            setsFlag: 'delacroix_charter_faced',
            contradictionId: 'contra_delacroix_charter',
            trustDelta: { delacroix: -2 },
            tag: 'contradict',
          },
          {
            label: 'Even Vidal broke ranks — you’re out of loyal ink.',
            next: 'vidal_turn',
            requiresFlag: 'vidal_motive_known',
            tag: 'followup',
          },
          { label: 'Wait here until I finalize my file.', next: 'bye' },
        ],
      },
      where: {
        id: 'where',
        speaker: 'Prefect Henri Delacroix',
        role: 'Prefect of Police · Paris',
        text: '“Unburdened by reckless curiosity. Open your Journal when you’re ready to decide who takes the fall.”',
        endsDialogue: true,
      },
      stamp: {
        id: 'stamp',
        speaker: 'Prefect Henri Delacroix',
        role: 'Prefect of Police · Paris',
        text: '“Stability is never spotless. You can close the ledger quietly, indict Mercier alone, or hand Nocturne to the press and watch the city drown.”',
        endsDialogue: true,
      },
      charter_face: {
        id: 'charter_face',
        speaker: 'Prefect Henri Delacroix',
        role: 'Prefect of Police · Paris',
        text: '“I wrote that clause so the Seine would never burn again. Print it if you dare, Inspector — then stand on this roof tomorrow and measure the silence you broke.”',
        endsDialogue: true,
      },
      vidal_turn: {
        id: 'vidal_turn',
        speaker: 'Prefect Henri Delacroix',
        role: 'Prefect of Police · Paris',
        text: '“Marcel was always sentimental. One transfer order used to buy twenty years of quiet. Clearly the storm changed him.”',
        endsDialogue: true,
      },
      bye: {
        id: 'bye',
        speaker: 'Prefect Henri Delacroix',
        role: 'Prefect of Police · Paris',
        text: '“The rotor arrives at 04:00. Make your decision inside the Journal.”',
        endsDialogue: true,
      },
    },
  },
];

export const TERMINAL_LOGS: Record<Exclude<TerminalMode, 'districts'>, TerminalLogEntry[]> = {
  transit_logs: [
    {
      id: 'tr1',
      code: 'RLY-14A',
      title: 'East Bulkhead Magnetic Lock',
      timestamp: '23:44:12 CET',
      clearance: 'TECH-2',
      body: 'Emergency bypass sequence verified: BUS-A [ON] · AUX [OFF] · COIL [ON] · SEAL [ON]. Restoring this configuration unseals the direct corridor into Meridian Halden Lab 03.',
    },
    {
      id: 'tr2',
      code: 'TRK-09',
      title: 'Unscheduled Freight Passage',
      timestamp: '23:48:03 CET',
      clearance: 'TECH-1',
      body: 'Platform 2 cameras entered 18-minute firmware loop during unmarked transit convoy. One acoustic spike recorded near the payphone alcove.',
    },
    {
      id: 'tr3',
      code: 'PMP-03',
      title: 'Sub-Seine Drainage Load',
      timestamp: '01:55:20 CET',
      clearance: 'OPS',
      body: 'Storm pumps operating at 94%. Auxiliary cooling lines diverted toward Sector 05 subterranean cryo-vaults.',
    },
  ],
  office_logs: [
    {
      id: 'of1',
      code: 'OPS-06A',
      title: 'Unscheduled Shift Override',
      timestamp: '23:02:18 CET',
      clearance: 'PREFECT',
      body: 'Maintenance crew cleared from Ligne 14 Platform 2 under Municipal Decree 54-110. Engineer Tomasz Kowal notified that pension review remains pending silence.',
    },
    {
      id: 'of2',
      code: 'OPS-06B',
      title: 'Tower 18 Sub-East Coal Cellar',
      timestamp: '09 NOV · 14:22',
      clearance: 'MAINT',
      body: 'Re-key request completed for Rue Gaudriot 18 cellar hatch at request of resident H. Sorel. Brass key tag stored atop east filing cabinet.',
    },
    {
      id: 'of3',
      code: 'OPS-06C',
      title: 'Courier Pouch Misroute',
      timestamp: '23:29:40 CET',
      clearance: 'INTERNAL',
      body: 'Prefecture sealed envelope marked “M. VIDAL — TRANSFER PENDING” accidentally sorted into Sector 06 transit sack instead of Precinct Homicide.',
    },
  ],
  halden_logs: [
    {
      id: 'hl1',
      code: 'MH-BV-01',
      title: 'Protocol Black Veil — Abstract',
      timestamp: '09 NOV · 18:10',
      clearance: 'EXEC-IV',
      body: 'Selective cognitive recalibration program commissioned jointly with Préfecture Centrale. Fourteen cohort subjects successfully transitioned out of municipal census.',
    },
    {
      id: 'hl2',
      code: 'MH-BV-14',
      title: 'Subject Anomaly — Dr. H. Sorel',
      timestamp: '11 NOV · 22:04',
      clearance: 'EXEC-IV',
      body: 'Lead auditor refused counter-signature on Ledger 14 and attempted encrypted export to optical drive NOCTURNE. Vault sealed under fallback pin 0411.',
    },
    {
      id: 'hl3',
      code: 'MH-EXT-09',
      title: 'Zenith Spire Extraction Window',
      timestamp: '12 NOV · 04:00',
      clearance: 'PREFECT',
      body: 'Unmarked rotor authorized on Sector 01 apex pad. Diplomatic corridor active pending closure of Case 54-1109.',
    },
  ],
  archive_logs: [
    {
      id: 'ar1',
      code: 'VLT-09-01',
      title: 'Neuro-Ethics Charter · Draft Revision',
      timestamp: '14 MAR 2049',
      clearance: 'EXEC-V',
      body: 'Clause VII modified by hand under Prefecture authority: “Consent may be deferred for up to forty-eight hours where public equilibrium faces imminent risk.” Initialed H.D.',
    },
    {
      id: 'ar2',
      code: 'VLT-09-09',
      title: 'Cohort Fourteen · Subject 09',
      timestamp: '18 OCT 2051',
      clearance: 'SEALED',
      body: 'Lucile Renaud — investigative journalist, Le Méridien Libre. Status: Relocated Abroad (public registry). Internal disposition: Complete recalibration via Halden Annex.',
    },
    {
      id: 'ar3',
      code: 'VLT-09-14',
      title: 'Clerk Destruction Directive',
      timestamp: '12 NOV · 01:15',
      clearance: 'PREFECT',
      body: 'Deputy Clerk É. Moreau instructed to purge Cohort trays 01 through 14 before 05:00 CET. Confirmation stamp still pending.',
    },
  ],
  press_logs: [
    {
      id: 'pr1',
      code: 'WIRE-2054-11',
      title: 'Curfew Advisory · Right Bank',
      timestamp: '23:00 CET',
      clearance: 'PUBLIC',
      body: 'Boulevard Saint-Méridien tram service suspended after 23:15 pending “substation stabilizer tests.” Pedestrians redirected across Pont de l’Éclipse.',
    },
    {
      id: 'pr2',
      code: 'WIRE-2051-04',
      title: 'Killed Column · Memory Appropriations',
      timestamp: '14 OCT 2051',
      clearance: 'EDITORIAL',
      body: 'Draft filed by L. Renaud regarding municipal cryo-coolant billing in Ivry Sector 02 halted by executive fax. Backup print remains sealed in the west arcade loft.',
    },
    {
      id: 'pr3',
      code: 'WIRE-2054-18',
      title: 'Seine River Barge Traffic',
      timestamp: '23:05 CET',
      clearance: 'PORT-AUTH',
      body: 'One unnumbered freight barge cleared beneath Pont de l’Éclipse carrying pressurized nitrogen canisters toward Sector 02 Pier.',
    },
  ],
  newsroom_logs: [
    {
      id: 'nr1',
      code: 'LR-2051-A',
      title: 'Draft Notes — Cohort Fourteen',
      timestamp: '16 OCT 2051',
      clearance: 'OFFLINE',
      body: 'Source inside Préfecture basement confirmed at least twelve citizens marked “Relocated Abroad” never cleared border customs. Dr. H. Sorel promised to cross-check Clinic 03.',
    },
    {
      id: 'nr2',
      code: 'LR-2051-B',
      title: 'Injunction Order — Fax Copy',
      timestamp: '17 OCT 2051',
      clearance: 'PREFECT',
      body: '“Immediate prior restraint imposed on Le Méridien Libre print edition pending public equilibrium review.” Initialed H.D.',
    },
    {
      id: 'nr3',
      code: 'LR-2051-C',
      title: 'Personal Draft to Hélène',
      timestamp: '18 OCT 2051',
      clearance: 'LOCAL',
      body: '“If the loft goes dark tomorrow, leave my notebook beneath the corner proofs. Someone with clean ink will walk through that door eventually.”',
    },
  ],
};

export const MISSIONS: MissionDef[] = [
  {
    id: 'm1',
    index: 1,
    title: 'Inspect Tour Méridien Plaza',
    objective: 'Examine street evidence or speak with Insp. Vidal & Nadia Okafor.',
    locationHint: 'plaza',
  },
  {
    id: 'm2',
    index: 2,
    title: 'Search Sorel’s Residential Suite',
    objective: 'Enter Tower 18 to find the Class IV sedative & Facility 03 keypad code.',
    locationHint: 'residential',
  },
  {
    id: 'm3',
    index: 3,
    title: 'Cross Ligne 14 Underground',
    objective: 'Descend into the metro station, check the telemetry screen, and solve the east relay panel.',
    locationHint: 'transit',
  },
  {
    id: 'm4',
    index: 4,
    title: 'Breach Meridian Halden Lab',
    objective: 'Recover the Consent Ledger, Reel Tape, and unlock Drive NOCTURNE with the Facility 03 code.',
    locationHint: 'corporate',
  },
  {
    id: 'm5',
    index: 5,
    title: 'Confront Delacroix & Close Case',
    objective: 'Search Préfecture Hall, ascend to Zenith Spire Rooftop, and file your ending in the Journal.',
    locationHint: 'rooftop',
  },
];

export const ENDINGS: EndingDef[] = [
  {
    id: 'quiet_departure',
    numeral: 'I',
    title: 'The Quiet Departure',
    subtitle: 'Endorse the Prefecture’s official report',
    description: 'File Dr. Hélène Sorel as a voluntary disappearance. Return your badge dry before sunrise.',
    epilogue: [
      'At 06:15 the presiding judge stamped your report without lifting his eyes from his espresso.',
      'Vidal lit two cigarettes in the wet courtyard and never spoke Sorel’s name again. By noon the glass on Tour Méridien Plaza had been swept away.',
      'Three weeks later Meridian Halden broke ground on Facility Four beneath the Seine. No one remembers asking where Dr. Sorel went.',
    ],
  },
  {
    id: 'scapegoat',
    numeral: 'II',
    title: 'The Clinic’s Scapegoat',
    subtitle: 'Indict Dr. Arnaud Mercier alone',
    description: 'Pin the drugging and the basement archive on Mercier while sparing the Prefecture.',
    requiredEvidence: ['shredded_rx', 'consent_ledger'],
    epilogue: [
      'Dr. Mercier surrendered in Lab 03 at 04:20 without raising a hand. He only glanced up once toward the humming vents.',
      'Prefect Delacroix praised your restraint on the morning broadcast, then quietly sealed the rest of the executive archive.',
      'Hélène Sorel was released forty hours later — alive, dry, and missing two years of Tuesday mornings.',
    ],
  },
  {
    id: 'black_veil',
    numeral: 'III',
    title: 'The Black Veil',
    subtitle: 'Expose Delacroix, Mercier & Protocol Nocturne',
    description: 'Deliver the ledger, executive transit pass, and encrypted Nocturne drive directly to the court clerk.',
    requiredEvidence: ['consent_ledger', 'transit_pass', 'nocturne_drive'],
    requiredDeductions: 2,
    epilogue: [
      'You walked straight past the Prefecture desk and placed the cold optical cartridge into the hands of the magistrate and three night-shift editors.',
      'Before sunrise, Left Bank presses ran all fourteen redacted names across a black front page. Delacroix’s extraction rotor never cleared the clouds.',
      'Hélène Sorel stepped out of a safe house north of the Seine as the rain finally broke. Case 54-1109 was closed — and Paris finally began to remember.',
    ],
  },
];

export const DISTRICTS: DistrictEntry[] = [
  {
    id: 'financial',
    numeral: '01',
    name: 'The Financial District',
    classification: 'Tour Méridien · Central Plaza',
    status: 'Elevated curfew · 23:00–06:00',
    architecture: 'Cantilevered obsidian monoliths bridged by pressurized skywalks rising 340 meters above the rain.',
    log: 'Trading relays rerouted three Meridian Halden bonds through shell trusts forty minutes after Dr. Sorel missed her check-in.',
    surveillanceNote: '184 optical drones active. Facial-recognition buffer wiped between 23:10 and 23:55.',
  },
  {
    id: 'industrial',
    numeral: '02',
    name: 'The Industrial Quarter',
    classification: 'Ivry Belt · Heavy Infrastructure',
    status: 'Storm drainage pumping at 94%',
    architecture: 'Brutalist concrete coolant stacks, riveted viaducts, and turbine halls venting steam beneath the fog.',
    log: 'Two unmarked high-voltage conduits feed subterranean cryo-coils directly below Tour Méridien Plaza.',
    surveillanceNote: 'Acoustic ventilation sensors muted by Municipal Decree 54-109.',
  },
  {
    id: 'residential',
    numeral: '03',
    name: 'Residential Megastructures',
    classification: 'Tower 18 · Rue Gaudriot',
    status: 'Active investigation zone',
    architecture: 'Haussmann stone terraces framed beneath brutalist vertical housing blocks and damp steel shutters.',
    log: 'Dr. Hélène Sorel leased Suite 4B for six years. Witnesses saw an unmarked sedan idling below the café awning at 23:40.',
    surveillanceNote: 'Streetlamp optics #13-44 and #13-45 rebooted simultaneously at 23:40.',
  },
  {
    id: 'transit',
    numeral: '04',
    name: 'Underground Transit Network',
    classification: 'Ligne 14 · Sub-Seine Corridor',
    status: 'Relay disruption in east tunnel',
    architecture: 'Elevated mag-rail viaduct above; vaulted tiled metro platforms and abandoned drainage tunnels below.',
    log: 'A southbound paper stub was purchased at 23:14, yet turnstile telemetry never recorded the ticket exiting any station.',
    surveillanceNote: 'East bulkhead links Platform 2 directly into Meridian Halden Lab 03.',
  },
  {
    id: 'corporate',
    numeral: '05',
    name: 'The Corporate Enclave',
    classification: 'Meridian Halden HQ · Lab 03',
    status: 'Biometric / keypad clearance required',
    architecture: 'Windowless brushed-titanium chambers housing magnetic reel banks, sterile exam bays, and cryo-storage vaults.',
    log: 'Protocol Black Veil references “cognitive recalibration of non-compliant staff and high-risk witnesses.”',
    surveillanceNote: 'Private contractors authorized to bypass judicial warrants.',
  },
  {
    id: 'abandoned',
    numeral: '06',
    name: 'The Abandoned Sector',
    classification: 'Old Service Tunnels · Ops Office',
    status: 'Officially sealed since 2046',
    architecture: 'Flooded drainage culverts, flickering emergency strobes, and forgotten maintenance offices.',
    log: 'Fourteen citizens marked “relocated abroad” last pinged medical transponders beneath the abandoned rail yards.',
    surveillanceNote: 'Zero active municipal cameras past the east steel bulkhead.',
  },
  {
    id: 'government',
    numeral: '07',
    name: 'Préfecture Centrale',
    classification: 'Executive Hall · Vault 09',
    status: 'Diplomatic corridor open',
    architecture: 'Monumental limestone colonnades crowned by a black needle spire piercing the low storm ceiling.',
    log: 'Case file 54-1109 was pre-signed closed by Prefect Henri Delacroix thirty minutes before Sorel’s watch shattered.',
    surveillanceNote: 'Executive transit passes override every nocturnal street checkpoint.',
  },
];

export const LOCATION_COLLIDERS: Record<LocationId, ColliderBox[]> = {
  plaza: [
    { minX: -18.0, maxX: -10.1, minZ: -22, maxZ: 22 },
    { minX: 10.1, maxX: 18.0, minZ: -22, maxZ: 22 },
    { minX: 2.0, maxX: 4.5, minZ: -5.8, maxZ: -0.6 }, // sedan
    { minX: 4.5, maxX: 5.7, minZ: 6.8, maxZ: 8.0 }, // sector terminal
    { minX: -5.5, maxX: -4.1, minZ: 2.4, maxZ: 4.4 }, // bench
    { minX: -6.9, maxX: -5.3, minZ: -9.8, maxZ: -8.2 }, // phone kiosk
    { minX: 7.4, maxX: 9.2, minZ: 1.0, maxZ: 3.4 }, // dumpster
  ],
  residential: [
    { minX: 2.8, maxX: 5.4, minZ: -4.2, maxZ: -2.8 }, // desk
    { minX: -5.9, maxX: -2.9, minZ: -2.6, maxZ: -1.4 }, // kitchen counter
    { minX: -6.8, maxX: -5.5, minZ: 0.4, maxZ: 3.2 }, // bookshelf
    { minX: -1.5, maxX: 0.7, minZ: -0.1, maxZ: 1.1 }, // coffee table
    { minX: -1.7, maxX: 0.9, minZ: 1.7, maxZ: 2.75 }, // sofa
  ],
  safehouse: [
    { minX: -3.8, maxX: -1.4, minZ: -3.4, maxZ: -2.2 }, // radio workbench
    { minX: 1.8, maxX: 4.4, minZ: -2.8, maxZ: -0.8 }, // cot
    { minX: -4.6, maxX: -3.2, minZ: 0.2, maxZ: 1.6 }, // storage trunk
  ],
  transit: [
    { minX: -10.5, maxX: 10.5, minZ: -8.0, maxZ: 0.2 }, // track guardrail
    { minX: -4.6, maxX: -3.8, minZ: 2.0, maxZ: 2.8 },
    { minX: 0.4, maxX: 1.2, minZ: 2.0, maxZ: 2.8 },
    { minX: 5.2, maxX: 6.0, minZ: 2.0, maxZ: 2.8 },
    { minX: 1.6, maxX: 2.8, minZ: 5.8, maxZ: 6.8 }, // telemetry kiosk
  ],
  drain_office: [
    { minX: -4.2, maxX: -1.6, minZ: -3.2, maxZ: -1.8 }, // steel desk
    { minX: 2.8, maxX: 4.6, minZ: -3.8, maxZ: -2.6 }, // filing cabinet
    { minX: 3.0, maxX: 4.2, minZ: 1.0, maxZ: 2.2 }, // terminal
    { minX: -4.8, maxX: -3.4, minZ: 0.4, maxZ: 1.8 }, // supply crate
  ],
  corporate: [
    { minX: -2.3, maxX: -0.9, minZ: -2.3, maxZ: 0.3 },
    { minX: 4.2, maxX: 5.8, minZ: -4.2, maxZ: -0.9 },
    { minX: -5.6, maxX: -4.0, minZ: -3.8, maxZ: -1.8 },
    { minX: -0.9, maxX: 0.9, minZ: -5.5, maxZ: -4.1 },
    { minX: 4.8, maxX: 6.1, minZ: 1.6, maxZ: 2.8 },
    { minX: -6.2, maxX: -4.4, minZ: 1.6, maxZ: 3.6 },
  ],
  government: [
    { minX: -5.8, maxX: -4.6, minZ: -3.6, maxZ: -2.4 },
    { minX: 4.6, maxX: 5.8, minZ: -3.6, maxZ: -2.4 },
    { minX: -5.8, maxX: -4.6, minZ: 2.0, maxZ: 3.2 },
    { minX: 4.6, maxX: 5.8, minZ: 2.0, maxZ: 3.2 },
    { minX: -1.1, maxX: 1.1, minZ: -6.2, maxZ: -5.0 },
    { minX: 4.2, maxX: 5.4, minZ: 0.6, maxZ: 1.8 },
  ],
  archive_vault: [
    { minX: -5.2, maxX: -3.8, minZ: -3.8, maxZ: 0.8 }, // west archive stack
    { minX: 3.8, maxX: 5.2, minZ: -3.8, maxZ: 0.8 }, // east archive stack
    { minX: -1.0, maxX: 1.0, minZ: -3.4, maxZ: -2.2 }, // microfilm pedestal
    { minX: 1.6, maxX: 2.8, minZ: -4.8, maxZ: -3.6 }, // vault terminal
  ],
  rooftop: [
    { minX: -0.8, maxX: 0.8, minZ: -7.5, maxZ: -5.9 },
    { minX: -6.8, maxX: -4.6, minZ: -4.8, maxZ: -2.2 },
    { minX: 4.8, maxX: 7.0, minZ: -4.8, maxZ: -2.2 },
  ],
  boulevard: [
    { minX: -13.6, maxX: -11.9, minZ: -26.5, maxZ: 26.5 }, // west arcade building line
    { minX: 11.9, maxX: 13.6, minZ: -26.5, maxZ: 26.5 }, // east arcade building line
    { minX: -8.3, maxX: -6.5, minZ: -15.2, maxZ: -13.2 }, // newsstand kiosk
    { minX: 6.8, maxX: 8.2, minZ: 7.4, maxZ: 9.8 }, // east bench
    { minX: 7.2, maxX: 8.6, minZ: -5.2, maxZ: -3.8 }, // press terminal
    { minX: -8.6, maxX: -7.6, minZ: 3.4, maxZ: 4.4 }, // skybridge pylon W
    { minX: 7.6, maxX: 8.6, minZ: 3.4, maxZ: 4.4 }, // skybridge pylon E
    { minX: -4.2, maxX: -3.4, minZ: -18.4, maxZ: -17.6 }, // planter W1
    { minX: 3.4, maxX: 4.2, minZ: -18.4, maxZ: -17.6 }, // planter E1
  ],
  seine_quai: [
    { minX: -14.8, maxX: -5.5, minZ: -9.8, maxZ: 9.8 }, // river edge west
    { minX: 5.5, maxX: 14.8, minZ: -9.8, maxZ: 9.8 }, // river edge east
    { minX: -8.5, maxX: -6.7, minZ: 12.8, maxZ: 14.2 }, // parapet plinth SW
    { minX: 6.6, maxX: 8.2, minZ: -14.6, maxZ: -13.0 }, // mooring crate NE
    { minX: -5.8, maxX: -4.8, minZ: -10.8, maxZ: -9.8 }, // bridge pylon NW
    { minX: 4.8, maxX: 5.8, minZ: -10.8, maxZ: -9.8 }, // bridge pylon NE
    { minX: -5.8, maxX: -4.8, minZ: 9.8, maxZ: 10.8 }, // bridge pylon SW
    { minX: 4.8, maxX: 5.8, minZ: 9.8, maxZ: 10.8 }, // bridge pylon SE
  ],
  industrial_yard: [
    { minX: -10.8, maxX: -5.8, minZ: -14.8, maxZ: -9.6 }, // cooling tower 1 base
    { minX: 5.6, maxX: 10.6, minZ: 6.8, maxZ: 12.0 }, // cooling tower 2 base
    { minX: -9.2, maxX: -5.6, minZ: 4.4, maxZ: 7.2 }, // cargo container W
    { minX: -7.5, maxX: -5.7, minZ: -6.0, maxZ: -4.4 }, // conduit crate
    { minX: 6.0, maxX: 7.8, minZ: -9.4, maxZ: -7.8 }, // rail spur buffer
  ],
  press_loft: [
    { minX: -4.4, maxX: -2.0, minZ: -2.8, maxZ: -1.6 }, // Lucile desk
    { minX: 2.2, maxX: 4.6, minZ: -2.6, maxZ: -1.0 }, // layout printer
    { minX: -0.2, maxX: 1.4, minZ: -4.6, maxZ: -3.2 }, // newsroom terminal
    { minX: -4.4, maxX: -2.2, minZ: 0.9, maxZ: 2.1 }, // archive table
  ],
};

export const FLAG_NOTES: Record<string, string> = {
  knows_delacroix: 'Vidal confirmed Prefect Delacroix signed the premature closure order and waits atop Zenith Spire.',
  vidal_confessed: 'Vidal admitted he was ordered to confirm Sorel left quietly without questioning the scene.',
  vidal_shaken: 'Vidal recognized Hélène’s engraved 2049 watch and doubted the voluntary-departure story.',
  vidal_motive_known: 'You confronted Vidal with his sealed transfer order; he pledged to testify if you bring real proof.',
  knows_vault_key: 'Vidal granted his Homicide badge flag to open Sealed Vault 09 off Préfecture Hall.',
  knows_tunnel_route: 'Nadia saw men drag Dr. Sorel down into Ligne 14 toward the sub-Seine tunnel.',
  nadia_witnessed: 'Nadia matched the Meridian Halden coat button to two escorts carrying a limp woman.',
  nadia_saw_blackout: 'Nadia confirmed a pale-coated man waited at the phone kiosk until streetlamp 13-44 went dark.',
  claire_saw_mercier: 'Claire heard Dr. Mercier visit Tower 18 before midnight, right before Sorel tore up a prescription.',
  claire_confirmed_code: 'Claire confirmed the Facility 03 keypad code and pointed to a concealed hatch behind the east wall.',
  claire_trusted: 'Claire promised to keep reporters off Tower 18’s stairwell after reading Hélène’s unsent warning.',
  found_safehouse_lead: 'Claire unlatched the route leading down into Hélène’s hidden cellar annex.',
  knows_relay_hint: 'Tomasz advised shutting AUX off while keeping BUS-A, COIL, and SEAL live on the east panel.',
  tomas_helped: 'Tomasz verified Hélène’s dictaphone relay bypass sequence into Meridian Halden Lab 03.',
  tomas_backed: 'Tomasz pledged to release the unedited substation timestamps if you expose the Prefecture.',
  mercier_broke: 'Mercier admitted fourteen subjects were slated for recalibration under executive contract.',
  mercier_confessed: 'Mercier gave up the cryo-vault PIN after being confronted with his latent prints on the reel tape.',
  moreau_confessed: 'Deputy Clerk Étienne Moreau admitted he spared Subject 09’s dossier from the shredder tray.',
  moreau_helped: 'Moreau recognized Hélène’s voice on the cellar cassette and confirmed her Tuesday vault visits.',
  solene_gave_key: 'Solène Varenne unlocked access to Le Méridien Libre’s shuttered newsroom above Boulevard Saint-Méridien.',
  solene_trusted: 'Learning Subject 09’s fate, Solène pledged to print Lucile’s story alongside Nocturne before sunrise.',
  knows_industrial_route: 'Solène identified the midnight barges running south across Pont de l’Éclipse to Ivry Sector 02.',
  delacroix_exposed: 'Delacroix realized you possess Drive NOCTURNE and urged you to file a report before 04:00.',
  delacroix_cornered: 'Delacroix dismissed the pre-signed closure timestamp as an administrative convenience.',
  delacroix_charter_faced: 'Confronted with the 2049 microfilm, Delacroix admitted authoring Clause VII without consent.',
};

export function getActiveMission(save: {
  collectedEvidence: string[];
  visitedLocations: LocationId[];
  relaySolved: boolean;
  archiveUnlocked: boolean;
}): MissionDef {
  const corporateOpen = save.archiveUnlocked || save.relaySolved;
  if (
    save.collectedEvidence.length < 1 &&
    !save.visitedLocations.includes('residential') &&
    !save.visitedLocations.includes('transit') &&
    !corporateOpen
  ) {
    return MISSIONS[0];
  }
  if (!corporateOpen && save.visitedLocations.includes('transit')) {
    return MISSIONS[2];
  }
  if (!corporateOpen && !save.visitedLocations.includes('residential')) {
    return MISSIONS[1];
  }
  if (!corporateOpen && !save.collectedEvidence.includes('keycard_stub')) {
    return MISSIONS[1];
  }
  if (!corporateOpen) {
    return MISSIONS[2];
  }
  if (!save.collectedEvidence.includes('nocturne_drive')) {
    return MISSIONS[3];
  }
  return MISSIONS[4];
}
