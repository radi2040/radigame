import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CHARACTERS,
  DEFAULT_SETTINGS,
  DOORS,
  EVIDENCE_LIST,
  GROUND_BOXES,
  LOCATION_COLLIDERS,
  LOCATIONS,
  PROLOGUE_BEATS,
  PUZZLE_OBJECTS,
  TERMINALS,
} from './storyData';
import {
  CameraMode,
  DoorDef,
  FocusMarker,
  GameMode,
  GameSettings,
  InteractTarget,
  LocationId,
  SaveState,
} from './types';
import { createNoirTextures, createSignTexture, TexturePack } from './textures';
import { noirAudio } from './audio';
import { BlackVeilGradeShader } from './noirShaders';
import { buildAllWorlds, buildSharedMaterials, WorldRefs } from './worldBuilders';
import { isDoorUnlocked } from './caseLogic';

export interface TouchInputState {
  moveX: number;
  moveY: number;
  running: boolean;
  crouching: boolean;
  focusing: boolean;
  dusting: boolean;
}

export interface EngineCallbacks {
  onInteractTargetChange: (target: InteractTarget | null) => void;
  onFocusMarkersChange: (markers: FocusMarker[]) => void;
  onDustProgress: (progress: number, active: boolean) => void;
  onDustComplete: (evidenceId: string) => void;
  onPointerLockChange: (locked: boolean) => void;
  onInteract: (target: InteractTarget) => void;
  onPrologueBeat: (index: number, done: boolean) => void;
  onFocusStateChange: (active: boolean) => void;
  onCameraModeChange?: (mode: CameraMode) => void;
  onCrouchChange?: (crouching: boolean) => void;
  onContextLost: () => void;
  onContextRestored?: () => void;
}

function normalizeAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function lerpAngle(current: number, target: number, t: number): number {
  return current + normalizeAngle(target - current) * t;
}

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return false;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      return /swiftshader|llvmpipe|software|mesa offscreen|subzero/i.test(renderer);
    }
    const base = String(gl.getParameter(gl.RENDERER) || '');
    return /swiftshader|llvmpipe|software/i.test(base);
  } catch {
    return false;
  }
}

export class NoirEngine {
  private container: HTMLElement;
  private fadeEl: HTMLDivElement;
  private cb: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradePass: ShaderPass | null = null;
  private isSoftwareGl = false;
  private swGl: WebGL2RenderingContext | null = null;
  private swFence: WebGLSync | null = null;
  private swDrawPending = false;
  private swTimerId = 0;

  private textures: TexturePack;
  private extraTextures: THREE.Texture[] = [];
  private world: WorldRefs;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private moonLight: THREE.DirectionalLight | null = null;
  private activeRainCount = 880;
  private adaptiveScale = 1.0;
  private frameTimeSum = 0;
  private frameTimeSamples = 0;
  private perfBadStreak = 0;
  private perfGoodStreak = 0;
  private perfLastChangeMs = 0;
  private perfUpscaleBlockedUntil = 0;
  private perfLastUpscaleMs = 0;
  private perfWarmupFrames = 0;
  private suspended = false;
  private compiledLocations = new Set<LocationId>();
  private collectedSet = new Set<string>();
  private dustedSet = new Set<string>();
  private lastMarkers: FocusMarker[] = [];
  private lastDustReported = -1;
  private composerGradeOnly: EffectComposer | null = null;
  private gradeOnlyPass: ShaderPass | null = null;
  private isCoarsePointer = false;

  private mode: GameMode = 'title';
  private settings: GameSettings = { ...DEFAULT_SETTINGS };
  private currentLocation: LocationId = 'plaza';
  private saveRef: SaveState | null = null;
  private activeDialogueCharId: string | null = null;

  // Player state & physics
  private playerPos = new THREE.Vector3(0, 0, 11.8);
  private playerVelXZ = new THREE.Vector2(0, 0);
  private playerVelY = 0;
  private playerGroundY = 0;
  private grounded = true;
  private playerYaw = 0;
  private playerPitch = -0.08;
  private playerRigYaw = Math.PI;
  private headBob = 0;
  private stepAccum = 0;
  private crouchLerp = 0;
  private strafeRoll = 0;
  private cameraMode: CameraMode = 'third';

  // Camera transition
  private camCurrentPos = new THREE.Vector3(0, 3, 18);
  private camCurrentLook = new THREE.Vector3(0, 1.5, 0);
  private camInit = false;

  // Input state
  private keys = new Set<string>();
  private touch: TouchInputState = {
    moveX: 0,
    moveY: 0,
    running: false,
    crouching: false,
    focusing: false,
    dusting: false,
  };
  private pointerLocked = false;
  private dragLookActive = false;
  private lastDragX = 0;
  private lastDragY = 0;

  // Gameplay mechanics
  private currentTarget: InteractTarget | null = null;
  private lastTargetKey = '';
  private focusActive = false;
  private focusBlend = 0;
  private dustProgress = 0;
  private dustTargetId: string | null = null;
  private dustSoundTimer = 0;
  private fadeAlpha = 0;
  private fadeTarget = 0;
  private fadeCallback: (() => void) | null = null;

  // Prologue state
  private prologueIndex = 0;
  private prologueTimer = 0;

  // Dynamic world timers
  private clockTime = 0;
  private monorailTimer = 7;
  private monorailActive = false;
  private monorailX = -46;
  private subwayTimer = 5;
  private subwayActive = false;
  private subwayX = -32;
  private cruiserZ = -15.2;
  private lastBeaconOn: boolean | null = null;
  private rippleTimeUniform = { value: 0 };

  // Scratch math objects (zero GC per frame)
  private readonly tmpVecA = new THREE.Vector3();
  private readonly tmpVecB = new THREE.Vector3();
  private readonly tmpVecC = new THREE.Vector3();
  private readonly tmpForward = new THREE.Vector3();
  private readonly tmpRight = new THREE.Vector3();
  private readonly tmpMat4 = new THREE.Matrix4();
  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly tmpScale = new THREE.Vector3(1, 1, 1);
  private readonly tmpFocusMarkers: FocusMarker[] = [];

  private rafId = 0;
  private readonly loopBound = (t: number) => this.loop(t);
  private lastFrameMs = 0;
  private lastHudPushMs = 0;
  private lastModalRenderMs = 0;
  private modalDirty = true;
  private contextLostFlag = false;
  private disposed = false;

  // Event handlers
  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handleMouseMoveBound: (e: MouseEvent) => void;
  private handlePointerLockChangeBound: () => void;
  private handleMouseDownBound: (e: MouseEvent) => void;
  private handleMouseUpBound: () => void;
  private handleBlurBound: () => void;
  private handleVisibilityBound: () => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;

  constructor(container: HTMLElement, settings: GameSettings, callbacks: EngineCallbacks) {
    this.container = container;
    this.cb = callbacks;
    this.settings = { ...settings };
    this.cameraMode = settings.cameraMode ?? 'third';

    // Primary-pointer check only: touch-screen laptops (maxTouchPoints > 0) must keep mouse-drag look.
    this.isCoarsePointer =
      typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 240);

    // Renderer
    const probeCanvas = document.createElement('canvas');
    const probeGl =
      probeCanvas.getContext('webgl2', { antialias: true }) ||
      probeCanvas.getContext('webgl', { antialias: true });
    this.isSoftwareGl = detectSoftwareWebGL(probeGl);
    probeGl?.getExtension('WEBGL_lose_context')?.loseContext();

    this.renderer = new THREE.WebGLRenderer({
      // The default framebuffer is only presented to (post-processing renders into its own targets),
      // so a multisampled backbuffer would just burn memory/bandwidth. High quality gets MSAA on the
      // composer target instead.
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
      preserveDrawingBuffer: false,
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.computeTargetPixelRatio(settings.quality));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.90;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && settings.quality === 'high';
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const gl = this.renderer.getContext();
    if (this.isSoftwareGl && typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
      this.swGl = gl;
    }

    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    this.fadeEl = document.createElement('div');
    this.fadeEl.style.position = 'absolute';
    this.fadeEl.style.inset = '0';
    this.fadeEl.style.background = '#050507';
    this.fadeEl.style.pointerEvents = 'none';
    this.fadeEl.style.opacity = '0';
    this.fadeEl.style.zIndex = '5';
    container.appendChild(this.fadeEl);

    // Scene & Camera
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c0c10);
    this.scene.fog = new THREE.FogExp2(0x101015, 0.022);

    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.12, 240);

    // Subtle monochrome IBL via RoomEnvironment (skipped on low quality & software GL)
    if (!this.isSoftwareGl && settings.quality !== 'low') {
      this.ensureEnvironment();
    }

    // Global baseline lighting (supplemented by per-zone fixtures)
    const hemi = new THREE.HemisphereLight(0xdcdce2, 0x26262e, 0.48);
    this.scene.add(hemi);
    const moon = new THREE.DirectionalLight(0xf6f6f0, 0.85);
    moon.position.set(16, 32, 18);
    moon.shadow.mapSize.set(1024, 1024);
    moon.shadow.camera.near = 2;
    moon.shadow.camera.far = 90;
    const sc = 22;
    moon.shadow.camera.left = -sc;
    moon.shadow.camera.right = sc;
    moon.shadow.camera.top = sc;
    moon.shadow.camera.bottom = -sc;
    moon.shadow.bias = -0.0005;
    moon.castShadow = !this.isSoftwareGl && settings.quality === 'high';
    this.moonLight = moon;
    this.scene.add(moon);

    // Textures, materials & all 6 interconnected 3D worlds
    const maxAniso = this.isSoftwareGl
      ? 1
      : settings.quality === 'low'
        ? 1
        : settings.quality === 'medium'
          ? Math.min(this.renderer.capabilities.getMaxAnisotropy(), 4)
          : Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);
    this.textures = createNoirTextures(maxAniso);
    const mats = buildSharedMaterials();
    const makeSign = (text: string, sub?: string, inverted?: boolean) => {
      const t = createSignTexture(text, sub, inverted);
      this.extraTextures.push(t);
      return t;
    };

    this.world = buildAllWorlds(
      this.scene,
      this.textures,
      mats,
      makeSign,
      this.rippleTimeUniform,
      this.isSoftwareGl
    );

    // Reparent rainMesh to scene so it falls in both plaza & rooftop
    if (this.world.rainMesh) {
      this.scene.add(this.world.rainMesh);
    }

    // Post-processing (hardware WebGL only; OutputPass MUST run before sRGB grade shader)
    if (!this.isSoftwareGl) {
      const targetDpr = this.computeTargetPixelRatio(settings.quality);
      const hiTarget = new THREE.WebGLRenderTarget(w, h, {
        type: THREE.HalfFloatType,
        samples: 4,
      });
      this.composer = new EffectComposer(this.renderer, hiTarget);
      this.composer.setPixelRatio(targetDpr);
      this.composer.setSize(w, h);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.07, 0.32, 0.94);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
      this.gradePass = new ShaderPass(BlackVeilGradeShader);
      this.gradePass.uniforms.uGrain.value = settings.filmGrain ? 1 : 0;
      this.composer.addPass(this.gradePass);

      // Lightweight grade-only pipeline for Medium quality (skips UnrealBloomPass fill cost!)
      this.composerGradeOnly = new EffectComposer(this.renderer);
      this.composerGradeOnly.setPixelRatio(targetDpr);
      this.composerGradeOnly.setSize(w, h);
      this.composerGradeOnly.addPass(new RenderPass(this.scene, this.camera));
      this.composerGradeOnly.addPass(new OutputPass());
      this.gradeOnlyPass = new ShaderPass(BlackVeilGradeShader);
      this.gradeOnlyPass.uniforms.uGrain.value = settings.filmGrain ? 1 : 0;
      this.composerGradeOnly.addPass(this.gradeOnlyPass);
    }

    this.applyQualityPreset(settings.quality);
    this.setupMatrixPolicy();

    // Set initial zone
    this.applyLocationVisibility('plaza');
    const spawn = LOCATIONS.plaza.spawn;
    this.playerPos.set(spawn.x, spawn.y, spawn.z);
    this.playerGroundY = spawn.y;
    this.playerYaw = LOCATIONS.plaza.spawnYaw;
    this.playerRigYaw = this.playerYaw + Math.PI;
    this.world.playerRig.root.position.copy(this.playerPos);

    // Listeners
    this.handleResizeBound = this.onResize.bind(this);
    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleKeyUpBound = this.onKeyUp.bind(this);
    this.handleMouseMoveBound = this.onMouseMove.bind(this);
    this.handlePointerLockChangeBound = this.onPointerLockChange.bind(this);
    this.handleMouseDownBound = this.onMouseDown.bind(this);
    this.handleMouseUpBound = this.onMouseUp.bind(this);
    this.handleBlurBound = this.onWindowBlur.bind(this);
    this.handleVisibilityBound = this.onVisibilityChange.bind(this);
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.contextLostFlag = true;
      this.cb.onContextLost();
    };
    this.handleContextRestoredBound = () => {
      if (this.disposed) return;
      this.contextLostFlag = false;
      this.camInit = false;
      this.modalDirty = true;
      // PMREM output lives in a render target whose contents died with the old context: rebuild it.
      // (Its GL objects belonged to the dead context, so dropping the reference is enough.)
      if (this.envRT) {
        this.envRT = null;
        this.scene.environment = null;
      }
      if (this.settings.quality !== 'low') {
        this.ensureEnvironment();
        if (this.envRT) this.scene.environment = (this.envRT as THREE.WebGLRenderTarget).texture;
      }
      this.compiledLocations.clear();
      this.renderer.shadowMap.needsUpdate = true;
      this.resetPerfWindow();
      this.onResize();
      this.cb.onContextRestored?.();
      this.startLoop();
    };

    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);
    window.addEventListener('mousemove', this.handleMouseMoveBound);
    document.addEventListener('pointerlockchange', this.handlePointerLockChangeBound);
    this.renderer.domElement.addEventListener('mousedown', this.handleMouseDownBound);
    window.addEventListener('mouseup', this.handleMouseUpBound);
    window.addEventListener('blur', this.handleBlurBound);
    document.addEventListener('visibilitychange', this.handleVisibilityBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestoredBound, false);

    // Kick off loop (single guarded rAF chain; see startLoop)
    this.startLoop();
  }

  /**
   * Freeze matrices of everything the engine never animates and skip hidden districts entirely.
   * Three's default per-frame updateMatrixWorld() recomposes every Object3D in all 13 districts
   * (visible or not). Animated rigs/props are listed explicitly and keep auto-update.
   */
  private setupMatrixPolicy() {
    const animated = new Set<THREE.Object3D>();
    const addTree = (o: THREE.Object3D | null | undefined) => {
      if (o) o.traverse((c) => animated.add(c));
    };
    const w = this.world;
    addTree(w.playerRig.root);
    for (const c of w.characterRigs) addTree(c.group);
    for (const p of w.steamPuffs) addTree(p.mesh);
    addTree(w.monorailGroup);
    addTree(w.cruiserGroup);
    addTree(w.droneGroup);
    addTree(w.subwayTrainGroup);
    w.tapeReels.forEach(addTree);
    addTree(w.radarDish);
    w.turbineFans.forEach(addTree);
    for (const e of w.evidenceRigs) addTree(e.glowRing);
    for (const b of w.cityExpansion.barges) addTree(b.group);

    this.scene.updateMatrixWorld(true);
    this.scene.traverse((o) => {
      if (o !== this.scene && !animated.has(o)) o.matrixAutoUpdate = false;
    });
    this.scene.matrixWorldAutoUpdate = false;
  }

  private updateSceneMatrices() {
    const kids = this.scene.children;
    for (let i = 0; i < kids.length; i++) {
      const c = kids[i];
      if (c.visible) c.updateMatrixWorld();
    }
  }

  private startLoop() {
    if (this.disposed || this.rafId !== 0) return;
    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame(this.loopBound);
  }

  private stopLoop() {
    if (this.rafId !== 0) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  /** Called by the host app on native pause/resume so no frames are produced while backgrounded. */
  public setSuspended(value: boolean) {
    if (this.suspended === value) return;
    this.suspended = value;
    if (value) {
      this.onWindowBlur();
      this.stopLoop();
    } else {
      this.resetPerfWindow();
      this.startLoop();
    }
  }

  private resetPerfWindow() {
    this.frameTimeSum = 0;
    this.frameTimeSamples = 0;
    this.perfBadStreak = 0;
    this.perfGoodStreak = 0;
    this.perfWarmupFrames = 45;
  }

  private ensureEnvironment() {
    if (this.envRT || this.isSoftwareGl) return;
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const room = new RoomEnvironment();
      this.envRT = pmrem.fromScene(room, 0.04);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = 0.24;
      room.dispose();
      pmrem.dispose();
    } catch {
      // Ignore if PMREM is unavailable
    }
  }

  private computeTargetPixelRatio(quality: GameSettings['quality']): number {
    if (this.isSoftwareGl) return 1;
    const base = window.devicePixelRatio || 1;
    const cap = quality === 'high' ? 1.75 : quality === 'medium' ? 1.25 : 0.95;
    let ratio = Math.min(base, cap);
    if (this.isCoarsePointer) {
      // Pixel budget keeps large tablets from rendering multi-megapixel frames.
      const cssArea = Math.max(1, (this.container?.clientWidth || 1280) * (this.container?.clientHeight || 720));
      const budget = quality === 'high' ? 2.6e6 : quality === 'medium' ? 1.7e6 : 0.95e6;
      ratio = Math.min(ratio, Math.sqrt(budget / cssArea));
    }
    return Math.max(0.5, ratio * this.adaptiveScale);
  }

  private applyQualityPreset(quality: GameSettings['quality']) {
    if (!this.isSoftwareGl) {
      const targetDpr = this.computeTargetPixelRatio(quality);
      this.renderer.setPixelRatio(targetDpr);
      if (this.composer) this.composer.setPixelRatio(targetDpr);
      if (this.composerGradeOnly) this.composerGradeOnly.setPixelRatio(targetDpr);
      const enableShadows = quality === 'high';
      this.renderer.shadowMap.enabled = enableShadows;
      if (this.moonLight) this.moonLight.castShadow = enableShadows;
      this.renderer.shadowMap.needsUpdate = true;

      if (quality === 'low') {
        this.scene.environment = null;
      } else {
        this.ensureEnvironment();
        if (this.envRT) this.scene.environment = this.envRT.texture;
      }
    }

    // Dynamic rain density without reallocating InstancedMesh
    const targetRain = this.isSoftwareGl
      ? Math.min(this.world.rainMaxCount, 260)
      : quality === 'high'
        ? this.world.rainMaxCount
        : quality === 'medium'
          ? Math.min(this.world.rainMaxCount, 480)
          : Math.min(this.world.rainMaxCount, 220);
    this.activeRainCount = targetRain;
    if (this.world.rainMesh) {
      this.world.rainMesh.count = targetRain;
    }

    // Toggle secondary dynamic lights to cut per-fragment shading cost on low-tier Android GPUs
    const enableSecondary = quality !== 'low';
    for (const light of this.world.secondaryLights) {
      light.visible = enableSecondary;
    }

    // Scale distant ambient traffic & pedestrian counts by quality preset without reallocating
    const trafficFactor = this.isSoftwareGl ? 0.45 : quality === 'high' ? 1 : quality === 'medium' ? 0.72 : 0.45;
    for (const tg of this.world.cityExpansion.trafficGroups) {
      const n = Math.max(2, Math.round(tg.maxCount * trafficFactor));
      tg.mesh.count = n;
      tg.headlightMesh.count = n;
    }
    const pedFactor = this.isSoftwareGl ? 0.4 : quality === 'high' ? 1 : quality === 'medium' ? 0.65 : 0.4;
    for (const pg of this.world.cityExpansion.pedestrianGroups) {
      pg.mesh.count = Math.max(2, Math.round(pg.maxCount * pedFactor));
    }
  }

  public setSettings(settings: GameSettings) {
    const qualityChanged = settings.quality !== this.settings.quality;
    this.settings = { ...settings };
    this.cameraMode = settings.cameraMode ?? this.cameraMode;
    if (this.gradePass) {
      this.gradePass.uniforms.uGrain.value = settings.filmGrain ? 1 : 0;
    }
    if (this.gradeOnlyPass) {
      this.gradeOnlyPass.uniforms.uGrain.value = settings.filmGrain ? 1 : 0;
    }
    if (qualityChanged) {
      this.adaptiveScale = 1.0;
      this.resetPerfWindow();
      this.applyQualityPreset(settings.quality);
      this.onResize();
    }
    noirAudio.applySettings(settings);
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    this.camInit = false;
    this.cb.onCameraModeChange?.(mode);
  }

  public toggleCameraMode(): CameraMode {
    const next: CameraMode = this.cameraMode === 'third' ? 'first' : 'third';
    this.setCameraMode(next);
    return next;
  }

  public setMode(mode: GameMode) {
    const prev = this.mode;
    this.mode = mode;
    this.modalDirty = true;
    if (prev !== mode) this.resetPerfWindow();
    if (mode !== 'playing') {
      this.keys.clear();
      this.touch.dusting = false;
      this.touch.focusing = false;
      if (this.focusActive) {
        this.focusActive = false;
        noirAudio.setFocusActive(false);
        this.cb.onFocusStateChange(false);
      }
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
      if (mode !== 'dialogue') {
        this.activeDialogueCharId = null;
      }
      this.dragLookActive = false;
      if (this.dustTargetId) {
        this.dustTargetId = null;
        this.dustProgress = 0;
        this.cb.onDustProgress(0, false);
        this.lastDustReported = -1;
      }
    } else if (prev === 'prologue' || prev === 'title') {
      this.camInit = false;
    }
    if (mode === 'prologue') {
      this.prologueIndex = 0;
      this.prologueTimer = 0;
      this.applyLocationVisibility('plaza');
      this.cb.onPrologueBeat(0, false);
    }
  }

  public setDialogueCharacter(charId: string | null) {
    this.activeDialogueCharId = charId;
    this.camInit = false;
  }

  public skipPrologueBeat() {
    if (this.mode !== 'prologue') return;
    if (this.prologueIndex + 1 < PROLOGUE_BEATS.length) {
      this.prologueIndex += 1;
      this.prologueTimer = 0;
      this.cb.onPrologueBeat(this.prologueIndex, false);
    } else {
      this.cb.onPrologueBeat(this.prologueIndex, true);
    }
  }

  public setTouchInput(partial: Partial<TouchInputState>) {
    Object.assign(this.touch, partial);
  }

  public addLookDelta(dx: number, dy: number) {
    const sens = 0.0042 * this.settings.mouseSensitivity;
    const inv = this.settings.invertY ? -1 : 1;
    this.playerYaw -= dx * sens;
    this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - dy * sens * inv, -0.78, 0.72);
  }

  public requestPointerLock() {
    if (this.mode !== 'playing') return;
    const el = this.renderer.domElement;
    if (document.pointerLockElement === el || !el.requestPointerLock) return;
    try {
      Promise.resolve(el.requestPointerLock()).catch(() => {});
    } catch {
      // Ignore iFrame sandbox denials
    }
  }

  public exitPointerLock() {
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
  }

  public triggerJump() {
    if (this.mode !== 'playing' || !this.grounded) return;
    this.playerVelY = 5.4;
    this.grounded = false;
    if (this.touch.crouching) {
      this.touch.crouching = false;
      this.cb.onCrouchChange?.(false);
    }
    noirAudio.playJumpLand(false);
  }

  public triggerPrimaryInteract() {
    if (this.mode !== 'playing' || !this.currentTarget) return;
    this.cb.onInteract(this.currentTarget);
  }

  public syncSaveState(save: SaveState) {
    this.saveRef = save;
    this.collectedSet = new Set(save.collectedEvidence);
    this.dustedSet = new Set(save.dustedEvidence);
    const collected = this.collectedSet;
    for (const rig of this.world.evidenceRigs) {
      rig.group.visible = !collected.has(rig.def.id);
    }
    for (const dr of this.world.doorRigs) {
      const unlocked = this.isDoorUnlocked(dr.def, save);
      const mat = dr.statusLight.material as THREE.MeshBasicMaterial;
      mat.color.setHex(unlocked ? 0xf6f6f0 : 0x5c5c66);
    }
    if (this.world.relayLed) {
      const mat = this.world.relayLed.material as THREE.MeshBasicMaterial;
      mat.color.setHex(save.relaySolved ? 0xf8f8f4 : 0x62626c);
    }
  }

  private isDoorUnlocked(door: DoorDef, save: SaveState | null): boolean {
    return isDoorUnlocked(door, save);
  }

  public getLocation(): LocationId {
    return this.currentLocation;
  }

  public getFadeAlpha(): number {
    return this.fadeAlpha;
  }

  public isTransitioning(): boolean {
    return this.fadeCallback !== null;
  }

  public teleportToLocation(
    loc: LocationId,
    spawnOverride?: { x: number; y: number; z: number },
    yawOverride?: number,
    isElevator = false,
    instant = false
  ) {
    if (this.fadeCallback && !instant) return;
    const doMove = () => {
      this.applyLocationVisibility(loc);
      this.resetPerfWindow();
      // Pre-compile the district's light/material permutations while the screen is black so the
      // first frame in a new district does not hitch.
      if (!this.compiledLocations.has(loc) && !this.isSoftwareGl) {
        this.compiledLocations.add(loc);
        try {
          this.renderer.compile(this.scene, this.camera);
        } catch {
          // compile is a best-effort warm-up
        }
      }
      const meta = LOCATIONS[loc];
      const sp = spawnOverride ?? meta.spawn;
      this.playerPos.set(sp.x, sp.y, sp.z);
      this.playerGroundY = this.getGroundHeight(loc, sp.x, sp.z);
      this.playerPos.y = Math.max(sp.y, this.playerGroundY);
      this.playerVelXZ.set(0, 0);
      this.playerVelY = 0;
      this.grounded = true;
      this.playerYaw = yawOverride ?? meta.spawnYaw;
      this.playerPitch = -0.06;
      this.playerRigYaw = this.playerYaw + Math.PI;
      this.camInit = false;
      this.dustTargetId = null;
      this.dustProgress = 0;
      this.touch.dusting = false;
      this.currentTarget = null;
      this.lastTargetKey = '';
      this.cb.onInteractTargetChange(null);
      this.cb.onDustProgress(0, false);
      this.lastDustReported = -1;
      noirAudio.setSurface(meta.surface);
      if (this.saveRef) this.syncSaveState(this.saveRef);
    };

    if (instant) {
      // A hard cut must cancel any in-flight fade, otherwise its stale callback would later
      // teleport the player back to the previous destination.
      this.fadeCallback = null;
      this.fadeTarget = 0;
      this.fadeAlpha = 0;
      doMove();
      return;
    }

    if (isElevator) noirAudio.playElevator();
    else noirAudio.playDoor();

    this.fadeTarget = 1;
    this.fadeCallback = () => {
      doMove();
      this.fadeTarget = 0;
    };
  }

  private applyLocationVisibility(loc: LocationId) {
    this.currentLocation = loc;
    (Object.keys(this.world.locationGroups) as LocationId[]).forEach((id) => {
      this.world.locationGroups[id].visible = id === loc;
    });
    // Hidden districts are skipped by updateSceneMatrices(); refresh the one coming into view.
    this.world.locationGroups[loc].updateMatrixWorld(true);

    if (this.world.rainMesh) {
      this.world.rainMesh.visible =
        loc === 'plaza' ||
        loc === 'boulevard' ||
        loc === 'seine_quai' ||
        loc === 'industrial_yard' ||
        loc === 'rooftop';
    }

    const fog = this.scene.fog as THREE.FogExp2;
    switch (loc) {
      case 'plaza':
        this.scene.background = new THREE.Color(0x0c0c10);
        fog.color.setHex(0x101016);
        fog.density = 0.021;
        break;
      case 'boulevard':
        this.scene.background = new THREE.Color(0x0d0d13);
        fog.color.setHex(0x121218);
        fog.density = 0.017;
        break;
      case 'seine_quai':
        this.scene.background = new THREE.Color(0x0e0e15);
        fog.color.setHex(0x14141d);
        fog.density = 0.016;
        break;
      case 'industrial_yard':
        this.scene.background = new THREE.Color(0x0a0a0e);
        fog.color.setHex(0x111117);
        fog.density = 0.024;
        break;
      case 'press_loft':
        this.scene.background = new THREE.Color(0x09090d);
        fog.color.setHex(0x0c0c11);
        fog.density = 0.032;
        break;
      case 'rooftop':
        this.scene.background = new THREE.Color(0x0e0e14);
        fog.color.setHex(0x14141c);
        fog.density = 0.018;
        break;
      case 'transit':
        this.scene.background = new THREE.Color(0x09090c);
        fog.color.setHex(0x0c0c10);
        fog.density = 0.032;
        break;
      case 'corporate':
        this.scene.background = new THREE.Color(0x0d0d11);
        fog.color.setHex(0x0d0d12);
        fog.density = 0.024;
        break;
      case 'government':
        this.scene.background = new THREE.Color(0x0b0b0f);
        fog.color.setHex(0x0d0d12);
        fog.density = 0.022;
        break;
      case 'safehouse':
        this.scene.background = new THREE.Color(0x09090b);
        fog.color.setHex(0x0b0b0e);
        fog.density = 0.036;
        break;
      case 'drain_office':
        this.scene.background = new THREE.Color(0x08080b);
        fog.color.setHex(0x0c0c11);
        fog.density = 0.038;
        break;
      case 'archive_vault':
        this.scene.background = new THREE.Color(0x0b0b10);
        fog.color.setHex(0x0f0f15);
        fog.density = 0.028;
        break;
      default:
        this.scene.background = new THREE.Color(0x0a0a0d);
        fog.color.setHex(0x0c0c10);
        fog.density = 0.026;
        break;
    }
  }

  private getGroundHeight(loc: LocationId, x: number, z: number): number {
    const boxes = GROUND_BOXES[loc];
    let h = 0;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
        if (b.y > h) h = b.y;
      }
    }
    return h;
  }

  private collidesAt(loc: LocationId, x: number, z: number, radius = 0.36): boolean {
    const bounds = LOCATIONS[loc].bounds;
    if (x < bounds.minX + radius || x > bounds.maxX - radius) return true;
    if (z < bounds.minZ + radius || z > bounds.maxZ - radius) return true;

    const boxes = LOCATION_COLLIDERS[loc];
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (
        x + radius > b.minX &&
        x - radius < b.maxX &&
        z + radius > b.minZ &&
        z - radius < b.maxZ
      ) {
        if (b.maxY === undefined || this.playerPos.y < b.maxY - 0.1) {
          return true;
        }
      }
    }
    return false;
  }

  private clampCameraPosition(loc: LocationId, ideal: THREE.Vector3, lookAt: THREE.Vector3): THREE.Vector3 {
    const bounds = LOCATIONS[loc].bounds;
    ideal.x = THREE.MathUtils.clamp(ideal.x, bounds.minX + 0.35, bounds.maxX - 0.35);
    ideal.z = THREE.MathUtils.clamp(ideal.z, bounds.minZ + 0.35, bounds.maxZ - 0.35);
    ideal.y = Math.max(ideal.y, this.playerGroundY + 0.65);

    // Gently pull closer if a tall collider sits between target and camera
    const boxes = LOCATION_COLLIDERS[loc];
    for (let t = 0.25; t <= 1.0; t += 0.25) {
      const px = THREE.MathUtils.lerp(lookAt.x, ideal.x, t);
      const pz = THREE.MathUtils.lerp(lookAt.z, ideal.z, t);
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (b.maxY !== undefined && b.maxY <= 1.4) continue;
        if (px > b.minX && px < b.maxX && pz > b.minZ && pz < b.maxZ) {
          const safe = Math.max(0.22, t - 0.22);
          ideal.x = THREE.MathUtils.lerp(lookAt.x, ideal.x, safe);
          ideal.z = THREE.MathUtils.lerp(lookAt.z, ideal.z, safe);
          return ideal;
        }
      }
    }
    return ideal;
  }

  private onResize() {
    if (this.disposed) return;
    const rawW = this.container.clientWidth;
    const rawH = this.container.clientHeight;
    if (rawW <= 0 || rawH <= 0) return;
    const w = Math.max(rawW, 240);
    const h = Math.max(rawH, 160);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    const dpr = this.renderer.getPixelRatio();
    if (this.composer) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(w, h);
    }
    if (this.composerGradeOnly) {
      this.composerGradeOnly.setPixelRatio(dpr);
      this.composerGradeOnly.setSize(w, h);
    }
    if (this.bloomPass) this.bloomPass.resolution.set(w, h);
  }

  private onKeyDown(e: KeyboardEvent) {
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement
    ) {
      return;
    }
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      if (this.mode === 'playing') e.preventDefault();
    }
    this.keys.add(code);

    if (this.mode === 'playing') {
      if (code === 'KeyE' && !e.repeat) {
        this.triggerPrimaryInteract();
      } else if (code === 'Space' && !e.repeat) {
        this.triggerJump();
      } else if (code === 'KeyV' && !e.repeat) {
        this.toggleCameraMode();
      }
    }
  }

  private onKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private onMouseMove(e: MouseEvent) {
    if (this.mode !== 'playing') return;
    if (this.pointerLocked) {
      this.addLookDelta(e.movementX, e.movementY);
    } else if (this.dragLookActive) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.addLookDelta(dx * 1.15, dy * 1.15);
    }
  }

  private onMouseDown(e: MouseEvent) {
    if (this.mode !== 'playing' || this.isCoarsePointer) return;
    if (e.button !== 0) return;
    this.dragLookActive = true;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
  }

  private onMouseUp() {
    this.dragLookActive = false;
  }

  private onPointerLockChange() {
    const locked = document.pointerLockElement === this.renderer.domElement;
    this.pointerLocked = locked;
    this.cb.onPointerLockChange(locked);
  }

  private onWindowBlur() {
    this.keys.clear();
    this.dragLookActive = false;
    this.touch.dusting = false;
    this.touch.focusing = false;
    this.touch.moveX = 0;
    this.touch.moveY = 0;
    if (this.focusActive) {
      this.focusActive = false;
      noirAudio.setFocusActive(false);
      this.cb.onFocusStateChange(false);
    }
  }

  private onVisibilityChange() {
    if (document.hidden) {
      this.onWindowBlur();
      noirAudio.suspend();
      this.stopLoop();
    } else {
      this.resetPerfWindow();
      noirAudio.resume();
      if (!this.suspended && !this.contextLostFlag) this.startLoop();
    }
  }

  private loop(nowMs: number) {
    this.rafId = 0;
    if (this.disposed) return;

    // No frames at all while backgrounded, suspended by the host, or without a GPU context.
    // visibilitychange / setSuspended / webglcontextrestored restart the chain via startLoop().
    if (document.hidden || this.suspended || this.contextLostFlag) {
      return;
    }
    this.rafId = requestAnimationFrame(this.loopBound);

    const rawDt = Math.max(0, (nowMs - this.lastFrameMs) / 1000);
    // Large stalls (resume, GC, shader compile) must never turn into catch-up simulation.
    const dt = Math.min(rawDt, 0.05);
    this.lastFrameMs = nowMs;

    const isModalMode =
      this.mode === 'paused' ||
      this.mode === 'board' ||
      this.mode === 'journal' ||
      this.mode === 'terminal' ||
      this.mode === 'keypad' ||
      this.mode === 'puzzle' ||
      this.mode === 'close_case' ||
      this.mode === 'ending';

    // Throttle static backdrop renders under full-screen modals to save Android battery/heat
    if (isModalMode && !this.modalDirty && nowMs - this.lastModalRenderMs < 250) {
      return;
    }
    if (isModalMode) {
      this.lastModalRenderMs = nowMs;
      this.modalDirty = false;
    } else {
      this.clockTime += dt;
      this.rippleTimeUniform.value = this.clockTime;
    }

    // Fade transitions
    if (this.fadeTarget > this.fadeAlpha) {
      this.fadeAlpha = Math.min(1, this.fadeAlpha + dt * 3.8);
      if (this.fadeAlpha >= 0.99 && this.fadeCallback) {
        const fn = this.fadeCallback;
        this.fadeCallback = null;
        fn();
      }
    } else if (this.fadeTarget < this.fadeAlpha) {
      this.fadeAlpha = Math.max(0, this.fadeAlpha - dt * 3.0);
    }
    this.fadeEl.style.opacity = this.fadeAlpha > 0.005 ? this.fadeAlpha.toFixed(3) : '0';

    // Update world animations & NPC patrols only during active/cinematic modes
    if (!isModalMode) {
      this.updateWorldAnimations(dt);
      this.updateNpcPatrols(dt);
    }

    // Mode-specific camera & player simulation
    if (this.mode === 'title') {
      this.updateTitleCamera(dt);
      this.updatePlayerRigVisuals(dt, 0, false);
    } else if (this.mode === 'prologue') {
      this.updatePrologue(dt);
      this.updatePlayerRigVisuals(dt, 0, false);
    } else if (this.mode === 'dialogue') {
      this.updateDialogueCamera(dt);
      this.updatePlayerRigVisuals(dt, 0, false);
    } else if (this.mode === 'playing') {
      this.updatePlaying(dt, nowMs);
    } else {
      this.updatePlayerRigVisuals(dt, 0, false);
    }

    // Shader uniforms
    if (this.gradePass) {
      this.gradePass.uniforms.uTime.value = this.clockTime;
      this.gradePass.uniforms.uFocus.value = this.focusBlend;
    }
    if (this.gradeOnlyPass) {
      this.gradeOnlyPass.uniforms.uTime.value = this.clockTime;
      this.gradeOnlyPass.uniforms.uFocus.value = this.focusBlend;
    }

    // Adaptive render resolution with hysteresis: needs two consecutive slow windows to step down,
    // six consecutive fast windows (>= ~6 s) to step back up, and backs off permanently-ish for
    // a minute if an upscale was immediately followed by a downscale (prevents oscillation).
    if (
      !this.isSoftwareGl &&
      this.settings.adaptiveQuality &&
      (this.mode === 'playing' || this.mode === 'dialogue') &&
      !this.fadeCallback
    ) {
      if (this.perfWarmupFrames > 0) {
        this.perfWarmupFrames -= 1;
      } else if (rawDt < 0.25) {
        this.frameTimeSum += rawDt;
        this.frameTimeSamples += 1;
        if (this.frameTimeSamples >= 90) {
          const avg = this.frameTimeSum / this.frameTimeSamples;
          this.frameTimeSum = 0;
          this.frameTimeSamples = 0;
          const sinceChange = nowMs - this.perfLastChangeMs;
          if (avg > 0.0265) {
            this.perfBadStreak += 1;
            this.perfGoodStreak = 0;
            if (this.perfBadStreak >= 2 && sinceChange > 2500 && this.adaptiveScale > 0.6) {
              if (nowMs - this.perfLastUpscaleMs < 15000) {
                this.perfUpscaleBlockedUntil = nowMs + 60000;
              }
              const step = avg > 0.04 ? 0.15 : 0.08;
              this.setAdaptiveScale(Math.max(0.6, this.adaptiveScale - step), nowMs);
            }
          } else if (avg < 0.0185) {
            this.perfGoodStreak += 1;
            this.perfBadStreak = 0;
            if (
              this.perfGoodStreak >= 6 &&
              sinceChange > 8000 &&
              nowMs >= this.perfUpscaleBlockedUntil &&
              this.adaptiveScale < 1
            ) {
              this.perfLastUpscaleMs = nowMs;
              this.setAdaptiveScale(Math.min(1, this.adaptiveScale + 0.05), nowMs);
            }
          } else {
            this.perfBadStreak = 0;
            this.perfGoodStreak = 0;
          }
        }
      }
    }

    this.updateSceneMatrices();

    // Render
    if (this.isSoftwareGl) {
      this.scheduleSoftwareDraw();
    } else if (this.settings.quality === 'high' && this.composer) {
      this.composer.render();
    } else if (this.settings.quality === 'medium' && this.composerGradeOnly) {
      this.composerGradeOnly.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private setAdaptiveScale(scale: number, nowMs: number) {
    this.adaptiveScale = scale;
    this.perfLastChangeMs = nowMs;
    this.perfGoodStreak = 0;
    this.perfBadStreak = 0;
    this.perfWarmupFrames = 30;
    const dpr = this.computeTargetPixelRatio(this.settings.quality);
    this.renderer.setPixelRatio(dpr);
    this.onResize();
  }

  private scheduleSoftwareDraw() {
    const gl = this.swGl;
    if (!gl) {
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.swFence) {
      const status = gl.clientWaitSync(this.swFence, 0, 0);
      if (status === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(this.swFence);
      this.swFence = null;
    }
    if (this.swDrawPending) return;
    this.swDrawPending = true;
    this.swTimerId = window.setTimeout(() => {
      this.swDrawPending = false;
      if (this.disposed || this.contextLostFlag || document.hidden) return;
      this.renderer.render(this.scene, this.camera);
      this.swFence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    }, 0);
  }

  private updateTitleCamera(_dt: number) {
    const t = this.clockTime * 0.16;
    const x = Math.sin(t) * 6.8;
    const z = 14.5 + Math.cos(t * 0.7) * 3.8;
    const y = 3.6 + Math.sin(t * 1.1) * 0.9;
    this.camera.position.set(x, y, z);
    this.camera.lookAt(0, 2.2, -10);
    this.world.playerRig.root.visible = false;
  }

  private updatePrologue(dt: number) {
    const beat = PROLOGUE_BEATS[this.prologueIndex];
    if (!beat) return;
    this.prologueTimer += dt;
    const p = THREE.MathUtils.clamp(this.prologueTimer / beat.duration, 0, 1);
    const drift = Math.sin(p * Math.PI) * 1.4;
    this.camera.position.set(
      beat.cameraPos.x + drift * 0.8,
      beat.cameraPos.y - p * 0.35,
      beat.cameraPos.z - p * 1.6
    );
    this.camera.lookAt(beat.lookAt.x, beat.lookAt.y, beat.lookAt.z);
    this.world.playerRig.root.visible = false;

    if (this.prologueTimer >= beat.duration) {
      if (this.prologueIndex + 1 < PROLOGUE_BEATS.length) {
        this.prologueIndex += 1;
        this.prologueTimer = 0;
        this.cb.onPrologueBeat(this.prologueIndex, false);
      } else {
        this.cb.onPrologueBeat(this.prologueIndex, true);
      }
    }
  }

  private updateDialogueCamera(dt: number) {
    this.world.playerRig.root.visible = false;
    const rig = this.world.characterRigs.find(
      (c) => c.def.id === this.activeDialogueCharId && c.def.location === this.currentLocation
    );
    if (!rig) return;

    // Face player gently
    const dx = this.playerPos.x - rig.pos.x;
    const dz = this.playerPos.z - rig.pos.z;
    const targetYaw = Math.atan2(dx, dz);
    rig.yaw = lerpAngle(rig.yaw, targetYaw, Math.min(1, dt * 6));
    rig.group.rotation.y = rig.yaw;

    const dirX = Math.sin(targetYaw);
    const dirZ = Math.cos(targetYaw);
    const sideX = Math.cos(targetYaw);
    const sideZ = -Math.sin(targetYaw);

    this.tmpVecA.set(
      rig.pos.x + dirX * 2.15 + sideX * 0.55,
      rig.pos.y + 1.52,
      rig.pos.z + dirZ * 2.15 + sideZ * 0.55
    );
    this.tmpVecB.set(rig.pos.x, rig.pos.y + 1.48, rig.pos.z);
    this.clampCameraPosition(this.currentLocation, this.tmpVecA, this.tmpVecB);

    if (!this.camInit) {
      this.camCurrentPos.copy(this.tmpVecA);
      this.camCurrentLook.copy(this.tmpVecB);
      this.camInit = true;
    } else {
      this.camCurrentPos.lerp(this.tmpVecA, Math.min(1, dt * 6));
      this.camCurrentLook.lerp(this.tmpVecB, Math.min(1, dt * 8));
    }
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
  }

  private updatePlaying(dt: number, nowMs: number) {
    // 1. Focus mode
    const wantFocus = this.keys.has('KeyQ') || this.touch.focusing;
    if (wantFocus !== this.focusActive) {
      this.focusActive = wantFocus;
      noirAudio.setFocusActive(wantFocus);
      this.cb.onFocusStateChange(wantFocus);
    }
    this.focusBlend = THREE.MathUtils.lerp(
      this.focusBlend,
      this.focusActive ? 1 : 0,
      Math.min(1, dt * 8)
    );

    // 2. Movement inputs (camera-relative XZ)
    let inX = this.touch.moveX;
    let inZ = -this.touch.moveY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ -= 1;

    const len = Math.hypot(inX, inZ);
    if (len > 1) {
      inX /= len;
      inZ /= len;
    }

    const crouching = this.keys.has('KeyC') || this.keys.has('ControlLeft') || this.touch.crouching;
    const running = !crouching && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touch.running);
    const maxSpeed = crouching ? 2.1 : running ? 6.2 : 3.9;

    this.tmpForward.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
    this.tmpRight.set(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));

    const wishX = (this.tmpForward.x * inZ + this.tmpRight.x * inX) * maxSpeed;
    const wishZ = (this.tmpForward.z * inZ + this.tmpRight.z * inX) * maxSpeed;
    const accel = len > 0.05 ? 14 : 11;
    this.playerVelXZ.x = THREE.MathUtils.lerp(this.playerVelXZ.x, wishX, Math.min(1, dt * accel));
    this.playerVelXZ.y = THREE.MathUtils.lerp(this.playerVelXZ.y, wishZ, Math.min(1, dt * accel));

    // Sub-stepped sliding AABB collision resolution. Thin walls and low-frame-rate Android
    // devices must not let a fast player tunnel through a collider between two samples.
    const motionLength = Math.hypot(this.playerVelXZ.x * dt, this.playerVelXZ.y * dt);
    const substeps = Math.max(1, Math.ceil(motionLength / 0.12));
    let stepX = this.playerVelXZ.x * dt / substeps;
    let stepZ = this.playerVelXZ.y * dt / substeps;
    for (let i = 0; i < substeps; i++) {
      const nextX = this.playerPos.x + stepX;
      if (!this.collidesAt(this.currentLocation, nextX, this.playerPos.z)) {
        this.playerPos.x = nextX;
      } else {
        this.playerVelXZ.x = 0;
        stepX = 0;
      }
      const nextZ = this.playerPos.z + stepZ;
      if (!this.collidesAt(this.currentLocation, this.playerPos.x, nextZ)) {
        this.playerPos.z = nextZ;
      } else {
        this.playerVelXZ.y = 0;
        stepZ = 0;
      }
      if (this.playerVelXZ.x === 0 && this.playerVelXZ.y === 0) break;
    }

    // 3. Vertical physics (ground stepping + jump + gravity)
    this.playerGroundY = this.getGroundHeight(this.currentLocation, this.playerPos.x, this.playerPos.z);
    if (!this.grounded) {
      this.playerVelY -= 15.5 * dt;
      this.playerPos.y += this.playerVelY * dt;
      if (this.playerPos.y <= this.playerGroundY) {
        this.playerPos.y = this.playerGroundY;
        if (this.playerVelY < -2.2) noirAudio.playJumpLand(true);
        this.playerVelY = 0;
        this.grounded = true;
      }
    } else {
      this.playerPos.y = THREE.MathUtils.lerp(this.playerPos.y, this.playerGroundY, Math.min(1, dt * 16));
    }

    // 4. Footsteps & bob
    const speed = this.playerVelXZ.length();
    if (this.grounded && speed > 0.35) {
      this.headBob += dt * (running ? 11.8 : crouching ? 5.6 : 8.2);
      this.stepAccum += speed * dt;
      const stride = running ? 1.55 : crouching ? 0.92 : 1.18;
      if (this.stepAccum >= stride) {
        this.stepAccum = 0;
        noirAudio.playFootstep(running);
      }
    }

    this.crouchLerp = THREE.MathUtils.lerp(this.crouchLerp, crouching ? 1 : 0, Math.min(1, dt * 10));
    this.strafeRoll = THREE.MathUtils.lerp(this.strafeRoll, -inX * 0.022, Math.min(1, dt * 8));

    // 5. Update articulated protagonist mesh & dual camera
    this.updatePlayerRigVisuals(dt, speed, crouching);
    this.updateGameplayCamera(dt, speed);

    // 6. Interaction scanning & forensic dusting
    this.scanInteractions(dt, nowMs);
  }

  private updatePlayerRigVisuals(dt: number, speed: number, crouching: boolean) {
    const rig = this.world.playerRig;
    const show = this.mode === 'playing' && this.cameraMode === 'third';
    rig.root.visible = show;
    if (!show) return;

    rig.root.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    // Keep contact shadow anchored to ground during jump
    const shadow = rig.root.children[0];
    if (shadow) {
      shadow.position.y = Math.max(-2.0, this.playerGroundY - this.playerPos.y + 0.025);
      const scale = THREE.MathUtils.clamp(1.0 - (this.playerPos.y - this.playerGroundY) * 0.22, 0.52, 1.0);
      shadow.scale.set(scale, scale, 1);
    }

    // Orient protagonist smoothly toward velocity direction (or camera forward if idle)
    const desiredYaw =
      speed > 0.3
        ? Math.atan2(this.playerVelXZ.x, this.playerVelXZ.y)
        : normalizeAngle(this.playerYaw + Math.PI);
    this.playerRigYaw = lerpAngle(this.playerRigYaw, desiredYaw, Math.min(1, dt * 12));
    rig.root.rotation.y = this.playerRigYaw;

    // Articulated limb swing + crouch compression + breathing
    const stride = this.grounded ? Math.min(1, speed / 4.2) : 0.25;
    const swing = Math.sin(this.headBob) * 0.62 * stride;
    rig.leftLeg.rotation.x = this.grounded ? swing : 0.28;
    rig.rightLeg.rotation.x = this.grounded ? -swing : -0.38;
    rig.leftArm.rotation.x = -swing * 0.72;
    rig.rightArm.rotation.x = swing * 0.72;
    const breathe = Math.sin(this.clockTime * 2.1) * 0.018;
    rig.torso.position.y = 0.85 + breathe - (crouching ? 0.14 : 0);
    rig.body.scale.set(1, 1 - this.crouchLerp * 0.22, 1);
    rig.headGroup.rotation.x = -this.playerPitch * 0.28;
  }

  private updateGameplayCamera(dt: number, speed: number) {
    const eyeHeight = (1.66 - this.crouchLerp * 0.5) + (this.grounded && speed > 0.35 ? Math.sin(this.headBob) * 0.032 : 0);
    const cosP = Math.cos(this.playerPitch);
    const sinP = Math.sin(this.playerPitch);
    const lookDirX = -Math.sin(this.playerYaw) * cosP;
    const lookDirY = sinP;
    const lookDirZ = -Math.cos(this.playerYaw) * cosP;

    if (this.cameraMode === 'first') {
      this.camera.position.set(this.playerPos.x, this.playerPos.y + eyeHeight, this.playerPos.z);
      this.tmpVecA.set(
        this.camera.position.x + lookDirX * 8,
        this.camera.position.y + lookDirY * 8,
        this.camera.position.z + lookDirZ * 8
      );
      this.camera.lookAt(this.tmpVecA);
      this.camera.rotation.z += this.strafeRoll;
      this.camCurrentPos.copy(this.camera.position);
      this.camCurrentLook.copy(this.tmpVecA);
      this.camInit = true;
    } else {
      // Cinematic over-the-shoulder 3rd person chase camera
      const pivotX = this.playerPos.x;
      const pivotY = this.playerPos.y + eyeHeight - 0.12;
      const pivotZ = this.playerPos.z;
      const rightX = Math.cos(this.playerYaw);
      const rightZ = -Math.sin(this.playerYaw);

      const dist = this.focusActive ? 2.5 : 3.25;
      const shoulder = 0.42;

      this.tmpVecB.set(
        pivotX + lookDirX * 6.0 + rightX * shoulder * 0.35,
        pivotY + lookDirY * 4.2,
        pivotZ + lookDirZ * 6.0 + rightZ * shoulder * 0.35
      );
      this.tmpVecA.set(
        pivotX - lookDirX * dist + rightX * shoulder,
        pivotY - lookDirY * (dist * 0.45) + 0.56,
        pivotZ - lookDirZ * dist + rightZ * shoulder
      );
      this.clampCameraPosition(this.currentLocation, this.tmpVecA, this.tmpVecC.set(pivotX, pivotY, pivotZ));

      if (!this.camInit) {
        this.camCurrentPos.copy(this.tmpVecA);
        this.camCurrentLook.copy(this.tmpVecB);
        this.camInit = true;
      } else {
        this.camCurrentPos.lerp(this.tmpVecA, Math.min(1, dt * 11));
        this.camCurrentLook.lerp(this.tmpVecB, Math.min(1, dt * 14));
      }
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
    }

    const baseFov = this.cameraMode === 'first' ? 60 : 56;
    const targetFov = this.focusActive ? baseFov - 9 : baseFov;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 8));
      this.camera.updateProjectionMatrix();
    }
  }

  private scanInteractions(dt: number, nowMs: number) {
    const collected = this.collectedSet;
    const dusted = this.dustedSet;
    const loc = this.currentLocation;

    let best: InteractTarget | null = null;
    let bestScore = Infinity;

    const consider = (
      tx: number,
      ty: number,
      tz: number,
      maxDist: number,
      candidate: Omit<InteractTarget, 'distance'>
    ) => {
      const dx = tx - this.playerPos.x;
      const dy = ty - (this.playerPos.y + 1.1);
      const dz = tz - this.playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d > maxDist || Math.abs(dy) > 2.6) return;
      const fwdX = -Math.sin(this.playerYaw);
      const fwdZ = -Math.cos(this.playerYaw);
      const inv = d > 0.001 ? 1 / d : 0;
      const dot = (dx * fwdX + dz * fwdZ) * inv;
      const score = d - dot * 0.85;
      if (score < bestScore) {
        bestScore = score;
        best = { ...candidate, distance: d };
      }
    };

    // Evidence
    for (const ev of EVIDENCE_LIST) {
      if (ev.location !== loc || collected.has(ev.id)) continue;
      const needsDust = !!ev.dustable && !dusted.has(ev.id);
      consider(ev.position.x, ev.position.y, ev.position.z, 2.75, {
        type: 'evidence',
        id: ev.id,
        label: ev.title,
        sublabel: needsDust ? 'Hold E to dust latent prints' : ev.spotLabel,
        dustable: ev.dustable,
        needsDust,
        locked: !!ev.requiresCode && !this.saveRef?.driveUnlocked,
      });
    }

    // Characters (use live patrol position)
    for (const rig of this.world.characterRigs) {
      if (rig.def.location !== loc) continue;
      consider(rig.pos.x, rig.pos.y + 1.1, rig.pos.z, 3.0, {
        type: 'character',
        id: rig.def.id,
        label: rig.def.name,
        sublabel: rig.def.role,
      });
    }

    // Terminals
    for (const term of TERMINALS) {
      if (term.location !== loc) continue;
      consider(term.position.x, term.position.y + 1.1, term.position.z, 2.9, {
        type: 'terminal',
        id: term.id,
        label: term.title,
        sublabel: term.subtitle,
      });
    }

    // Puzzle panels
    for (const pz of PUZZLE_OBJECTS) {
      if (pz.location !== loc) continue;
      consider(pz.position.x, pz.position.y + 1.1, pz.position.z, 2.9, {
        type: 'puzzle',
        id: pz.id,
        label: pz.label,
        sublabel: this.saveRef?.relaySolved ? 'Relay online — Bulkhead unsealed' : pz.sublabel,
      });
    }

    // Doors & Elevators
    for (const dr of DOORS) {
      if (dr.location !== loc) continue;
      const unlocked = this.isDoorUnlocked(dr, this.saveRef);
      consider(dr.position.x, dr.position.y + 1.1, dr.position.z, 3.1, {
        type: 'door',
        id: dr.id,
        label: dr.label,
        sublabel: unlocked ? (dr.isElevator ? 'Express lift' : 'Enter sector') : dr.lockHint,
        locked: !unlocked,
      });
    }

    this.currentTarget = best;
    const tKey = best
      ? `${(best as InteractTarget).type}:${(best as InteractTarget).id}:${(best as InteractTarget).needsDust ? 1 : 0}:${(best as InteractTarget).locked ? 1 : 0}`
      : '';
    if (tKey !== this.lastTargetKey) {
      this.lastTargetKey = tKey;
      this.cb.onInteractTargetChange(best);
      if (this.dustTargetId && (!best || (best as InteractTarget).id !== this.dustTargetId || !(best as InteractTarget).needsDust)) {
        this.dustTargetId = null;
        this.dustProgress = 0;
        this.touch.dusting = false;
        this.cb.onDustProgress(0, false);
        this.lastDustReported = -1;
      }
    }

    // Hold-to-dust latent fingerprints
    const targetRef = best as InteractTarget | null;
    const wantDust =
      targetRef &&
      targetRef.type === 'evidence' &&
      targetRef.needsDust &&
      (this.keys.has('KeyE') || this.touch.dusting);

    if (wantDust && targetRef) {
      if (this.dustTargetId !== targetRef.id) {
        this.dustTargetId = targetRef.id;
        this.dustProgress = 0;
      }
      this.dustProgress = Math.min(1, this.dustProgress + dt * 0.72);
      this.dustSoundTimer -= dt;
      if (this.dustSoundTimer <= 0) {
        this.dustSoundTimer = 0.28;
        noirAudio.playDustSweep();
      }
      const dustStep = Math.round(this.dustProgress * 40);
      if (dustStep !== this.lastDustReported) {
        this.lastDustReported = dustStep;
        this.cb.onDustProgress(this.dustProgress, true);
      }
      if (this.dustProgress >= 1) {
        this.lastDustReported = -1;
        const doneId = targetRef.id;
        this.dustTargetId = null;
        this.dustProgress = 0;
        this.touch.dusting = false;
        this.cb.onDustProgress(0, false);
        this.lastDustReported = -1;
        noirAudio.playPickup();
        this.cb.onDustComplete(doneId);
      }
    } else if (this.dustTargetId) {
      this.dustTargetId = null;
      this.dustProgress = 0;
      this.lastDustReported = -1;
      this.cb.onDustProgress(0, false);
      this.lastDustReported = -1;
    }

    // Push focus markers throttled at ~30Hz
    if (nowMs - this.lastHudPushMs >= 50) {
      this.lastHudPushMs = nowMs;
      if (this.focusBlend > 0.12) {
        this.updateFocusMarkers(collected);
      } else if (this.lastMarkers.length > 0) {
        this.lastMarkers = [];
        this.tmpFocusMarkers.length = 0;
        this.cb.onFocusMarkersChange([]);
      }
    }
  }

  private updateFocusMarkers(collected: Set<string>) {
    const w = this.container.clientWidth || 1280;
    const h = this.container.clientHeight || 720;
    const loc = this.currentLocation;
    const out: FocusMarker[] = [];

    const project = (
      id: string,
      label: string,
      x: number,
      y: number,
      z: number,
      type: FocusMarker['type']
    ) => {
      const dist = Math.hypot(x - this.playerPos.x, z - this.playerPos.z);
      if (dist > 36) return;
      this.tmpVecA.set(x, y, z).project(this.camera);
      const inFront = this.tmpVecA.z > -1 && this.tmpVecA.z < 1;
      if (!inFront) return;
      const sx = (this.tmpVecA.x * 0.5 + 0.5) * w;
      const sy = (-this.tmpVecA.y * 0.5 + 0.5) * h;
      if (sx < 12 || sx > w - 12 || sy < 12 || sy > h - 12) return;
      out.push({ id, label, x: sx, y: sy, inFront, distance: Math.round(dist * 10) / 10, type });
    };

    for (const ev of EVIDENCE_LIST) {
      if (ev.location !== loc || collected.has(ev.id)) continue;
      project(ev.id, ev.title, ev.position.x, ev.position.y + 0.35, ev.position.z, 'evidence');
    }
    for (const rig of this.world.characterRigs) {
      if (rig.def.location !== loc) continue;
      project(rig.def.id, rig.def.name, rig.pos.x, rig.pos.y + 1.95, rig.pos.z, 'character');
    }
    for (const term of TERMINALS) {
      if (term.location !== loc) continue;
      project(term.id, term.title.split('·')[0].trim(), term.position.x, term.position.y + 1.95, term.position.z, 'terminal');
    }
    for (const pz of PUZZLE_OBJECTS) {
      if (pz.location !== loc) continue;
      project(pz.id, 'Relay Panel', pz.position.x, pz.position.y + 1.85, pz.position.z, 'puzzle');
    }
    for (const dr of DOORS) {
      if (dr.location !== loc) continue;
      project(dr.id, dr.signTitle, dr.position.x, dr.position.y + 2.4, dr.position.z, 'door');
    }

    // Skip React updates when nothing moved on screen
    const prev = this.lastMarkers;
    let same = prev.length === out.length;
    for (let i = 0; same && i < out.length; i++) {
      const a = prev[i];
      const b = out[i];
      same = a.id === b.id && Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1 && a.distance === b.distance;
    }
    if (same) return;
    this.lastMarkers = out;
    this.tmpFocusMarkers.length = 0;
    for (let i = 0; i < out.length; i++) this.tmpFocusMarkers.push(out[i]);
    this.cb.onFocusMarkersChange(out);
  }

  private updateNpcPatrols(dt: number) {
    const loc = this.currentLocation;
    for (const rig of this.world.characterRigs) {
      if (rig.def.location !== loc) continue;
      rig.phase += dt * 1.9;

      const isSpeaking = this.mode === 'dialogue' && this.activeDialogueCharId === rig.def.id;
      const distToPlayer = Math.hypot(rig.pos.x - this.playerPos.x, rig.pos.z - this.playerPos.z);

      let moving = false;
      if (rig.def.patrol && rig.def.patrol.length > 1 && !isSpeaking && distToPlayer > 3.6) {
        const wp = rig.def.patrol[rig.patrolIdx];
        const dx = wp.x - rig.pos.x;
        const dz = wp.z - rig.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.22) {
          rig.waitTimer += dt;
          if (rig.waitTimer > 2.4) {
            rig.waitTimer = 0;
            rig.patrolIdx = (rig.patrolIdx + 1) % rig.def.patrol.length;
          }
        } else {
          moving = true;
          const spd = rig.def.patrolSpeed ?? 0.9;
          rig.pos.x += (dx / d) * spd * dt;
          rig.pos.z += (dz / d) * spd * dt;
          rig.pos.y = wp.y;
          const desiredYaw = Math.atan2(dx, dz);
          rig.yaw = lerpAngle(rig.yaw, desiredYaw, Math.min(1, dt * 6));
        }
      } else if (distToPlayer < 4.4 && !isSpeaking) {
        const desiredYaw = Math.atan2(this.playerPos.x - rig.pos.x, this.playerPos.z - rig.pos.z);
        rig.yaw = lerpAngle(rig.yaw, desiredYaw, Math.min(1, dt * 3.5));
      }

      rig.group.position.copy(rig.pos);
      rig.group.rotation.y = rig.yaw;

      if (moving) {
        const swing = Math.sin(rig.phase * 2.2) * 0.42;
        rig.leftLeg.rotation.x = swing;
        rig.rightLeg.rotation.x = -swing;
        rig.leftArm.rotation.x = -swing * 0.65;
        rig.rightArm.rotation.x = swing * 0.65;
        rig.torso.position.y = 0.85 + Math.abs(Math.sin(rig.phase * 2.2)) * 0.03;
      } else {
        rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, 0, Math.min(1, dt * 6));
        rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, 0, Math.min(1, dt * 6));
        rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, 0, Math.min(1, dt * 6));
        rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, 0, Math.min(1, dt * 6));
        rig.torso.position.y = 0.85 + Math.sin(rig.phase) * 0.015;
        rig.headGroup.rotation.y = Math.sin(rig.phase * 0.45) * (isSpeaking ? 0.06 : 0.14);
      }
    }
  }

  private updateWorldAnimations(dt: number) {
    const t = this.clockTime;

    // Evidence glow ring pulse (single shared material write!)
    const pulseBase = this.focusActive ? 0.56 : 0.2;
    this.world.evidenceGlowMat.opacity = pulseBase + Math.sin(t * 3.1) * 0.08;
    const ringScale = 1 + (this.focusActive ? 0.26 : 0) + Math.sin(t * 2.6) * 0.06;
    for (const rig of this.world.evidenceRigs) {
      if (!rig.group.visible) continue;
      rig.glowRing.scale.set(ringScale, ringScale, 1);
    }

    // Rain streaks centered around player position across all outdoor districts
    if (this.world.rainMesh && this.world.rainMesh.visible && this.world.rainPositions) {
      const rp = this.world.rainPositions;
      const count = Math.min(this.activeRainCount, rp.length / 3);
      const windX = this.currentLocation === 'rooftop' ? -2.8 : this.currentLocation === 'seine_quai' ? -1.9 : -0.8;
      const px = this.playerPos.x;
      const pz = this.playerPos.z;
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        rp[i3] += windX * dt;
        rp[i3 + 1] -= 22.0 * dt;
        if (
          rp[i3 + 1] < -0.5 ||
          Math.abs(rp[i3] - px) > 20 ||
          Math.abs(rp[i3 + 2] - pz) > 22
        ) {
          rp[i3] = px + (Math.random() - 0.5) * 34;
          rp[i3 + 1] = rp[i3 + 1] < -0.5 ? 18 + Math.random() * 4 : Math.random() * 19;
          rp[i3 + 2] = pz + (Math.random() - 0.5) * 38;
        }
        this.tmpPos.set(rp[i3], rp[i3 + 1], rp[i3 + 2]);
        this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
        this.world.rainMesh.setMatrixAt(i, this.tmpMat4);
      }
      this.world.rainMesh.instanceMatrix.needsUpdate = true;
    }

    const loc = this.currentLocation;

    // Rising steam puffs (active zone only)
    for (const p of this.world.steamPuffs) {
      if (p.mesh.parent && !p.mesh.parent.visible) continue;
      p.phase = (p.phase + dt * p.speed) % 1;
      p.mesh.position.set(
        p.baseX + Math.sin(t * 0.7 + p.phase * 4) * 0.22,
        p.baseY + p.phase * 2.8,
        p.baseZ + Math.cos(t * 0.6 + p.phase * 3) * 0.14
      );
      const sc = 0.8 + p.phase * 1.9;
      p.mesh.scale.set(sc, sc, 1);
      (p.mesh.material as THREE.SpriteMaterial).opacity = Math.sin(p.phase * Math.PI) * 0.28;
    }

    // Overhead mag-rail train, autonomous cruiser & surveillance drone (plaza only)
    if (loc === 'plaza') {
      if (this.world.monorailGroup) {
        if (!this.monorailActive) {
          this.monorailTimer -= dt;
          if (this.monorailTimer <= 0) {
            this.monorailActive = true;
            this.monorailX = -46;
            noirAudio.playMonorailPass();
          }
        } else {
          this.monorailX += dt * 19;
          this.world.monorailGroup.position.x = this.monorailX;
          if (this.monorailX > 72) {
            this.monorailActive = false;
            this.monorailTimer = 14 + Math.random() * 8;
          }
        }
      }

      if (this.world.cruiserGroup) {
        this.cruiserZ += dt * 5.2;
        if (this.cruiserZ > 15.2) this.cruiserZ = -15.2;
        this.world.cruiserGroup.position.z = this.cruiserZ;
      }

      if (this.world.droneGroup) {
        this.world.droneGroup.position.x = Math.sin(t * 0.38) * 6.2;
        this.world.droneGroup.position.z = -3.0 + Math.cos(t * 0.29) * 8.5;
        this.world.droneGroup.position.y = 11.4 + Math.sin(t * 1.5) * 0.35;
        this.world.droneGroup.rotation.y = t * 0.6;
      }
    }

    // Underground phantom express subway (transit only)
    if (loc === 'transit' && this.world.subwayTrainGroup) {
      if (!this.subwayActive) {
        this.subwayTimer -= dt;
        if (this.subwayTimer <= 0) {
          this.subwayActive = true;
          this.subwayX = -32;
          noirAudio.playMonorailPass();
        }
      } else {
        this.subwayX += dt * 21;
        this.world.subwayTrainGroup.position.x = this.subwayX;
        if (this.subwayX > 48) {
          this.subwayActive = false;
          this.subwayTimer = 13 + Math.random() * 6;
        }
      }
    }

    // Corporate tape reels & pulsing server dots (corporate only)
    if (loc === 'corporate') {
      for (let i = 0; i < this.world.tapeReels.length; i++) {
        this.world.tapeReels[i].rotation.x += dt * (i % 2 === 0 ? 1.4 : -1.2);
      }
      for (let i = 0; i < this.world.serverDots.length; i++) {
        const m = this.world.serverDots[i].material as THREE.MeshBasicMaterial;
        const lit = Math.sin(t * 3.8 + i * 1.7) > 0.1;
        m.color.setHex(lit ? 0xf6f6f0 : 0x45454e);
      }
    }

    // Subtle fluorescent flicker (visible lights only)
    for (const fl of this.world.flickerLights) {
      if (fl.parent && !fl.parent.visible) continue;
      const f = Math.sin(t * 23) * Math.sin(t * 7.3);
      fl.intensity = f > 0.86 ? 2 : 10;
    }

    // Rooftop radar dish & HVAC turbines (rooftop only)
    if (loc === 'rooftop') {
      if (this.world.radarDish) {
        this.world.radarDish.rotation.y += dt * 0.85;
      }
      for (let i = 0; i < this.world.turbineFans.length; i++) {
        this.world.turbineFans[i].rotation.y += dt * (3.6 + i * 0.6);
      }
    }

    // Dedicated warning beacons only (never shared with matGlowWhite)
    const beaconOn = Math.sin(t * 2.4) > 0;
    if (this.lastBeaconOn !== beaconOn) {
      this.lastBeaconOn = beaconOn;
      this.world.beaconMat.color.setHex(beaconOn ? 0xf8f8f4 : 0x52525c);
    }

    // District-scoped ambient animations (zero CPU cost for inactive districts)
    const exp = this.world.cityExpansion;

    for (let g = 0; g < exp.trafficGroups.length; g++) {
      const tg = exp.trafficGroups[g];
      if (tg.location !== loc) continue;
      const n = tg.mesh.count;
      const span2 = tg.span * 2;
      for (let i = 0; i < n; i++) {
        let along = (tg.axis === 'x' ? tg.baseX[i] : tg.baseZ[i]) + tg.speeds[i] * tg.dirs[i] * t;
        along = ((((along + tg.span) % span2) + span2) % span2) - tg.span;
        const x = tg.axis === 'x' ? along : tg.baseX[i];
        const z = tg.axis === 'x' ? tg.baseZ[i] : along;
        const sx = tg.axis === 'x' ? tg.lenScale[i] : 1.3;
        const sz = tg.axis === 'x' ? 1.3 : tg.lenScale[i];

        this.tmpPos.set(x, tg.baseY[i], z);
        this.tmpScale.set(sx, 1, sz);
        this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
        tg.mesh.setMatrixAt(i, this.tmpMat4);

        const lx = tg.axis === 'x' ? x + tg.dirs[i] * (sx * 0.55) : x;
        const lz = tg.axis === 'x' ? z : z + tg.dirs[i] * (sz * 0.55);
        this.tmpPos.set(lx, tg.baseY[i] + 0.02, lz);
        this.tmpScale.set(tg.axis === 'x' ? 0.45 : 1.05, 1, tg.axis === 'x' ? 1.05 : 0.45);
        this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
        tg.headlightMesh.setMatrixAt(i, this.tmpMat4);
      }
      tg.mesh.instanceMatrix.needsUpdate = true;
      tg.headlightMesh.instanceMatrix.needsUpdate = true;
    }
    this.tmpScale.set(1, 1, 1);

    for (let g = 0; g < exp.pedestrianGroups.length; g++) {
      const pg = exp.pedestrianGroups[g];
      if (pg.location !== loc) continue;
      const n = pg.mesh.count;
      const span2 = pg.span * 2;
      for (let i = 0; i < n; i++) {
        let z = pg.baseZ[i] + pg.speeds[i] * pg.dirs[i] * t;
        z = ((((z + pg.span) % span2) + span2) % span2) - pg.span;
        const bob = Math.abs(Math.sin(t * 4.2 + pg.phase[i])) * 0.05;
        this.tmpPos.set(pg.baseX[i], pg.baseY[i] + bob, z);
        this.tmpScale.set(1, 1, 1);
        this.tmpMat4.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
        pg.mesh.setMatrixAt(i, this.tmpMat4);
      }
      pg.mesh.instanceMatrix.needsUpdate = true;
    }

    for (let d = 0; d < exp.displays.length; d++) {
      const dp = exp.displays[d];
      if (dp.location !== loc) continue;
      if (dp.scrollSpeed > 0) {
        dp.tex.offset.x = (dp.tex.offset.x + dp.scrollSpeed * dt) % 1;
      }
      dp.mat.opacity = dp.baseOpacity + Math.sin(t * dp.pulseSpeed + d) * 0.06;
    }

    if (loc === 'seine_quai') {
      for (let b = 0; b < exp.barges.length; b++) {
        const bg = exp.barges[b];
        const span2 = bg.span * 2;
        bg.group.position.x = ((((bg.group.position.x + bg.speed * bg.dir * dt + bg.span) % span2) + span2) % span2) - bg.span;
        bg.group.position.z = bg.baseZ + Math.sin(t * 0.4 + b) * 0.25;
      }
    }
  }

  public dispose() {
    this.disposed = true;
    this.stopLoop();
    this.fadeCallback = null;
    if (this.swTimerId) clearTimeout(this.swTimerId);
    if (this.swFence && this.swGl) {
      this.swGl.deleteSync(this.swFence);
      this.swFence = null;
    }

    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    window.removeEventListener('mousemove', this.handleMouseMoveBound);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChangeBound);
    this.renderer.domElement.removeEventListener('mousedown', this.handleMouseDownBound);
    window.removeEventListener('mouseup', this.handleMouseUpBound);
    window.removeEventListener('blur', this.handleBlurBound);
    document.removeEventListener('visibilitychange', this.handleVisibilityBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);

    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) {
        obj.dispose();
      }
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
        if (obj.geometry) geometries.add(obj.geometry);
        const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
        ms.forEach((m) => m && materials.add(m));
      } else if (obj instanceof THREE.Sprite && obj.material) {
        materials.add(obj.material);
      }
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());

    this.textures.dispose();
    this.extraTextures.forEach((t) => t.dispose());
    for (const dp of this.world.cityExpansion.displays) {
      dp.tex.dispose();
    }
    this.envRT?.dispose();
    this.scene.environment = null;
    this.composer?.dispose();
    this.composerGradeOnly?.dispose();
    this.renderer.dispose();
    // Explicitly hand the GPU context back (WebViews keep a small fixed number of live contexts).
    try {
      this.renderer.forceContextLoss();
    } catch {
      // ignore
    }
    this.renderer.domElement.parentNode?.removeChild(this.renderer.domElement);
    this.fadeEl.parentNode?.removeChild(this.fadeEl);
  }
}
