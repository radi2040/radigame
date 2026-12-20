import * as THREE from 'three';
import { TexturePack } from './textures';
import { applyRainRippleShader } from './noirShaders';
import type { BuildMaterials, SignFactory, SteamPuff } from './worldBuilders';
import type { LocationId } from './types';

export interface TrafficInstanceGroup {
  location: LocationId;
  mesh: THREE.InstancedMesh;
  headlightMesh: THREE.InstancedMesh;
  maxCount: number;
  baseX: Float32Array;
  baseY: Float32Array;
  baseZ: Float32Array;
  speeds: Float32Array;
  dirs: Float32Array; // 1 or -1
  axis: 'x' | 'z';
  span: number;
  lenScale: Float32Array;
}

export interface PedestrianInstanceGroup {
  location: LocationId;
  mesh: THREE.InstancedMesh;
  maxCount: number;
  baseX: Float32Array;
  baseY: Float32Array;
  baseZ: Float32Array;
  speeds: Float32Array;
  dirs: Float32Array;
  phase: Float32Array;
  span: number;
}

export interface AnimatedDisplay {
  location: LocationId;
  mat: THREE.MeshBasicMaterial;
  tex: THREE.CanvasTexture;
  scrollSpeed: number;
  pulseSpeed: number;
  baseOpacity: number;
}

export interface RiverBarge {
  group: THREE.Group;
  speed: number;
  span: number;
  dir: number;
  baseZ: number;
}

export interface CityExpansionRefs {
  trafficGroups: TrafficInstanceGroup[];
  pedestrianGroups: PedestrianInstanceGroup[];
  displays: AnimatedDisplay[];
  barges: RiverBarge[];
  skylineCount: number;
}

function makeScrollingDisplayTexture(
  headline: string,
  subline: string,
  inverted = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  const bg = inverted ? '#f2f2ee' : '#08080a';
  const fg = inverted ? '#0a0a0c' : '#f4f4f0';
  const sub = inverted ? '#2c2c32' : '#bcbcb6';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle horizontal scanlines for crisp monochrome noir screen feel
  ctx.fillStyle = inverted ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)';
  for (let y = 0; y < canvas.height; y += 6) {
    ctx.fillRect(0, y, canvas.width, 2);
  }

  ctx.strokeStyle = fg;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.fillStyle = fg;
  ctx.font = '700 44px "Inter", "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(headline, canvas.width / 2, 78);

  ctx.fillStyle = sub;
  ctx.font = '600 22px "Inter", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(subline, canvas.width / 2, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Deterministic pseudo-random helper so city skylines are consistent across reloads.
 */
function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Builds a dense distant Paris 2054 brutalist skyline ring in just 2 draw calls
 * (monolith silhouettes + luminous horizontal window ribbons) via InstancedMesh.
 */
export function buildInstancedSkylineRing(
  parent: THREE.Group,
  options: {
    innerRadius: number;
    outerRadius: number;
    count: number;
    minH: number;
    maxH: number;
    baseY: number;
    seed: number;
    includeSpire?: boolean;
  }
): number {
  const { innerRadius, outerRadius, count, minH, maxH, baseY, seed, includeSpire } = options;
  const rand = seededRand(seed);

  const towerGeo = new THREE.BoxGeometry(1, 1, 1);
  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x16161c,
    roughness: 0.78,
    metalness: 0.25,
  });
  const towers = new THREE.InstancedMesh(towerGeo, towerMat, count);
  towers.castShadow = false;
  towers.receiveShadow = false;

  // Lit window bands on a subset of towers (single draw call)
  const ribbonCount = Math.floor(count * 1.4);
  const ribbonGeo = new THREE.BoxGeometry(1, 0.35, 1);
  const ribbonMat = new THREE.MeshBasicMaterial({ color: 0xe6e6e0 });
  const ribbons = new THREE.InstancedMesh(ribbonGeo, ribbonMat, ribbonCount);
  ribbons.castShadow = false;
  ribbons.receiveShadow = false;

  const dummy = new THREE.Object3D();
  let rIdx = 0;

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.22;
    const dist = innerRadius + rand() * (outerRadius - innerRadius);
    const w = 4.5 + rand() * 8.5;
    const d = 4.5 + rand() * 8.5;
    const h = minH + rand() * (maxH - minH);
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;

    dummy.position.set(x, baseY + h * 0.5, z);
    dummy.rotation.set(0, rand() * 0.35, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    towers.setMatrixAt(i, dummy.matrix);

    // 1–2 subtle high-contrast illuminated cornice/window bands
    if (rIdx < ribbonCount && rand() > 0.22) {
      const bandY = baseY + h * (0.45 + rand() * 0.45);
      dummy.position.set(x, bandY, z);
      dummy.scale.set(w + 0.14, 0.38 + rand() * 0.35, d + 0.14);
      dummy.updateMatrix();
      ribbons.setMatrixAt(rIdx++, dummy.matrix);
    }
    if (rIdx < ribbonCount && rand() > 0.65) {
      const bandY = baseY + h * (0.18 + rand() * 0.25);
      dummy.position.set(x, bandY, z);
      dummy.scale.set(w + 0.14, 0.28, d + 0.14);
      dummy.updateMatrix();
      ribbons.setMatrixAt(rIdx++, dummy.matrix);
    }
  }

  towers.instanceMatrix.needsUpdate = true;
  towers.computeBoundingSphere();
  ribbons.count = rIdx;
  ribbons.instanceMatrix.needsUpdate = true;
  ribbons.computeBoundingSphere();

  parent.add(towers);
  parent.add(ribbons);

  // Distant Zenith Spire needle silhouette for geographic continuity across Paris
  if (includeSpire) {
    const spire = new THREE.Group();
    spire.position.set(-14, baseY, -outerRadius * 0.78);
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 4.6, 86, 6),
      new THREE.MeshBasicMaterial({ color: 0x101014 })
    );
    body.position.y = 43;
    spire.add(body);
    const needle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.45, 24, 6),
      new THREE.MeshBasicMaterial({ color: 0x1a1a20 })
    );
    needle.position.y = 98;
    spire.add(needle);
    const apex = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    apex.position.y = 110;
    spire.add(apex);
    parent.add(spire);
  }

  return count;
}

function buildTrafficLayer(
  parent: THREE.Group,
  location: LocationId,
  options: {
    count: number;
    axis: 'x' | 'z';
    span: number;
    laneOffsets: number[];
    y: number;
    seed: number;
    minSpeed?: number;
    maxSpeed?: number;
  }
): TrafficInstanceGroup {
  const { count, axis, span, laneOffsets, y, seed, minSpeed = 7.5, maxSpeed = 16.5 } = options;
  const rand = seededRand(seed);

  const carGeo = new THREE.BoxGeometry(1, 0.7, 1);
  const carMat = new THREE.MeshStandardMaterial({
    color: 0x1e1e26,
    roughness: 0.32,
    metalness: 0.85,
  });
  const mesh = new THREE.InstancedMesh(carGeo, carMat, count);
  mesh.frustumCulled = false;

  const lightGeo = new THREE.BoxGeometry(1, 0.22, 1);
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const headlightMesh = new THREE.InstancedMesh(lightGeo, lightMat, count);
  headlightMesh.frustumCulled = false;

  const baseX = new Float32Array(count);
  const baseY = new Float32Array(count);
  const baseZ = new Float32Array(count);
  const speeds = new Float32Array(count);
  const dirs = new Float32Array(count);
  const lenScale = new Float32Array(count);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const laneIdx = i % laneOffsets.length;
    const lanePos = laneOffsets[laneIdx];
    const dir = laneIdx % 2 === 0 ? 1 : -1;
    const along = (rand() * 2 - 1) * span;
    if (axis === 'x') {
      baseX[i] = along;
      baseZ[i] = lanePos;
    } else {
      baseX[i] = lanePos;
      baseZ[i] = along;
    }
    baseY[i] = y + (rand() - 0.5) * 0.2;
    speeds[i] = minSpeed + rand() * (maxSpeed - minSpeed);
    dirs[i] = dir;
    lenScale[i] = 2.8 + rand() * 1.4;

    const sx = axis === 'x' ? lenScale[i] : 1.3;
    const sz = axis === 'x' ? 1.3 : lenScale[i];
    dummy.position.set(baseX[i], baseY[i], baseZ[i]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(sx, 1, sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);

    const lx = axis === 'x' ? baseX[i] + dir * (sx * 0.55) : baseX[i];
    const lz = axis === 'x' ? baseZ[i] : baseZ[i] + dir * (sz * 0.55);
    dummy.position.set(lx, baseY[i] + 0.02, lz);
    dummy.scale.set(axis === 'x' ? 0.45 : 1.05, 1, axis === 'x' ? 1.05 : 0.45);
    dummy.updateMatrix();
    headlightMesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  headlightMesh.instanceMatrix.needsUpdate = true;

  parent.add(mesh);
  parent.add(headlightMesh);

  return {
    location,
    mesh,
    headlightMesh,
    maxCount: count,
    baseX,
    baseY,
    baseZ,
    speeds,
    dirs,
    axis,
    span,
    lenScale,
  };
}

function buildPedestrianLayer(
  parent: THREE.Group,
  location: LocationId,
  options: {
    count: number;
    sideX: number[];
    zSpan: number;
    y: number;
    seed: number;
  }
): PedestrianInstanceGroup {
  const { count, sideX, zSpan, y, seed } = options;
  const rand = seededRand(seed);

  // Clean stylized silhouette capsule (zero interference with playable investigation area)
  const pedGeo = new THREE.CapsuleGeometry(0.18, 1.15, 3, 6);
  const pedMat = new THREE.MeshStandardMaterial({
    color: 0x2a2a32,
    roughness: 0.72,
    metalness: 0.12,
  });
  const mesh = new THREE.InstancedMesh(pedGeo, pedMat, count);
  mesh.frustumCulled = false;

  const baseX = new Float32Array(count);
  const baseY = new Float32Array(count);
  const baseZ = new Float32Array(count);
  const speeds = new Float32Array(count);
  const dirs = new Float32Array(count);
  const phase = new Float32Array(count);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    baseX[i] = sideX[i % sideX.length] + (rand() - 0.5) * 0.45;
    baseY[i] = y + 0.76;
    baseZ[i] = (rand() * 2 - 1) * zSpan;
    speeds[i] = 1.05 + rand() * 0.75;
    dirs[i] = i % 2 === 0 ? 1 : -1;
    phase[i] = rand() * Math.PI * 2;
    dummy.position.set(baseX[i], baseY[i], baseZ[i]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;

  parent.add(mesh);

  return {
    location,
    mesh,
    maxCount: count,
    baseX,
    baseY,
    baseZ,
    speeds,
    dirs,
    phase,
    span: zSpan,
  };
}

function addAnimatedDisplay(
  parent: THREE.Group,
  location: LocationId,
  displays: AnimatedDisplay[],
  mats: BuildMaterials,
  opts: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    w: number;
    h: number;
    headline: string;
    subline: string;
    inverted?: boolean;
    scrollSpeed?: number;
    pulseSpeed?: number;
    groundedPosts?: boolean;
  }
) {
  const tex = makeScrollingDisplayTexture(opts.headline, opts.subline, !!opts.inverted);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.94,
  });
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(opts.w + 0.28, opts.h + 0.28, 0.22),
    mats.matBlackMetal
  );
  backing.position.set(opts.x, opts.y, opts.z);
  backing.rotation.y = opts.rotY;
  parent.add(backing);

  if (opts.groundedPosts) {
    const postH = Math.max(0.4, opts.y - opts.h / 2);
    const postGeo = new THREE.BoxGeometry(0.18, postH, 0.18);
    const postOffset = opts.w * 0.34;
    for (const px of [-postOffset, postOffset]) {
      const post = new THREE.Mesh(postGeo, mats.matBlackMetal);
      post.position.set(px, -opts.h / 2 - postH / 2, 0);
      backing.add(post);
    }
  }

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(opts.w, opts.h), mat);
  screen.position.set(0, 0, 0.13);
  backing.add(screen);

  displays.push({
    location,
    mat,
    tex,
    scrollSpeed: opts.scrollSpeed ?? 0,
    pulseSpeed: opts.pulseSpeed ?? 1.4,
    baseOpacity: 0.92,
  });
}

function makeSteamPuff(
  parent: THREE.Group,
  steamTex: THREE.CanvasTexture,
  steamPuffs: SteamPuff[],
  x: number,
  y: number,
  z: number,
  scale: number,
  speed: number,
  phase: number
) {
  const spMat = new THREE.SpriteMaterial({
    map: steamTex,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    color: 0xe6e6e2,
  });
  const sprite = new THREE.Sprite(spMat);
  sprite.position.set(x, y, z);
  sprite.scale.set(scale, scale, 1);
  parent.add(sprite);
  steamPuffs.push({ mesh: sprite, baseX: x, baseY: y, baseZ: z, phase, speed });
}

export function buildAllCityExpansions(
  locationGroups: Record<LocationId, THREE.Group>,
  textures: TexturePack,
  mats: BuildMaterials,
  makeSign: SignFactory,
  rippleTimeUniform: { value: number },
  isSoftwareGl: boolean,
  secondaryLights: THREE.Light[],
  beaconMeshes: THREE.Mesh[],
  beaconMat: THREE.MeshBasicMaterial,
  flickerLights: THREE.PointLight[],
  steamPuffs: SteamPuff[]
): CityExpansionRefs {
  const trafficGroups: TrafficInstanceGroup[] = [];
  const pedestrianGroups: PedestrianInstanceGroup[] = [];
  const displays: AnimatedDisplay[] = [];
  const barges: RiverBarge[] = [];
  let skylineCount = 0;

  // Upgrade existing PLAZA & ROOFTOP skylines with dense InstancedMesh city rings
  skylineCount += buildInstancedSkylineRing(locationGroups.plaza, {
    innerRadius: 34,
    outerRadius: 92,
    count: 64,
    minH: 22,
    maxH: 76,
    baseY: -0.5,
    seed: 20541,
    includeSpire: false,
  });
  skylineCount += buildInstancedSkylineRing(locationGroups.rooftop, {
    innerRadius: 28,
    outerRadius: 100,
    count: 72,
    minH: 14,
    maxH: 76,
    baseY: -46,
    seed: 20542,
    includeSpire: false,
  });

  // Grounded stone portal arches behind open-street transition doors (eliminates freestanding frames)
  const addPortalArch = (parent: THREE.Group, x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    for (const sx of [-1.45, 1.45]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.4, 0.75), mats.matDarkSlate);
      pier.position.set(sx, 2.2, 0);
      g.add(pier);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.75, 0.85), mats.matBlackMetal);
    lintel.position.set(0, 4.35, 0);
    g.add(lintel);
    const backPlate = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.9, 0.35), mats.matBlackMetal);
    backPlate.position.set(0, 1.95, -0.2);
    g.add(backPlate);
    parent.add(g);
  };
  addPortalArch(locationGroups.plaza, 0, 18.2, Math.PI);
  addPortalArch(locationGroups.boulevard, 0, -25.5, 0);
  addPortalArch(locationGroups.boulevard, 0, 25.5, Math.PI);
  addPortalArch(locationGroups.seine_quai, 0, -21.6, 0);
  addPortalArch(locationGroups.seine_quai, 0, 21.6, Math.PI);
  addPortalArch(locationGroups.seine_quai, 13.8, -14.2, -Math.PI / 2);
  addPortalArch(locationGroups.industrial_yard, 0, -18.0, 0);
  addPortalArch(locationGroups.industrial_yard, 13.0, 2.0, -Math.PI / 2);

  // Distant aerial traffic ribbons over Plaza & Rooftop
  trafficGroups.push(
    buildTrafficLayer(locationGroups.plaza, 'plaza', {
      count: 10,
      axis: 'x',
      span: 52,
      laneOffsets: [-28, -32, 26, 30],
      y: 22,
      seed: 101,
      minSpeed: 10,
      maxSpeed: 20,
    })
  );
  trafficGroups.push(
    buildTrafficLayer(locationGroups.rooftop, 'rooftop', {
      count: 14,
      axis: 'x',
      span: 66,
      laneOffsets: [-24, -30, 22, 28],
      y: 6,
      seed: 102,
      minSpeed: 12,
      maxSpeed: 24,
    })
  );

  // ======================== BOULEVARD SAINT-MÉRIDIEN (LARGE EXTERIOR) ========================
  const blvd = locationGroups.boulevard;
  const blvdRoadMat = new THREE.MeshPhysicalMaterial({
    map: textures.cobbleMap,
    roughnessMap: textures.cobbleRough,
    bumpMap: textures.cobbleBump,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.10,
    envMapIntensity: 0.55,
  });
  if (!isSoftwareGl) {
    applyRainRippleShader(blvdRoadMat, rippleTimeUniform);
  }
  const blvdRoad = new THREE.Mesh(new THREE.PlaneGeometry(34, 62), blvdRoadMat);
  blvdRoad.rotation.x = -Math.PI / 2;
  blvdRoad.receiveShadow = true;
  blvd.add(blvdRoad);

  // Sidewalks flanking Boulevard (matches GROUND_BOXES)
  const swMat = new THREE.MeshStandardMaterial({
    map: textures.concreteMap,
    roughness: 0.46,
    metalness: 0.16,
  });
  for (const sx of [-9.9, 9.9]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 54), swMat);
    sw.position.set(sx, 0.08, 0);
    sw.receiveShadow = true;
    blvd.add(sw);
    // Luminous curb reflector strip
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 52), mats.matGlowWhite);
    curb.position.set(sx > 0 ? 6.55 : -6.55, 0.18, 0);
    blvd.add(curb);
  }

  // Twin recessed tram rails down center of Boulevard
  for (const rx of [-1.1, 1.1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 52), mats.matSilver);
    rail.position.set(rx, 0.02, 0);
    blvd.add(rail);
  }

  // Haussmann-Brutalist arcade colonnade facades lining both sides
  const blvdFacadeMat = new THREE.MeshStandardMaterial({
    map: textures.facadeMap,
    roughness: 0.54,
    metalness: 0.18,
  });
  const blvdBrutMat = new THREE.MeshStandardMaterial({
    map: textures.brutalistMap,
    roughness: 0.62,
    metalness: 0.24,
  });
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 24, 58), side < 0 ? blvdFacadeMat : blvdBrutMat);
    wall.position.set(side * 14.0, 12, 0);
    blvd.add(wall);
    // Arcade canopy overhang
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.28, 52), mats.matBlackMetal);
    canopy.position.set(side * 10.6, 4.1, 0);
    blvd.add(canopy);
    // Subtle lit cornice strip under arcade
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 48), mats.matGlowWhite);
    strip.position.set(side * 9.5, 3.92, 0);
    blvd.add(strip);
  }

  // Backing jamb connecting west arcade wall (-11.9) to press_loft doorway (-11.4, z = -6.0)
  const pressJamb = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.75, 1.92), mats.matBlackMetal);
  pressJamb.position.set(-11.68, 1.52, -6.0);
  blvd.add(pressJamb);

  // Instanced arcade columns (1 draw call for both sides!)
  const colGeo = new THREE.BoxGeometry(0.42, 4.1, 0.42);
  const colInst = new THREE.InstancedMesh(colGeo, mats.matDarkSlate, 22);
  const dummy = new THREE.Object3D();
  let cIdx = 0;
  for (let z = -22; z <= 22; z += 4.4) {
    for (const side of [-1, 1]) {
      if (cIdx < 22) {
        dummy.position.set(side * 9.45, 2.05, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        colInst.setMatrixAt(cIdx++, dummy.matrix);
      }
    }
  }
  colInst.count = cIdx;
  colInst.instanceMatrix.needsUpdate = true;
  colInst.computeBoundingSphere();
  blvd.add(colInst);

  // Instanced boulevard streetlamps, bracket arms & warm-white globes (3 draw calls)
  const lampPostGeo = new THREE.CylinderGeometry(0.08, 0.12, 5.2, 8);
  const lampPosts = new THREE.InstancedMesh(lampPostGeo, mats.matBlackMetal, 12);
  const lampArmGeo = new THREE.BoxGeometry(0.68, 0.09, 0.12);
  const lampArms = new THREE.InstancedMesh(lampArmGeo, mats.matBlackMetal, 12);
  const lampBulbGeo = new THREE.BoxGeometry(0.65, 0.16, 0.28);
  const lampBulbs = new THREE.InstancedMesh(lampBulbGeo, mats.matGlowWhite, 12);
  let lIdx = 0;
  for (const lz of [-20, -12, -4, 4, 12, 20]) {
    for (const side of [-1, 1]) {
      dummy.position.set(side * 6.8, 2.6, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      lampPosts.setMatrixAt(lIdx, dummy.matrix);

      dummy.position.set(side * 6.5, 5.15, lz);
      dummy.updateMatrix();
      lampArms.setMatrixAt(lIdx, dummy.matrix);

      dummy.position.set(side * 6.2, 5.15, lz);
      dummy.updateMatrix();
      lampBulbs.setMatrixAt(lIdx, dummy.matrix);
      lIdx++;
    }
  }
  lampPosts.instanceMatrix.needsUpdate = true;
  lampPosts.computeBoundingSphere();
  lampArms.instanceMatrix.needsUpdate = true;
  lampArms.computeBoundingSphere();
  lampBulbs.instanceMatrix.needsUpdate = true;
  lampBulbs.computeBoundingSphere();
  blvd.add(lampPosts);
  blvd.add(lampArms);
  blvd.add(lampBulbs);

  // Key street point lights (keep few for Android performance; mark secondary so low preset drops them)
  for (const [lx, lz] of [
    [0, -16],
    [0, 0],
    [0, 16],
  ]) {
    const pl = new THREE.PointLight(0xf2f2ec, 14, 22, 1.8);
    pl.position.set(lx, 6.2, lz);
    blvd.add(pl);
    if (lz === 0) secondaryLights.push(pl);
  }

  // Elevated Pedestrian Skybridge spanning across Boulevard at z = 3.9
  const skybridge = new THREE.Group();
  skybridge.position.set(0, 0, 3.9);
  for (const side of [-1, 1]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 7.6, 0.95), mats.matDarkSlate);
    pylon.position.set(side * 8.1, 3.8, 0);
    skybridge.add(pylon);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.55, 2.8), mats.matBlackMetal);
  deck.position.set(0, 6.8, 0);
  skybridge.add(deck);
  const railMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8dce0,
    transparent: true,
    opacity: 0.28,
    roughness: 0.14,
    depthWrite: false,
  });
  for (const rz of [-1.3, 1.3]) {
    const glass = new THREE.Mesh(new THREE.BoxGeometry(16.6, 1.25, 0.08), railMat);
    glass.position.set(0, 7.65, rz);
    skybridge.add(glass);
  }
  const bridgeGlow = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.08, 0.12), mats.matGlowWhite);
  bridgeGlow.position.set(0, 6.48, -1.36);
  skybridge.add(bridgeGlow);
  blvd.add(skybridge);

  // Shuttered Newsstand Kiosk (press_wire sits on shelf at -7.4, 0.94, -14.2)
  const stand = new THREE.Group();
  stand.position.set(-7.4, 0.16, -14.2);
  const sBase = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.8, 1.9), mats.matDarkSlate);
  sBase.position.y = 0.4;
  stand.add(sBase);
  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 2.2), mats.matBlackMetal);
  sRoof.position.y = 2.35;
  stand.add(sRoof);
  for (const px of [-0.75, 0.75]) {
    for (const pz of [-0.85, 0.85]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.6, 0.08), mats.matBlackMetal);
      p.position.set(px, 1.55, pz);
      stand.add(p);
    }
  }
  const sSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 0.42),
    new THREE.MeshBasicMaterial({ map: makeSign('PRESSE LIBRE', 'KIOSK 04', true) })
  );
  sSign.position.set(0.96, 2.15, 0);
  sSign.rotation.y = Math.PI / 2;
  stand.add(sSign);
  blvd.add(stand);

  // East Boulevard Bench (tram_receipt rests at 7.4, 0.54, 8.6)
  const eBench = new THREE.Group();
  eBench.position.set(7.4, 0.16, 8.6);
  const ebSeat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.07, 2.0), mats.matDarkSlate);
  ebSeat.position.y = 0.34;
  eBench.add(ebSeat);
  const ebBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 2.0), mats.matBlackMetal);
  ebBack.position.set(0.3, 0.6, 0);
  eBench.add(ebBack);
  for (const lz of [-0.78, 0.78]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.08), mats.matBlackMetal);
    leg.position.set(0, 0.17, lz);
    eBench.add(leg);
  }
  blvd.add(eBench);

  // Planter plinths near north entrance
  for (const px of [-3.8, 3.8]) {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.85), mats.matDarkSlate);
    planter.position.set(px, 0.32, -18.0);
    blvd.add(planter);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.2, 6), mats.matBlackMetal);
    trunk.position.set(px, 1.65, -18.0);
    blvd.add(trunk);
    const canopyBall = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 0), new THREE.MeshStandardMaterial({ color: 0x202026, roughness: 0.9 }));
    canopyBall.position.set(px, 2.95, -18.0);
    blvd.add(canopyBall);
  }

  // Animated Monochrome Billboards & Street Signage
  addAnimatedDisplay(blvd, 'boulevard', displays, mats, {
    x: 11.7,
    y: 7.4,
    z: -12.0,
    rotY: -Math.PI / 2,
    w: 6.4,
    h: 2.4,
    headline: 'MERIDIAN HALDEN',
    subline: 'CLARITY THROUGH ORDER · 2054',
    inverted: false,
    pulseSpeed: 1.1,
  });
  addAnimatedDisplay(blvd, 'boulevard', displays, mats, {
    x: -11.7,
    y: 7.6,
    z: 10.5,
    rotY: Math.PI / 2,
    w: 6.2,
    h: 2.3,
    headline: 'CURFEW · 23:00',
    subline: 'PONT DE L’ÉCLIPSE OPEN TO ESCORTS',
    inverted: true,
    scrollSpeed: 0.035,
    pulseSpeed: 1.8,
  });

  // Instanced Skyline, Aerial Traffic & Strolling Distant Pedestrians
  skylineCount += buildInstancedSkylineRing(blvd, {
    innerRadius: 34,
    outerRadius: 96,
    count: 68,
    minH: 20,
    maxH: 72,
    baseY: -0.5,
    seed: 20543,
    includeSpire: true,
  });
  trafficGroups.push(
    buildTrafficLayer(blvd, 'boulevard', {
      count: 14,
      axis: 'x',
      span: 54,
      laneOffsets: [-32, -36, 30, 34],
      y: 19,
      seed: 201,
      minSpeed: 9,
      maxSpeed: 18,
    })
  );
  pedestrianGroups.push(
    buildPedestrianLayer(blvd, 'boulevard', {
      count: 10,
      sideX: [-10.7, 10.7],
      zSpan: 22,
      y: 0.16,
      seed: 301,
    })
  );

  // ======================== PONT DE L'ÉCLIPSE & SEINE QUAI (LARGE EXTERIOR) ========================
  const quai = locationGroups.seine_quai;

  // Rain-rippled dark reflective Seine river surface spanning center of map
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b0b10,
    roughness: 0.30,
    metalness: 0.72,
    envMapIntensity: 0.65,
  });
  applyRainRippleShader(waterMat, rippleTimeUniform);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(140, 21.0), waterMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, -1.65, 0);
  quai.add(river);

  // North & South granite embankment promenades
  const bankMat = new THREE.MeshStandardMaterial({
    map: textures.cobbleMap,
    roughnessMap: textures.cobbleRough,
    roughness: 0.90,
    metalness: 0.08,
    envMapIntensity: 0.55,
  });
  for (const bz of [-16.2, 16.2]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(34, 1.8, 13.0), bankMat);
    bank.position.set(0, -0.9, bz);
    bank.receiveShadow = true;
    quai.add(bank);
    // Low stone parapet lip along water edge
    const edgeZ = bz < 0 ? -9.9 : 9.9;
    for (const side of [-1, 1]) {
      const para = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.85, 0.65), mats.matDarkSlate);
      para.position.set(side * 10.6, 0.42, edgeZ);
      quai.add(para);
    }
  }

  // Pont de l'Éclipse bridge deck spanning z ∈ [-10.2, 10.2]
  const bridgeDeckMat = new THREE.MeshPhysicalMaterial({
    map: textures.cobbleMap,
    roughnessMap: textures.cobbleRough,
    roughness: 0.88,
    metalness: 0.10,
    envMapIntensity: 0.55,
  });
  if (!isSoftwareGl) applyRainRippleShader(bridgeDeckMat, rippleTimeUniform);
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.8, 21.4), bridgeDeckMat);
  bridgeDeck.position.set(0, -0.4, 0);
  bridgeDeck.receiveShadow = true;
  quai.add(bridgeDeck);

  // Four monumental bridge pylons + steel truss arches + luminous cable stays
  for (const sx of [-5.3, 5.3]) {
    for (const sz of [-10.3, 10.3]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 11.5, 1.1), mats.matBlackMetal);
      pylon.position.set(sx, 5.75, sz);
      quai.add(pylon);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), beaconMat);
      beacon.position.set(sx, 11.8, sz);
      quai.add(beacon);
      beaconMeshes.push(beacon);
    }
    // Parabolic arch beam over bridge edge
    const arch = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.28, 6, 20, Math.PI), mats.matSilver);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(sx, 0.3, 0);
    quai.add(arch);
    // Railing balustrade
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 20.6), mats.matBlackMetal);
    rail.position.set(sx, 0.55, 0);
    quai.add(rail);
    const railGlow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 20.4), mats.matGlowWhite);
    railGlow.position.set(sx > 0 ? sx - 0.14 : sx + 0.14, 1.05, 0);
    quai.add(railGlow);
  }

  // Mooring crate (barge_manifest at 7.4, 0.62, -13.8) & parapet plinth (drowned_tag at -7.6, 0.94, 13.5)
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.6, 1.3), mats.matDarkSlate);
  crate.position.set(7.4, 0.3, -13.8);
  quai.add(crate);

  const plinthSW = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.1), mats.matDarkSlate);
  plinthSW.position.set(-7.6, 0.45, 13.5);
  quai.add(plinthSW);

  // Subtle moonlight + bridge glow
  const bridgeLightN = new THREE.PointLight(0xf4f4ee, 10, 24, 2.0);
  bridgeLightN.position.set(0, 8.6, -9.5);
  quai.add(bridgeLightN);
  const bridgeLightS = new THREE.PointLight(0xf4f4ee, 10, 24, 2.0);
  bridgeLightS.position.set(0, 8.6, 9.5);
  quai.add(bridgeLightS);
  secondaryLights.push(bridgeLightS);

  // Moving distant river barges with crisp monochrome bow lights drifting under the bridge
  for (let b = 0; b < 2; b++) {
    const bg = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.9, 2.8), mats.matBlackMetal);
    hull.position.y = 0.2;
    bg.add(hull);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.3, 2.2), mats.matDarkSlate);
    cabin.position.set(b === 0 ? -3.4 : 3.4, 1.25, 0);
    bg.add(cabin);
    const bowLight = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), mats.matGlowWhite);
    bowLight.position.set(b === 0 ? 5.5 : -5.5, 0.9, 0);
    bg.add(bowLight);
    const baseZ = b === 0 ? -4.2 : 4.4;
    bg.position.set(b === 0 ? -24 : 22, -1.55, baseZ);
    quai.add(bg);
    barges.push({
      group: bg,
      speed: b === 0 ? 3.2 : 2.6,
      span: 48,
      dir: b === 0 ? 1 : -1,
      baseZ,
    });
  }

  addAnimatedDisplay(quai, 'seine_quai', displays, mats, {
    x: -10.8,
    y: 4.4,
    z: -19.2,
    rotY: 0.35,
    w: 5.2,
    h: 1.9,
    headline: 'PONT DE L’ÉCLIPSE',
    subline: 'SEINE CORRIDOR · SECTOR 01–02',
    inverted: false,
    pulseSpeed: 1.0,
    groundedPosts: true,
  });

  skylineCount += buildInstancedSkylineRing(quai, {
    innerRadius: 36,
    outerRadius: 98,
    count: 64,
    minH: 18,
    maxH: 74,
    baseY: -1.4,
    seed: 20544,
    includeSpire: true,
  });
  trafficGroups.push(
    buildTrafficLayer(quai, 'seine_quai', {
      count: 10,
      axis: 'x',
      span: 62,
      laneOffsets: [-28, 28],
      y: 16,
      seed: 204,
      minSpeed: 10,
      maxSpeed: 19,
    })
  );

  // ======================== IVRY SECTOR 02 COOLANT YARDS (LARGE EXTERIOR) ========================
  const yard = locationGroups.industrial_yard;
  const yardFloorMat = new THREE.MeshPhysicalMaterial({
    map: textures.concreteMap,
    roughnessMap: textures.cobbleRough,
    roughness: 0.88,
    metalness: 0.10,
    envMapIntensity: 0.55,
  });
  if (!isSoftwareGl) applyRainRippleShader(yardFloorMat, rippleTimeUniform);
  const yardFloor = new THREE.Mesh(new THREE.PlaneGeometry(36, 44), yardFloorMat);
  yardFloor.rotation.x = -Math.PI / 2;
  yardFloor.receiveShadow = true;
  yard.add(yardFloor);

  // Parabolic cooling stacks via LatheGeometry
  const stackProfile = [
    new THREE.Vector2(3.6, 0),
    new THREE.Vector2(2.8, 5.5),
    new THREE.Vector2(2.0, 12.0),
    new THREE.Vector2(2.4, 17.5),
  ];
  const stackGeo = new THREE.LatheGeometry(stackProfile, 18);
  const stackMat = new THREE.MeshStandardMaterial({
    map: textures.brutalistMap,
    roughness: 0.72,
    metalness: 0.16,
    side: THREE.DoubleSide,
  });
  const stackCoords: Array<[number, number]> = [
    [-8.3, -12.2],
    [8.1, 9.4],
  ];
  for (let i = 0; i < stackCoords.length; i++) {
    const [sx, sz] = stackCoords[i];
    const tower = new THREE.Mesh(stackGeo, stackMat);
    tower.position.set(sx, 0, sz);
    yard.add(tower);
    // Rim warning light
    const warn = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), beaconMat);
    warn.position.set(sx + 2.4, 17.6, sz);
    yard.add(warn);
    beaconMeshes.push(warn);
    // Venting steam plume
    for (let p = 0; p < 3; p++) {
      makeSteamPuff(yard, textures.steamTex, steamPuffs, sx, 18.2, sz, 4.6 + p * 1.4, 0.5 + p * 0.14, p * 2.1 + i);
    }
  }

  // Ribbed freight container (west)
  const container = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.7, 2.6), mats.matDarkSlate);
  container.position.set(-7.4, 1.35, 5.8);
  yard.add(container);

  // Rusted rail spur leading north toward Seine + buffer stop (convoy_plate at 6.8, 0.42, -8.6)
  for (const rx of [6.1, 7.5]) {
    const spur = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 28), mats.matSilver);
    spur.position.set(rx, 0.04, 2.5);
    yard.add(spur);
  }
  const buffer = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.4, 1.4), mats.matBlackMetal);
  buffer.position.set(6.8, 0.2, -8.6);
  yard.add(buffer);

  // Conduit supply crate (cryo_invoice at -6.6, 0.86, -5.2) & cryo-pipes arching overhead
  const cryoCrate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.84, 1.4), mats.matDarkSlate);
  cryoCrate.position.set(-6.6, 0.42, -5.2);
  yard.add(cryoCrate);
  for (const py of [3.4, 4.1]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 34, 10), mats.matSilver);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(-8.6, py, 0);
    yard.add(pipe);
  }
  for (const sz of [-12, -4, 4, 12]) {
    const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.35, 0.28), mats.matBlackMetal);
    stanchion.position.set(-8.6, 2.175, sz);
    yard.add(stanchion);
  }

  // Flickering industrial high-mast worklights
  const yardLight1 = new THREE.PointLight(0xeeeeea, 13, 24, 1.8);
  yardLight1.position.set(-3.0, 7.5, -6.0);
  yard.add(yardLight1);
  flickerLights.push(yardLight1);
  const yardLight2 = new THREE.PointLight(0xe4e4de, 11, 22, 1.8);
  yardLight2.position.set(4.5, 6.5, 4.0);
  yard.add(yardLight2);
  secondaryLights.push(yardLight2);

  addAnimatedDisplay(yard, 'industrial_yard', displays, mats, {
    x: -11.5,
    y: 4.8,
    z: 0,
    rotY: Math.PI / 2,
    w: 5.4,
    h: 1.9,
    headline: 'IVRY · SECTOR 02',
    subline: 'CRYO-CONDUIT → LAB 03 ACTIVE',
    inverted: true,
    pulseSpeed: 2.0,
    groundedPosts: true,
  });

  skylineCount += buildInstancedSkylineRing(yard, {
    innerRadius: 28,
    outerRadius: 78,
    count: 48,
    minH: 10,
    maxH: 38,
    baseY: -0.4,
    seed: 20545,
    includeSpire: true,
  });

  // ======================== LE MÉRIDIEN LIBRE NEWSROOM (HIDDEN INTERIOR) ========================
  const loft = locationGroups.press_loft;
  const loftFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(12.8, 10.4),
    new THREE.MeshStandardMaterial({ map: textures.parquetMap, roughness: 0.48, metalness: 0.1 })
  );
  loftFloor.rotation.x = -Math.PI / 2;
  loftFloor.receiveShadow = true;
  loft.add(loftFloor);

  const loftWallMat = new THREE.MeshStandardMaterial({
    color: 0x26262e,
    roughness: 0.85,
  });
  const backW = new THREE.Mesh(new THREE.BoxGeometry(12.8, 4.6, 0.25), loftWallMat);
  backW.position.set(0, 2.3, -5.2);
  loft.add(backW);
  const frontW = new THREE.Mesh(new THREE.BoxGeometry(12.8, 4.6, 0.25), loftWallMat);
  frontW.position.set(0, 2.3, 5.34);
  loft.add(frontW);
  for (const sx of [-6.4, 6.4]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.6, 10.4), loftWallMat);
    sw.position.set(sx, 2.3, 0);
    loft.add(sw);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 10.4), new THREE.MeshStandardMaterial({ color: 0x16161b, roughness: 0.9 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 4.6;
  loft.add(ceil);

  // Overhead frosted strip light fixtures
  for (const lx of [-2.8, 2.8]) {
    const fixture = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.34), mats.matGlowWhite);
    fixture.position.set(lx, 4.46, -1.5);
    loft.add(fixture);
  }
  const loftLight = new THREE.PointLight(0xf6f6f0, 12, 18, 1.8);
  loftLight.position.set(0, 3.8, -1.0);
  loft.add(loftLight);

  // Lucile's corner editorial desk (lucile_notebook at -3.2, 0.86, -2.2)
  const lDesk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.84, 1.1), mats.matDarkSlate);
  lDesk.position.set(-3.2, 0.42, -2.2);
  loft.add(lDesk);
  const deskLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 10), mats.matBlackMetal);
  deskLampBase.position.set(-4.0, 0.86, -2.4);
  loft.add(deskLampBase);
  const deskLampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), mats.matSilver);
  deskLampStem.position.set(-4.0, 1.04, -2.4);
  loft.add(deskLampStem);
  const deskLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 10), mats.matGlowWhite);
  deskLamp.position.set(-4.0, 1.25, -2.4);
  loft.add(deskLamp);

  // Shuttered layout printer drum (senate_draft at 3.4, 0.9, -1.8)
  const printer = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.88, 1.4), mats.matBlackMetal);
  printer.position.set(3.4, 0.44, -1.8);
  loft.add(printer);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.6, 12), mats.matSilver);
  drum.rotation.z = Math.PI / 2;
  drum.position.set(3.4, 1.12, -2.15);
  loft.add(drum);

  // Corkboard clippings wall behind desks
  const board = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.8, 0.08), mats.matDarkSlate);
  board.position.set(-3.2, 2.1, -5.0);
  loft.add(board);
  const boardSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 1.55),
    new THREE.MeshBasicMaterial({ map: makeSign('LE MÉRIDIEN LIBRE', 'COHORT 14 · ARCHIVE', true) })
  );
  boardSign.position.set(-3.2, 2.1, -4.95);
  loft.add(boardSign);

  // Archive table with stacked newsprint bundles
  const aTable = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.78, 1.0), mats.matDarkSlate);
  aTable.position.set(-3.3, 0.39, 1.5);
  loft.add(aTable);
  const stack = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.55), mats.matPaper);
  stack.position.set(-3.3, 0.99, 1.5);
  loft.add(stack);

  return {
    trafficGroups,
    pedestrianGroups,
    displays,
    barges,
    skylineCount,
  };
}
