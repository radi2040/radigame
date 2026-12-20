import * as THREE from 'three';
import {
  CHARACTERS,
  DOORS,
  EVIDENCE_LIST,
  PUZZLE_OBJECTS,
  TERMINALS,
} from './storyData';
import {
  CharacterDef,
  DoorDef,
  EvidenceDef,
  LocationId,
} from './types';
import { TexturePack } from './textures';
import { applyRainRippleShader } from './noirShaders';
import { buildAllCityExpansions, CityExpansionRefs } from './cityDistricts';

export interface CharacterRig {
  def: CharacterDef;
  group: THREE.Group;
  headGroup: THREE.Group;
  torso: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  phase: number;
  patrolIdx: number;
  waitTimer: number;
  pos: THREE.Vector3;
  yaw: number;
}

export interface PlayerRig {
  root: THREE.Group;
  body: THREE.Group;
  headGroup: THREE.Group;
  torso: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
}

export interface EvidenceRig {
  def: EvidenceDef;
  group: THREE.Group;
  glowRing: THREE.Mesh;
}

export interface DoorRig {
  def: DoorDef;
  group: THREE.Group;
  statusLight: THREE.Mesh;
}

export interface SteamPuff {
  mesh: THREE.Sprite;
  baseX: number;
  baseZ: number;
  baseY: number;
  phase: number;
  speed: number;
}

export interface WorldRefs {
  locationGroups: Record<LocationId, THREE.Group>;
  evidenceRigs: EvidenceRig[];
  characterRigs: CharacterRig[];
  doorRigs: DoorRig[];
  rainMesh: THREE.InstancedMesh | null;
  rainPositions: Float32Array | null;
  tapeReels: THREE.Object3D[];
  steamPuffs: SteamPuff[];
  monorailGroup: THREE.Group | null;
  cruiserGroup: THREE.Group | null;
  subwayTrainGroup: THREE.Group | null;
  droneGroup: THREE.Group | null;
  radarDish: THREE.Object3D | null;
  turbineFans: THREE.Object3D[];
  beaconMeshes: THREE.Mesh[];
  beaconMat: THREE.MeshBasicMaterial;
  flickerLights: THREE.PointLight[];
  secondaryLights: THREE.Light[];
  serverDots: THREE.Mesh[];
  relayLed: THREE.Mesh | null;
  playerRig: PlayerRig;
  evidenceGlowMat: THREE.MeshBasicMaterial;
  rainMaxCount: number;
  cityExpansion: CityExpansionRefs;
}

export interface BuildMaterials {
  matBlackMetal: THREE.MeshStandardMaterial;
  matDarkSlate: THREE.MeshStandardMaterial;
  matSilver: THREE.MeshStandardMaterial;
  matPaper: THREE.MeshStandardMaterial;
  matGlowWhite: THREE.MeshBasicMaterial;
}

export type SignFactory = (text: string, sub?: string, inverted?: boolean) => THREE.CanvasTexture;

export function buildSharedMaterials(): BuildMaterials {
  return {
    matBlackMetal: new THREE.MeshStandardMaterial({
      color: 0x22222a,
      roughness: 0.36,
      metalness: 0.78,
    }),
    matDarkSlate: new THREE.MeshStandardMaterial({
      color: 0x3a3a44,
      roughness: 0.62,
      metalness: 0.22,
    }),
    matSilver: new THREE.MeshStandardMaterial({
      color: 0xdadada,
      roughness: 0.22,
      metalness: 0.9,
    }),
    matPaper: new THREE.MeshStandardMaterial({
      color: 0xeceae2,
      roughness: 0.88,
      metalness: 0.02,
    }),
    matGlowWhite: new THREE.MeshBasicMaterial({ color: 0xdadcd6 }),
  };
}

function createHumanoid(
  coatColor: number,
  skinColor: number,
  hasHat: boolean,
  scale: number,
  mats: BuildMaterials,
  contactShadowMat: THREE.MeshBasicMaterial,
  scarfLight: boolean
) {
  const root = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, 1.18),
    contactShadowMat
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.74, metalness: 0.08 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65 });

  const body = new THREE.Group();
  body.scale.setScalar(scale);

  const makeLeg = (lx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 0.84, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.78, 10), mats.matBlackMetal);
    leg.position.y = -0.39;
    leg.castShadow = true;
    pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.24), mats.matBlackMetal);
    shoe.position.set(0, -0.79, 0.05);
    pivot.add(shoe);
    return pivot;
  };
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);
  body.add(leftLeg, rightLeg);

  const torso = new THREE.Group();
  torso.position.y = 0.85;
  const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.56, 12), coatMat);
  coatSkirt.position.y = -0.14;
  coatSkirt.castShadow = true;
  torso.add(coatSkirt);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.56, 0.29), coatMat);
  chest.position.y = 0.34;
  chest.castShadow = true;
  torso.add(chest);
  const scarf = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.16, 0.31),
    scarfLight ? mats.matSilver : mats.matBlackMetal
  );
  scarf.position.y = 0.58;
  torso.add(scarf);

  const makeArm = (ax: number, rotZ: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(ax, 0.52, 0.02);
    pivot.rotation.z = rotZ;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.58, 8), coatMat);
    arm.position.y = -0.26;
    pivot.add(arm);
    return pivot;
  };
  const leftArm = makeArm(-0.31, 0.08);
  const rightArm = makeArm(0.31, -0.08);
  torso.add(leftArm, rightArm);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.78, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 14), skinMat);
  head.scale.set(0.92, 1.08, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  if (hasHat) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.3, 0.03, 18), mats.matBlackMetal);
    brim.position.y = 0.09;
    headGroup.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.165, 0.14, 16), mats.matBlackMetal);
    crown.position.y = 0.17;
    headGroup.add(crown);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.166, 0.03, 16), mats.matSilver);
    band.position.y = 0.12;
    headGroup.add(band);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.162, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      mats.matBlackMetal
    );
    hair.position.y = 0.02;
    headGroup.add(hair);
  }

  torso.add(headGroup);
  body.add(torso);
  root.add(body);

  return { root, body, headGroup, torso, leftArm, rightArm, leftLeg, rightLeg };
}

function buildSedan(
  mats: BuildMaterials,
  contactShadowMat: THREE.MeshBasicMaterial,
  moving = false,
  secondaryLights?: THREE.Light[]
): THREE.Group {
  const car = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0x16161c,
    roughness: 0.16,
    metalness: 0.78,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6.4), contactShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  car.add(shadow);

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.62, 4.75), paint);
  body.position.y = 0.64;
  body.castShadow = !moving;
  body.receiveShadow = true;
  car.add(body);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.14, 1.45), paint);
  hood.position.set(0, 0.96, 1.55);
  car.add(hood);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 2.25), paint);
  cabin.position.set(0, 1.22, -0.15);
  car.add(cabin);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x454a54,
    roughness: 0.12,
    metalness: 0.3,
    transparent: true,
    opacity: 0.72,
  });
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.44, 0.08), glassMat);
  windshield.position.set(0, 1.19, 0.98);
  windshield.rotation.x = -0.35;
  car.add(windshield);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 0.18), mats.matSilver);
  bumper.position.set(0, 0.42, 2.4);
  car.add(bumper);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 0.18), mats.matSilver);
  rearBumper.position.set(0, 0.42, -2.4);
  car.add(rearBumper);

  for (const hx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.08), mats.matGlowWhite);
    hl.position.set(hx, 0.68, 2.38);
    car.add(hl);
  }
  const tailBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.64, 0.07, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xdadada })
  );
  tailBar.position.set(0, 0.72, -2.38);
  car.add(tailBar);

  const headSpot = new THREE.SpotLight(0xf8f8f0, moving ? 9 : 13, moving ? 17 : 22, 0.56, 0.68, 1.9);
  headSpot.position.set(0, 0.78, 2.45);
  headSpot.target.position.set(0, 0, 12.5);
  car.add(headSpot, headSpot.target);
  if (moving && secondaryLights) secondaryLights.push(headSpot);

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x101014, roughness: 0.9 });
  for (const wx of [-0.94, 0.94]) {
    for (const wz of [-1.42, 1.42]) {
      const wheel = new THREE.Group();
      wheel.position.set(wx, 0.34, wz);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      wheel.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 12), mats.matSilver);
      rim.rotation.z = Math.PI / 2;
      wheel.add(rim);
      car.add(wheel);
    }
  }
  return car;
}

function buildStreetLamp(
  side: number,
  mats: BuildMaterials,
  lampConeMat: THREE.MeshBasicMaterial,
  secondaryLights: THREE.Light[],
  index: number
): THREE.Group {
  const lamp = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.7, 10), mats.matBlackMetal);
  base.position.y = 0.35;
  lamp.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 4.4, 10), mats.matBlackMetal);
  pole.position.y = 2.6;
  pole.castShadow = true;
  lamp.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.08), mats.matBlackMetal);
  arm.position.set(side * 0.55, 4.72, 0);
  lamp.add(arm);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.26, 8), mats.matBlackMetal);
  shade.position.set(side * 1.08, 4.65, 0);
  lamp.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), mats.matGlowWhite);
  bulb.position.set(side * 1.08, 4.52, 0);
  lamp.add(bulb);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.35, 4.52, 14, 1, true), lampConeMat);
  cone.position.set(side * 1.08, 2.26, 0);
  lamp.add(cone);
  const pl = new THREE.PointLight(0xf6f6f0, 12, 16, 1.85);
  pl.position.set(side * 1.08, 4.35, 0);
  lamp.add(pl);
  if (index % 2 === 1) secondaryLights.push(pl);
  return lamp;
}

function createEvidencePropMesh(ev: EvidenceDef, mats: BuildMaterials): THREE.Group {
  const p = new THREE.Group();
  switch (ev.propType) {
    case 'paper':
    case 'card':
    case 'pass':
    case 'badge':
    case 'dossier': {
      const w = ev.propType === 'dossier' ? 0.4 : 0.32;
      const d = ev.propType === 'dossier' ? 0.3 : 0.22;
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(w, 0.018, d), mats.matPaper);
      sheet.rotation.y = 0.28;
      p.add(sheet);
      const ink = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.021, 0.06), mats.matBlackMetal);
      ink.position.set(0, 0.005, -0.02);
      p.add(ink);
      break;
    }
    case 'case': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.17), mats.matSilver);
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.04), mats.matBlackMetal);
      clasp.position.z = 0.085;
      p.add(body, clasp);
      break;
    }
    case 'watch': {
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.025, 16), mats.matSilver);
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.015, 0.28), mats.matBlackMetal);
      p.add(dial, strap);
      break;
    }
    case 'button': {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.024, 16), mats.matBlackMetal);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 6, 16), mats.matSilver);
      rim.rotation.x = Math.PI / 2;
      p.add(btn, rim);
      break;
    }
    case 'mug': {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.14, 14), mats.matPaper);
      cup.rotation.z = Math.PI / 2.2;
      cup.position.y = 0.08;
      p.add(cup);
      break;
    }
    case 'frame': {
      const border = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.34), mats.matBlackMetal);
      const photo = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.034, 0.24), mats.matPaper);
      p.add(border, photo);
      break;
    }
    case 'dictaphone': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.3), mats.matBlackMetal);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.022, 0.05), mats.matGlowWhite);
      led.position.set(0.05, 0.032, 0.09);
      p.add(body, led);
      break;
    }
    case 'gauze': {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.025, 0.22), mats.matPaper);
      const stain = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.07, 0.028, 12),
        new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: 0.9 })
      );
      p.add(pad, stain);
      break;
    }
    case 'ledger': {
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.07, 0.34), mats.matBlackMetal);
      const pages = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.05, 0.31), mats.matPaper);
      pages.position.x = 0.02;
      p.add(cover, pages);
      break;
    }
    case 'tape': {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 18), mats.matSilver);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), mats.matBlackMetal);
      p.add(disc, hub);
      break;
    }
    case 'drive': {
      const casing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.25), mats.matSilver);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.06), mats.matGlowWhite);
      core.position.set(0, 0.06, 0.06);
      p.add(casing, core);
      break;
    }
    case 'key': {
      const body = new THREE.BoxGeometry(0.24, 0.04, 0.1);
      const mesh = new THREE.Mesh(body, mats.matSilver);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 0.06), mats.matGlowWhite);
      tip.position.x = 0.1;
      p.add(mesh, tip);
      break;
    }
    case 'radio': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.24), mats.matBlackMetal);
      box.position.y = 0.08;
      const dial = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.03), mats.matGlowWhite);
      dial.position.set(0, 0.11, 0.12);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.42, 6), mats.matSilver);
      ant.position.set(-0.14, 0.34, -0.06);
      p.add(box, dial, ant);
      break;
    }
    case 'letter': {
      const env = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.22), mats.matPaper);
      env.rotation.y = -0.22;
      const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.026, 10), mats.matBlackMetal);
      seal.position.set(0, 0.008, 0.02);
      p.add(env, seal);
      break;
    }
    case 'film': {
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.024, 0.26), mats.matSilver);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.028, 0.12), mats.matGlowWhite);
      strip.position.y = 0.004;
      p.add(slide, strip);
      break;
    }
  }
  return p;
}

export function buildAllWorlds(
  scene: THREE.Scene,
  textures: TexturePack,
  mats: BuildMaterials,
  makeSign: SignFactory,
  rippleTimeUniform: { value: number },
  isSoftwareGl: boolean
): WorldRefs {
  const locationGroups: Record<LocationId, THREE.Group> = {
    plaza: new THREE.Group(),
    boulevard: new THREE.Group(),
    seine_quai: new THREE.Group(),
    industrial_yard: new THREE.Group(),
    press_loft: new THREE.Group(),
    residential: new THREE.Group(),
    safehouse: new THREE.Group(),
    transit: new THREE.Group(),
    drain_office: new THREE.Group(),
    corporate: new THREE.Group(),
    government: new THREE.Group(),
    archive_vault: new THREE.Group(),
    rooftop: new THREE.Group(),
  };
  (Object.values(locationGroups) as THREE.Group[]).forEach((g) => scene.add(g));

  const evidenceRigs: EvidenceRig[] = [];
  const characterRigs: CharacterRig[] = [];
  const doorRigs: DoorRig[] = [];
  const tapeReels: THREE.Object3D[] = [];
  const steamPuffs: SteamPuff[] = [];
  const beaconMeshes: THREE.Mesh[] = [];
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf8f8f4 });
  const flickerLights: THREE.PointLight[] = [];
  const secondaryLights: THREE.Light[] = [];
  const serverDots: THREE.Mesh[] = [];
  const turbineFans: THREE.Object3D[] = [];

  // Shared materials to minimize shader compiles & draw state switches on mobile
  const sharedContactShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.86,
  });
  const sharedLampConeMat = new THREE.MeshBasicMaterial({
    color: 0xf4f4ee,
    transparent: true,
    opacity: 0.032,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const evidenceGlowMat = new THREE.MeshBasicMaterial({
    color: 0xf6f6f0,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const sharedGlowRingGeo = new THREE.RingGeometry(0.28, 0.34, 24);
  const sharedBookDarkMat = new THREE.MeshStandardMaterial({ color: 0x666670, roughness: 0.85 });
  const sharedBookLightMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d0, roughness: 0.85 });

  const addSteam = (parent: THREE.Group, x: number, y: number, z: number, count = 4) => {
    const grate = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.65), mats.matBlackMetal);
    grate.rotation.x = -Math.PI / 2;
    grate.position.set(x, y + 0.015, z);
    parent.add(grate);
    for (let i = 0; i < count; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: textures.steamTex,
          transparent: true,
          opacity: 0.25,
          depthWrite: false,
        })
      );
      sp.scale.set(1.4, 1.4, 1);
      sp.position.set(x, y + 0.4 + i * 0.5, z);
      parent.add(sp);
      steamPuffs.push({
        mesh: sp,
        baseX: x + (Math.random() - 0.5) * 0.3,
        baseZ: z + (Math.random() - 0.5) * 0.2,
        baseY: y + 0.25,
        phase: i / count + Math.random() * 0.2,
        speed: 0.36 + Math.random() * 0.14,
      });
    }
  };

  // ======================== 1. PLAZA (Financial District + Commercial Street) ========================
  const plaza = locationGroups.plaza;
  const groundMat = new THREE.MeshPhysicalMaterial({
    map: textures.cobbleMap,
    roughnessMap: textures.cobbleRough,
    bumpMap: textures.cobbleBump,
    bumpScale: 0.032,
    roughness: 0.92,
    metalness: 0.08,
    clearcoat: 0.22,
    clearcoatRoughness: 0.45,
  });
  applyRainRippleShader(groundMat, rippleTimeUniform);
  const plazaGround = new THREE.Mesh(new THREE.PlaneGeometry(100, 120), groundMat);
  plazaGround.rotation.x = -Math.PI / 2;
  plazaGround.receiveShadow = true;
  plaza.add(plazaGround);

  // Sidewalks
  const walkMat = new THREE.MeshStandardMaterial({ color: 0x3b3b45, roughness: 0.58, metalness: 0.14 });
  for (const sx of [-11.4, 11.4]) {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.16, 72), walkMat);
    walk.position.set(sx, 0.08, 0);
    walk.receiveShadow = true;
    plaza.add(walk);
  }

  // Crosswalk stripes
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xc8c8c2, roughness: 0.48 });
  for (let sx = -4.8; sx <= 4.8; sx += 1.6) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 3.0), stripeMat);
    s.rotation.x = -Math.PI / 2;
    s.position.set(sx, 0.015, 7.6);
    s.receiveShadow = true;
    plaza.add(s);
  }

  // Haussmann mid-rise facades along both sides of the plaza
  const haussMat = new THREE.MeshStandardMaterial({ map: textures.facadeMap, color: 0xd8d8dc, roughness: 0.84, metalness: 0.06 });
  const buildHauss = (x: number, z: number, w: number, h: number, d: number) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), haussMat);
    b.position.set(x, h / 2, z);
    b.castShadow = true;
    b.receiveShadow = true;
    plaza.add(b);
    const corn = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.65, d + 0.55), mats.matBlackMetal);
    corn.position.set(x, h + 0.25, z);
    plaza.add(corn);
  };
  buildHauss(-16.1, -6.5, 12, 20, 15);
  buildHauss(-16.1, 10.2, 12, 17, 15);
  buildHauss(16.1, -7.5, 12, 22, 15);
  buildHauss(16.1, 9.2, 12, 18, 15);

  // Brutalist Megastructures framing all 4 horizons (no void in any direction!)
  const megaMat = new THREE.MeshStandardMaterial({ map: textures.brutalistMap, color: 0xd8d8dc, roughness: 0.78, metalness: 0.22 });
  const addMega = (parent: THREE.Group, x: number, yBase: number, z: number, w: number, h: number, d: number, beacon = false) => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), megaMat);
    t.position.set(x, yBase + h / 2, z);
    parent.add(t);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 3.0, d * 0.78), mats.matBlackMetal);
    cap.position.set(x, yBase + h + 1.5, z);
    parent.add(cap);
    if (beacon) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 8, 6), mats.matSilver);
      mast.position.set(x, yBase + h + 6.5, z);
      parent.add(mast);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), beaconMat);
      bulb.position.set(x, yBase + h + 10.8, z);
      parent.add(bulb);
      beaconMeshes.push(bulb);
    }
  };
  addMega(plaza, -26, 0, -18, 16, 54, 16, true);
  addMega(plaza, 27, 0, -20, 18, 62, 18, true);
  addMega(plaza, -13, 0, -40, 18, 68, 14, true);
  addMega(plaza, 14, 0, -44, 20, 74, 16, true);
  addMega(plaza, 0, 0, -54, 14, 90, 14, true); // Zenith Spire center north
  addMega(plaza, -38, 0, 4, 15, 46, 22, false);
  addMega(plaza, 38, 0, 2, 15, 50, 22, false);
  addMega(plaza, -18, 0, 36, 18, 46, 14, true);
  addMega(plaza, 18, 0, 36, 18, 50, 14, true);
  addMega(plaza, 0, 0, 46, 24, 40, 12, false);

  // North Zenith Lift Archway tower base
  const liftTower = new THREE.Mesh(new THREE.BoxGeometry(5.6, 14, 2.2), mats.matBlackMetal);
  liftTower.position.set(0, 7, -18.8);
  plaza.add(liftTower);

  // Skybridge spanning overhead
  const bridge = new THREE.Group();
  bridge.position.set(0, 12.6, -7.8);
  bridge.add(new THREE.Mesh(new THREE.BoxGeometry(22, 0.85, 2.8), mats.matBlackMetal));
  const bGlass = new THREE.Mesh(
    new THREE.BoxGeometry(22, 1.85, 2.4),
    new THREE.MeshBasicMaterial({ color: 0xe6e6e2, transparent: true, opacity: 0.22 })
  );
  bGlass.position.y = 1.3;
  bridge.add(bGlass);
  const bRoof = new THREE.Mesh(new THREE.BoxGeometry(22, 0.35, 3.0), mats.matBlackMetal);
  bRoof.position.y = 2.35;
  bridge.add(bRoof);
  plaza.add(bridge);

  // Elevated Mag-Rail Viaduct + Gliding Train
  const viaduct = new THREE.Group();
  viaduct.position.set(0, 10.8, -23.5);
  viaduct.add(new THREE.Mesh(new THREE.BoxGeometry(92, 1.2, 3.6), mats.matBlackMetal));
  for (const px of [-24, -10, 10, 24]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(1.4, 10.8, 1.8), mats.matBlackMetal);
    pil.position.set(px, -5.4, 0);
    viaduct.add(pil);
  }
  plaza.add(viaduct);

  const monorailGroup = new THREE.Group();
  monorailGroup.position.set(-40, 12.4, -23.5);
  for (let c = 0; c < 4; c++) {
    const car = new THREE.Group();
    car.position.x = -c * 7.8;
    car.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 2.1, 2.5),
        new THREE.MeshStandardMaterial({ color: 0x1a1a22, roughness: 0.25, metalness: 0.78 })
      )
    );
    const win = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.75, 2.56), mats.matGlowWhite);
    win.position.y = 0.2;
    car.add(win);
    monorailGroup.add(car);
  }
  plaza.add(monorailGroup);

  // Aerial Surveillance Drone
  const droneGroup = new THREE.Group();
  droneGroup.position.set(0, 11.4, -2);
  const dBody = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mats.matBlackMetal);
  dBody.scale.set(1.4, 0.55, 1.4);
  droneGroup.add(dBody);
  const dEye = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), mats.matGlowWhite);
  dEye.position.y = -0.22;
  droneGroup.add(dEye);
  const searchCone = new THREE.Mesh(
    new THREE.ConeGeometry(2.8, 12, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xf4f4ee,
      transparent: true,
      opacity: 0.03,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  searchCone.position.y = -6.0;
  droneGroup.add(searchCone);
  plaza.add(droneGroup);

  // Street signage & Cafe Awning
  const streetSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 0.8),
    new THREE.MeshBasicMaterial({ map: makeSign('TOUR MÉRIDIEN', 'SECTEUR 01 · PARIS', false) })
  );
  streetSign.position.set(-10.0, 4.4, 3.2);
  streetSign.rotation.y = Math.PI / 2;
  plaza.add(streetSign);

  const corpBillboard = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 2.2),
    new THREE.MeshBasicMaterial({ map: makeSign('MERIDIAN HALDEN', 'MEMORY IS ORDER · 2054', true) })
  );
  corpBillboard.position.set(10.0, 6.8, -1.5);
  corpBillboard.rotation.y = -Math.PI / 2;
  plaza.add(corpBillboard);

  const awningGroup = new THREE.Group();
  awningGroup.position.set(-8.6, 3.0, 2.0);
  const awningRoof = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.12, 5.4),
    new THREE.MeshStandardMaterial({ color: 0x26262e, roughness: 0.85 })
  );
  awningRoof.rotation.z = -0.22;
  awningGroup.add(awningRoof);
  const cafeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 0.82),
    new THREE.MeshBasicMaterial({ map: makeSign('CAFÉ DE NUIT', 'OUVERT 24H', true) })
  );
  cafeSign.position.set(1.42, 0.14, 0);
  cafeSign.rotation.y = Math.PI / 2;
  awningGroup.add(cafeSign);
  plaza.add(awningGroup);

  // Bench (metro stub rests here)
  const bench = new THREE.Group();
  bench.position.set(-4.8, 0, 3.4);
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.07, 1.7),
    new THREE.MeshStandardMaterial({ color: 0x383842, roughness: 0.6 })
  );
  seat.position.y = 0.48;
  seat.castShadow = true;
  bench.add(seat);
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.48, 1.7),
    new THREE.MeshStandardMaterial({ color: 0x383842, roughness: 0.6 })
  );
  back.position.set(-0.28, 0.76, 0);
  bench.add(back);
  for (const lz of [-0.7, 0.7]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.08), mats.matBlackMetal);
    leg.position.set(0, 0.24, lz);
    bench.add(leg);
  }
  plaza.add(bench);

  // Open-front Phone Kiosk
  const kiosk = new THREE.Group();
  kiosk.position.set(-6.1, 0, -9.0);
  const kBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 1.15), mats.matBlackMetal);
  kBase.position.y = 0.05;
  kiosk.add(kBase);
  for (const sx of [-0.52, 0.52]) {
    for (const sz of [-0.52, 0.52]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.35, 0.08), mats.matBlackMetal);
      post.position.set(sx, 1.2, sz);
      kiosk.add(post);
    }
  }
  const kRoof = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.18, 1.25), mats.matBlackMetal);
  kRoof.position.y = 2.4;
  kiosk.add(kRoof);
  const kPaneMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e4e8, roughness: 0.15, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const kBack = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), kPaneMat);
  kBack.position.set(-0.5, 1.25, 0);
  kBack.rotation.y = Math.PI / 2;
  kiosk.add(kBack);
  const kShelf = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 0.92), mats.matSilver);
  kShelf.position.set(0.05, 0.98, 0.05);
  kiosk.add(kShelf);
  const kLight = new THREE.PointLight(0xf4f4ee, 8, 10, 1.85);
  kLight.position.set(0, 2.1, 0);
  kiosk.add(kLight);
  plaza.add(kiosk);

  // Parked Prefecture Sedan (crime scene centerpiece)
  const sedan = buildSedan(mats, sharedContactShadowMat, false, secondaryLights);
  sedan.position.set(3.2, 0, -3.2);
  sedan.rotation.y = 0.08;
  plaza.add(sedan);

  // Moving Autonomous Prefecture Cruiser gliding along west lane (clears arch piers & bench)
  const cruiserGroup = buildSedan(mats, sharedContactShadowMat, true, secondaryLights);
  cruiserGroup.position.set(-3.4, 0, -15.2);
  plaza.add(cruiserGroup);

  // East sidewalk dumpster (y = 0.16 + 0.575 = 0.735)
  const dumpster = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.15, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x34343e, roughness: 0.72, metalness: 0.45 })
  );
  dumpster.position.set(8.2, 0.735, 2.2);
  dumpster.castShadow = true;
  dumpster.receiveShadow = true;
  plaza.add(dumpster);

  // Street lamps & steam vents
  [
    { x: -6.4, z: 6.2, side: 1 },
    { x: -6.4, z: -4.8, side: 1 },
    { x: 6.4, z: 1.4, side: -1 },
    { x: 6.4, z: -8.6, side: -1 },
  ].forEach((lc, idx) => {
    const l = buildStreetLamp(lc.side, mats, sharedLampConeMat, secondaryLights, idx);
    l.position.set(lc.x, 0, lc.z);
    plaza.add(l);
  });
  addSteam(plaza, 5.2, 0, -0.4, 4);
  addSteam(plaza, -3.2, 0, -11.5, 4);

  // Falling rain streaks (allocated at max capacity; active count scales cleanly per quality preset!)
  const rainMaxCount = isSoftwareGl ? 320 : 880;
  const rainMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.012, 0.85, 0.012),
    new THREE.MeshBasicMaterial({ color: 0xecece6, transparent: true, opacity: 0.36, depthWrite: false }),
    rainMaxCount
  );
  rainMesh.frustumCulled = false;
  const rainPositions = new Float32Array(rainMaxCount * 3);
  for (let i = 0; i < rainMaxCount; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 34;
    rainPositions[i * 3 + 1] = Math.random() * 20;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 38;
  }
  plaza.add(rainMesh);

  // ======================== 2. RESIDENTIAL (Tower 18 · Apt. 4B) ========================
  const res = locationGroups.residential;
  const resFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 14),
    new THREE.MeshStandardMaterial({ map: textures.parquetMap, roughness: 0.4, metalness: 0.08 })
  );
  resFloor.rotation.x = -Math.PI / 2;
  resFloor.receiveShadow = true;
  res.add(resFloor);

  const blinds = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 8.2),
    new THREE.MeshBasicMaterial({ map: textures.blindsMap, transparent: true, depthWrite: false, opacity: 0.94 })
  );
  blinds.rotation.x = -Math.PI / 2;
  blinds.position.set(0.2, 0.02, -1.6);
  res.add(blinds);

  const resWallMat = new THREE.MeshStandardMaterial({ color: 0x45454e, roughness: 0.9 });
  const addBoxWall = (p: THREE.Group, x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    wall.position.set(x, y, z);
    wall.receiveShadow = true;
    p.add(wall);
  };
  addBoxWall(res, 0, 2.1, -6.9, 16, 4.2, 0.3, resWallMat);
  addBoxWall(res, 0, 2.1, 6.9, 16, 4.2, 0.3, resWallMat);
  addBoxWall(res, -7.9, 2.1, 0, 0.3, 4.2, 14, resWallMat);
  addBoxWall(res, 7.9, 2.1, 0, 0.3, 4.2, 14, resWallMat);
  const resCeil = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), new THREE.MeshStandardMaterial({ color: 0x26262e, roughness: 0.95 }));
  resCeil.rotation.x = Math.PI / 2;
  resCeil.position.y = 4.2;
  res.add(resCeil);

  // Panoramic skyline window with venetian slats
  const winBack = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.5), new THREE.MeshBasicMaterial({ color: 0xc8cac4 }));
  winBack.position.set(0, 2.35, -6.72);
  res.add(winBack);
  for (const [bx, bh, bw] of [[-2.1, 2.2, 1.2], [0.4, 1.7, 1.0], [2.4, 1.9, 1.5]]) {
    const sil = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.02), new THREE.MeshBasicMaterial({ color: 0x16161c }));
    sil.position.set(bx, 1.1 + bh / 2 - 0.1, -6.69);
    res.add(sil);
  }
  for (let i = 0; i < 11; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(7.65, 0.09, 0.08), mats.matBlackMetal);
    slat.position.set(0, 1.3 + i * 0.21, -6.62);
    res.add(slat);
  }
  const resLight = new THREE.PointLight(0xf6f6f0, 13, 18, 1.8);
  resLight.position.set(0, 3.2, 0.2);
  res.add(resLight);
  const resShade = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.28, 12), mats.matBlackMetal);
  resShade.position.set(0, 3.45, 0.2);
  res.add(resShade);
  const resCord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.76, 6), mats.matBlackMetal);
  resCord.position.set(0, 3.82, 0.2);
  res.add(resCord);

  // Drafting desk + hollow wastebin
  const desk = new THREE.Group();
  desk.position.set(4.1, 0, -3.5);
  const dTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.15), mats.matDarkSlate);
  dTop.position.y = 0.78;
  desk.add(dTop);
  for (const lx of [-1.05, 1.05]) for (const lz of [-0.45, 0.45]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.08), mats.matBlackMetal);
    leg.position.set(lx, 0.39, lz);
    desk.add(leg);
  }
  const wastebin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.2, 0.42, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x32323c, roughness: 0.5, metalness: 0.45, side: THREE.DoubleSide })
  );
  wastebin.position.set(-0.75, 0.21, 0.42);
  desk.add(wastebin);
  res.add(desk);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.92, 1.0), mats.matDarkSlate);
  counter.position.set(-4.4, 0.46, -2.0);
  counter.receiveShadow = true;
  res.add(counter);

  // Bookshelf with open reading ledge for keycard_stub
  const shelf = new THREE.Group();
  shelf.position.set(-6.05, 0, 1.8);
  const sFrame = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.5, 2.4), mats.matBlackMetal);
  sFrame.position.y = 1.25;
  shelf.add(sFrame);
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.8), mats.matDarkSlate);
  ledge.position.set(0.48, 1.02, 0);
  shelf.add(ledge);
  for (let row = 0; row < 4; row++) {
    for (let b = 0; b < 6; b++) {
      if (row === 1 && (b === 2 || b === 3)) continue;
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.28 + (b % 3) * 0.05, 0.14),
        b % 2 === 0 ? sharedBookDarkMat : sharedBookLightMat
      );
      book.position.set(0.22, 0.45 + row * 0.56, -0.78 + b * 0.28);
      shelf.add(book);
    }
  }
  res.add(shelf);

  const table = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.46, 1.05), mats.matDarkSlate);
  table.position.set(-0.4, 0.23, 0.5);
  res.add(table);
  const sofa = new THREE.Group();
  sofa.position.set(-0.4, 0, 2.2);
  const sSeat = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.42, 0.9), mats.matBlackMetal);
  sSeat.position.y = 0.25;
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.6, 0.22), mats.matBlackMetal);
  sBack.position.set(0, 0.62, 0.34);
  sofa.add(sSeat, sBack);
  res.add(sofa);

  // ======================== 3. TRANSIT (Underground Metro & Abandoned Tunnel) ========================
  const tr = locationGroups.transit;
  const tileMat = new THREE.MeshStandardMaterial({ map: textures.metroTileMap, roughness: 0.38, metalness: 0.12 });
  // Track bed (y = -0.35)
  const trackFloor = new THREE.Mesh(new THREE.PlaneGeometry(24, 10), new THREE.MeshStandardMaterial({ color: 0x1e1e24, roughness: 0.72 }));
  trackFloor.rotation.x = -Math.PI / 2;
  trackFloor.position.set(0, -0.35, -3.6);
  tr.add(trackFloor);
  // Steel rails
  for (const rz of [-2.4, -4.4]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(24, 0.08, 0.12), mats.matSilver);
    rail.position.set(0, -0.3, rz);
    tr.add(rail);
  }
  // Raised passenger platform (z: 0.2 -> 8.0, top y = 0.25)
  const platform = new THREE.Mesh(new THREE.BoxGeometry(20, 0.6, 7.8), new THREE.MeshStandardMaterial({ map: textures.concreteMap, color: 0xbcbcc2, roughness: 0.56 }));
  platform.position.set(0, -0.05, 4.1);
  platform.receiveShadow = true;
  tr.add(platform);
  // Bright edge safety strip
  const edgeStrip = new THREE.Mesh(new THREE.BoxGeometry(20, 0.02, 0.24), mats.matPaper);
  edgeStrip.position.set(0, 0.26, 0.32);
  tr.add(edgeStrip);

  // Tiled station walls & ceiling
  addBoxWall(tr, 0, 2.2, -7.8, 20, 4.8, 0.35, tileMat);
  addBoxWall(tr, 0, 2.2, 7.8, 20, 4.8, 0.35, tileMat);
  addBoxWall(tr, -9.8, 2.2, 0, 0.35, 4.8, 16, tileMat);
  addBoxWall(tr, 9.8, 2.2, 0, 0.35, 4.8, 16, tileMat);
  const trCeil = new THREE.Mesh(new THREE.PlaneGeometry(20, 16), new THREE.MeshStandardMaterial({ color: 0x222228, roughness: 0.9 }));
  trCeil.rotation.x = Math.PI / 2;
  trCeil.position.y = 4.6;
  tr.add(trCeil);

  // Structural platform pillars
  for (const px of [-4.2, 0.8, 5.6]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.4, 0.75), mats.matBlackMetal);
    pil.position.set(px, 2.45, 2.4);
    tr.add(pil);
  }

  // Metro station banner
  const metroSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 1.0),
    new THREE.MeshBasicMaterial({ map: makeSign('LIGNE 14 · GAUDRIOT', 'DIRECTION: HALDEN ANNEX', false) })
  );
  metroSign.position.set(0, 2.8, -7.55);
  tr.add(metroSign);

  // Fluorescent overhead strip bank (one flickers subtly!)
  for (const lx of [-5.5, 0, 5.5]) {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.22), mats.matGlowWhite);
    tube.position.set(lx, 4.2, 3.6);
    tr.add(tube);
    const tl = new THREE.PointLight(0xeef2f6, 10, 16, 1.8);
    tl.position.set(lx, 3.9, 3.6);
    tr.add(tl);
    if (lx === 5.5) flickerLights.push(tl);
  }

  // Phantom Express Subway Train rolling across track bed
  const subwayTrainGroup = new THREE.Group();
  subwayTrainGroup.position.set(-28, 0.75, -3.4);
  for (let c = 0; c < 3; c++) {
    const car = new THREE.Group();
    car.position.x = -c * 7.4;
    car.add(new THREE.Mesh(new THREE.BoxGeometry(7.0, 2.2, 2.6), mats.matDarkSlate));
    const swin = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.72, 2.66), mats.matGlowWhite);
    swin.position.y = 0.28;
    car.add(swin);
    subwayTrainGroup.add(car);
  }
  const trainLight = new THREE.PointLight(0xf6f6f0, 11, 16, 1.8);
  trainLight.position.set(3.8, 0.2, 0.8);
  subwayTrainGroup.add(trainLight);
  tr.add(subwayTrainGroup);

  // Tunnel Relay Breaker Panel
  const rPos = PUZZLE_OBJECTS[0].position;
  const rBox = new THREE.Group();
  rBox.position.set(rPos.x, rPos.y, rPos.z);
  const rBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 0.4), mats.matBlackMetal);
  rBody.position.y = 0.9;
  rBox.add(rBody);
  const rScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.56),
    new THREE.MeshBasicMaterial({ map: makeSign('RELAY PANEL', '4-BREAKER BYPASS', false) })
  );
  rScreen.position.set(0, 1.32, -0.22);
  rScreen.rotation.y = Math.PI;
  rBox.add(rScreen);
  const relayLed = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.1), new THREE.MeshBasicMaterial({ color: 0x777780 }));
  relayLed.position.set(0, 1.76, -0.18);
  rBox.add(relayLed);
  tr.add(rBox);
  addSteam(tr, 8.0, 0.25, 1.2, 3);

  // ======================== 4. CORPORATE (Meridian Halden HQ · Lab 03) ========================
  const corp = locationGroups.corporate;
  const tiMat = new THREE.MeshStandardMaterial({ map: textures.titaniumMap, roughness: 0.42, metalness: 0.55 });
  const cFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 16),
    new THREE.MeshStandardMaterial({ map: textures.concreteMap, color: 0xd0d0d6, roughness: 0.5, metalness: 0.22 })
  );
  cFloor.rotation.x = -Math.PI / 2;
  cFloor.receiveShadow = true;
  corp.add(cFloor);
  addBoxWall(corp, 0, 2.2, -7.8, 18, 4.4, 0.3, tiMat);
  addBoxWall(corp, 0, 2.2, 7.8, 18, 4.4, 0.3, tiMat);
  addBoxWall(corp, -9.1, 2.2, 0, 0.3, 4.4, 16, tiMat);
  addBoxWall(corp, 9.1, 2.2, 0, 0.3, 4.4, 16, tiMat);
  const cCeil = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), new THREE.MeshStandardMaterial({ color: 0x1e1e26, roughness: 0.88 }));
  cCeil.rotation.x = Math.PI / 2;
  cCeil.position.y = 4.4;
  corp.add(cCeil);

  const labSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 0.96),
    new THREE.MeshBasicMaterial({ map: makeSign('MERIDIAN HALDEN', 'RESTRICTED LAB 03 · BLACK VEIL', true) })
  );
  labSign.position.set(0, 3.0, -7.58);
  corp.add(labSign);
  const cTube = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.08, 0.24), mats.matGlowWhite);
  cTube.position.set(0, 4.0, -1.6);
  corp.add(cTube);
  const cLight = new THREE.PointLight(0xeef2f6, 15, 20, 1.8);
  cLight.position.set(0, 3.7, -1.4);
  corp.add(cLight);

  // Clinical exam table
  const exam = new THREE.Group();
  exam.position.set(-1.6, 0, -1.0);
  const eTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 2.4), mats.matSilver);
  eTop.position.y = 0.88;
  exam.add(eTop);
  for (const lx of [-0.46, 0.46]) for (const lz of [-0.95, 0.95]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.88, 8), mats.matBlackMetal);
    leg.position.set(lx, 0.44, lz);
    exam.add(leg);
  }
  corp.add(exam);

  // Specimen cabinet
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.08, 3.1), mats.matDarkSlate);
  cab.position.set(5.0, 0.54, -2.55);
  corp.add(cab);

  // Analog reel-to-reel deck
  const deck = new THREE.Group();
  deck.position.set(-4.8, 0, -2.8);
  const dBase = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.94, 1.8), mats.matBlackMetal);
  dBase.position.y = 0.47;
  deck.add(dBase);
  for (const rz of [-0.34, 0.34]) {
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 14), mats.matSilver);
    reel.rotation.z = Math.PI / 2;
    reel.position.set(0.15, 1.16, rz);
    deck.add(reel);
    tapeReels.push(reel);
  }
  corp.add(deck);

  // Server rack monolith with pulsing monochrome status dots
  const rack = new THREE.Group();
  rack.position.set(-5.3, 0, 2.6);
  rack.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 1.8), mats.matBlackMetal).translateY(1.3));
  for (let row = 0; row < 5; row++) {
    const dot = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 0.26),
      new THREE.MeshBasicMaterial({ color: row % 2 === 0 ? 0xf6f6f0 : 0x6a6a72 })
    );
    dot.position.set(0.77, 0.7 + row * 0.36, -0.4 + (row % 3) * 0.35);
    rack.add(dot);
    serverDots.push(dot);
  }
  corp.add(rack);

  // Cryo-case pedestal
  const cryo = new THREE.Group();
  cryo.position.set(0, 0, -4.8);
  cryo.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.96, 1.1), mats.matBlackMetal).translateY(0.48));
  cryo.add(new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.06, 1.14), mats.matSilver).translateY(0.96));
  corp.add(cryo);

  // ======================== 5. GOVERNMENT (Préfecture Centrale Hall) ========================
  const gov = locationGroups.government;
  const govFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshStandardMaterial({ map: textures.marbleMap, roughness: 0.24, metalness: 0.14 })
  );
  govFloor.rotation.x = -Math.PI / 2;
  govFloor.receiveShadow = true;
  gov.add(govFloor);

  const govWallMat = new THREE.MeshStandardMaterial({ color: 0x52525c, roughness: 0.8 });
  addBoxWall(gov, 0, 3.2, -9.1, 18, 6.4, 0.35, govWallMat);
  addBoxWall(gov, 0, 3.2, 9.1, 18, 6.4, 0.35, govWallMat);
  addBoxWall(gov, -9.1, 3.2, 0, 0.35, 6.4, 18, govWallMat);
  addBoxWall(gov, 9.1, 3.2, 0, 0.35, 6.4, 18, govWallMat);
  const govCeil = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshStandardMaterial({ color: 0x202028, roughness: 0.92 }));
  govCeil.rotation.x = Math.PI / 2;
  govCeil.position.y = 6.4;
  gov.add(govCeil);

  // Monumental colonnade pillars
  for (const [px, pz] of [[-5.2, -3.0], [5.2, -3.0], [-5.2, 2.6], [5.2, 2.6]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 6.4, 14), mats.matSilver);
    col.position.set(px, 3.2, pz);
    col.castShadow = true;
    gov.add(col);
  }
  // Raised marble dais & Executive Lectern
  const dais = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.24, 4.6), mats.matDarkSlate);
  dais.position.set(0, 0.12, -6.5);
  dais.receiveShadow = true;
  gov.add(dais);
  const lectern = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, 0.9), mats.matBlackMetal);
  lectern.position.set(0, 0.82, -5.6);
  gov.add(lectern);
  const govSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 1.15),
    new THREE.MeshBasicMaterial({ map: makeSign('PRÉFECTURE CENTRALE', 'LIBERTÉ · ORDRE · ARCHIVE', false) })
  );
  govSign.position.set(0, 4.2, -8.85);
  gov.add(govSign);

  // Slit vertical cathedral windows & dramatic zenith light
  for (const wx of [-6.0, -3.0, 3.0, 6.0]) {
    const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 4.8), mats.matGlowWhite);
    slit.position.set(wx, 3.0, -8.88);
    gov.add(slit);
  }
  const govLight = new THREE.PointLight(0xf6f6f0, 18, 24, 1.75);
  govLight.position.set(0, 5.4, -2.0);
  gov.add(govLight);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.96, 1.1), mats.matBlackMetal);
  plinth.position.set(4.8, 0.48, 1.2);
  gov.add(plinth);

  // ======================== 6. ROOFTOP (Zenith Spire · Helipad · 340m) ========================
  const roof = locationGroups.rooftop;
  const deckMat = new THREE.MeshStandardMaterial({ map: textures.steelGrateMap, roughness: 0.48, metalness: 0.55 });
  const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(22, 0.4, 22), deckMat);
  roofDeck.position.y = -0.2;
  roofDeck.receiveShadow = true;
  roof.add(roofDeck);

  // Helipad center disc
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 0.08, 9.2),
    new THREE.MeshStandardMaterial({ map: textures.helipadMap, roughness: 0.52, metalness: 0.16 })
  );
  pad.position.set(0, 0.04, 0);
  pad.receiveShadow = true;
  roof.add(pad);

  // Perimeter parapet railings
  for (const [px, pz, w, d] of [
    [0, -10.8, 22, 0.3],
    [0, 10.8, 22, 0.3],
    [-10.8, 0, 0.3, 22],
    [10.8, 0, 0.3, 22],
  ]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), mats.matBlackMetal);
    rail.position.set(px, 0.55, pz);
    roof.add(rail);
  }
  // Compact steel exit lift housing backing rooftop_to_plaza (z = 9.8..10.9)
  const roofLiftCab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 1.0), mats.matBlackMetal);
  roofLiftCab.position.set(0, 1.8, 10.42);
  roof.add(roofLiftCab);
  const roofLiftCap = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.24, 1.25), mats.matDarkSlate);
  roofLiftCap.position.set(0, 3.7, 10.42);
  roof.add(roofLiftCap);

  // Corner beacons
  for (const cx of [-4.4, 4.4]) for (const cz of [-4.4, 4.4]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), beaconMat);
    b.position.set(cx, 0.24, cz);
    roof.add(b);
    beaconMeshes.push(b);
  }
  // Colossal surrounding skyline tips emerging out of storm mist below!
  for (const [tx, tz, w, h] of [
    [-32, -26, 16, 48],
    [32, -24, 18, 56],
    [-28, 28, 16, 44],
    [30, 26, 14, 52],
    [0, -40, 20, 60],
  ]) {
    addMega(roof, tx, -34, tz, w, h, w, true);
  }

  // Radar Mast & Rotating Dish
  const mastBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.4), mats.matBlackMetal);
  mastBase.position.set(0, 0.5, -6.7);
  roof.add(mastBase);
  const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 5.2, 8), mats.matSilver);
  mastPole.position.set(0, 3.6, -6.7);
  roof.add(mastPole);
  const radarDish = new THREE.Group();
  radarDish.position.set(0, 6.2, -6.7);
  radarDish.add(new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 0.18), mats.matGlowWhite));
  radarDish.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.7, 0.24), mats.matBlackMetal));
  roof.add(radarDish);

  // Industrial HVAC turbines with rotating fan blades
  for (const tx of [-5.7, 5.9]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.8, 2.4), mats.matDarkSlate);
    housing.position.set(tx, 0.9, -3.5);
    roof.add(housing);
    const fan = new THREE.Group();
    fan.position.set(tx, 1.85, -3.5);
    fan.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.22), mats.matSilver));
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 1.5), mats.matSilver);
    fan.add(b2);
    roof.add(fan);
    turbineFans.push(fan);
  }
  const roofSpot = new THREE.SpotLight(0xf8f8f2, 18, 32, 0.72, 0.58, 1.65);
  roofSpot.position.set(0, 14, 4);
  roofSpot.target.position.set(0, 0, -2);
  roof.add(roofSpot, roofSpot.target);

  // ======================== 7. SAFEHOUSE (Rue Gaudriot · Cellar Annex) ========================
  const safe = locationGroups.safehouse;
  const safeFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(11.6, 10.2),
    new THREE.MeshStandardMaterial({ map: textures.parquetMap, color: 0xb4b4ba, roughness: 0.62, metalness: 0.08 })
  );
  safeFloor.rotation.x = -Math.PI / 2;
  safeFloor.receiveShadow = true;
  safe.add(safeFloor);

  const safeWallMat = new THREE.MeshStandardMaterial({ map: textures.concreteMap, color: 0x3b3b44, roughness: 0.92 });
  addBoxWall(safe, 0, 1.85, -4.8, 11.4, 3.7, 0.3, safeWallMat);
  addBoxWall(safe, 0, 1.85, 4.8, 11.4, 3.7, 0.3, safeWallMat);
  addBoxWall(safe, -5.6, 1.85, 0, 0.3, 3.7, 9.8, safeWallMat);
  addBoxWall(safe, 5.6, 1.85, 0, 0.3, 3.7, 9.8, safeWallMat);
  const safeCeil = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 10.2), new THREE.MeshStandardMaterial({ color: 0x1a1a20, roughness: 0.95 }));
  safeCeil.rotation.x = Math.PI / 2;
  safeCeil.position.y = 3.7;
  safe.add(safeCeil);

  // Exposed overhead timber/steel beams
  for (const bz of [-2.4, 0, 2.4]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.24, 0.28), mats.matBlackMetal);
    beam.position.set(0, 3.55, bz);
    safe.add(beam);
  }
  const safeLight = new THREE.PointLight(0xf6f6ec, 12, 15, 1.8);
  safeLight.position.set(-1.2, 2.95, -0.6);
  safe.add(safeLight);
  const safeCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 6), mats.matBlackMetal);
  safeCord.position.set(-1.2, 3.32, -0.6);
  safe.add(safeCord);
  const safeBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mats.matGlowWhite);
  safeBulb.position.set(-1.2, 2.96, -0.6);
  safe.add(safeBulb);

  // Radio workbench (-3.8..-1.4, -3.4..-2.2)
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.2), mats.matDarkSlate);
  benchTop.position.set(-2.6, 0.8, -2.8);
  safe.add(benchTop);
  for (const lx of [-3.65, -1.55]) for (const lz of [-3.25, -2.35]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.08), mats.matBlackMetal);
    leg.position.set(lx, 0.4, lz);
    safe.add(leg);
  }
  // Corkboard pin-up sheet on north wall above radio bench
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 0.06), mats.matBlackMetal);
  board.position.set(-2.6, 1.95, -4.6);
  safe.add(board);
  for (const [nx, ny, nw, nh] of [[-3.15, 2.1, 0.46, 0.34], [-2.55, 2.0, 0.38, 0.5], [-2.05, 1.85, 0.42, 0.28]]) {
    const note = new THREE.Mesh(new THREE.PlaneGeometry(nw, nh), mats.matPaper);
    note.position.set(nx, ny, -4.55);
    safe.add(note);
  }
  const safeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.72),
    new THREE.MeshBasicMaterial({ map: makeSign('CONTINGENCY · 18B', 'DO NOT LOG ON MUNICIPAL GRID', false) })
  );
  safeSign.position.set(1.8, 2.4, -4.6);
  safe.add(safeSign);

  // Cot / mattress frame (1.8..4.4, -2.8..-0.8)
  const cotFrame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.32, 1.7), mats.matBlackMetal);
  cotFrame.position.set(3.1, 0.16, -1.8);
  safe.add(cotFrame);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.18, 1.56), new THREE.MeshStandardMaterial({ color: 0xc2c2c6, roughness: 0.92 }));
  mattress.position.set(3.1, 0.4, -1.8);
  safe.add(mattress);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.85), mats.matPaper);
  pillow.position.set(3.92, 0.54, -1.8);
  safe.add(pillow);

  // Canvas storage trunk (-4.6..-3.2, 0.2..1.6)
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.52, 1.2), mats.matDarkSlate);
  trunk.position.set(-3.9, 0.26, 0.9);
  safe.add(trunk);

  // ======================== 8. DRAIN OFFICE (Ligne 14 · Maintenance Office) ========================
  const ops = locationGroups.drain_office;
  const opsFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(11.8, 10.2),
    new THREE.MeshStandardMaterial({ map: textures.concreteMap, color: 0x9c9ca4, roughness: 0.62, metalness: 0.12 })
  );
  opsFloor.rotation.x = -Math.PI / 2;
  opsFloor.receiveShadow = true;
  ops.add(opsFloor);

  const opsWallMat = new THREE.MeshStandardMaterial({ map: textures.concreteMap, color: 0x42424a, roughness: 0.88 });
  addBoxWall(ops, 0, 1.9, -4.8, 11.6, 3.8, 0.3, opsWallMat);
  addBoxWall(ops, 0, 1.9, 4.8, 11.6, 3.8, 0.3, opsWallMat);
  addBoxWall(ops, -5.7, 1.9, 0, 0.3, 3.8, 9.8, opsWallMat);
  addBoxWall(ops, 5.7, 1.9, 0, 0.3, 3.8, 9.8, opsWallMat);
  const opsCeil = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 10.2), new THREE.MeshStandardMaterial({ color: 0x1c1c22, roughness: 0.94 }));
  opsCeil.rotation.x = Math.PI / 2;
  opsCeil.position.y = 3.8;
  ops.add(opsCeil);

  // Ribbed concrete culvert arches along walls
  for (const ax of [-3.2, 0, 3.2]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.38), mats.matBlackMetal);
    rib.position.set(ax, 1.9, -4.6);
    ops.add(rib);
  }
  const opsTube = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.2), mats.matGlowWhite);
  opsTube.position.set(0, 3.5, -0.8);
  ops.add(opsTube);
  const opsLight = new THREE.PointLight(0xeef2f6, 11, 15, 1.8);
  opsLight.position.set(0, 3.25, -0.8);
  ops.add(opsLight);
  flickerLights.push(opsLight);

  const opsSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 0.8),
    new THREE.MeshBasicMaterial({ map: makeSign('SECTOR 06 · DISPATCH', 'OFFLINE SINCE 2046', false) })
  );
  opsSign.position.set(0, 2.55, -4.6);
  ops.add(opsSign);

  // Steel desk (-4.2..-1.6, -3.2..-1.8)
  const oDesk = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 1.3), mats.matDarkSlate);
  oDesk.position.set(-2.9, 0.78, -2.5);
  ops.add(oDesk);
  for (const lx of [-4.0, -1.8]) for (const lz of [-3.0, -2.0]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.1), mats.matBlackMetal);
    leg.position.set(lx, 0.39, lz);
    ops.add(leg);
  }
  // Filing cabinet (2.8..4.6, -3.8..-2.6)
  const fCab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.12, 1.1), mats.matBlackMetal);
  fCab.position.set(3.7, 0.56, -3.2);
  ops.add(fCab);
  for (let dr = 0; dr < 3; dr++) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.04), mats.matSilver);
    strip.position.set(3.7, 0.28 + dr * 0.34, -2.63);
    ops.add(strip);
  }
  // Concrete supply crate (-4.8..-3.4, 0.4..1.8)
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.62, 1.3), mats.matDarkSlate);
  crate.position.set(-4.1, 0.31, 1.1);
  ops.add(crate);
  addSteam(ops, 4.4, 0, -0.6, 2);

  // ======================== 9. ARCHIVE VAULT (Préfecture · Sealed Vault 09) ========================
  const vlt = locationGroups.archive_vault;
  const vltFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(13.4, 12.2),
    new THREE.MeshStandardMaterial({ map: textures.marbleMap, color: 0xc2c2c8, roughness: 0.28, metalness: 0.16 })
  );
  vltFloor.rotation.x = -Math.PI / 2;
  vltFloor.receiveShadow = true;
  vlt.add(vltFloor);

  const vltWallMat = new THREE.MeshStandardMaterial({ map: textures.brutalistMap, color: 0x44444e, roughness: 0.8 });
  addBoxWall(vlt, 0, 2.35, -5.8, 13.4, 4.7, 0.35, vltWallMat);
  addBoxWall(vlt, 0, 2.35, 5.8, 13.4, 4.7, 0.35, vltWallMat);
  addBoxWall(vlt, -6.5, 2.35, 0, 0.35, 4.7, 12.0, vltWallMat);
  addBoxWall(vlt, 6.5, 2.35, 0, 0.35, 4.7, 12.0, vltWallMat);
  const vltCeil = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 12.2), new THREE.MeshStandardMaterial({ color: 0x18181f, roughness: 0.92 }));
  vltCeil.rotation.x = Math.PI / 2;
  vltCeil.position.y = 4.7;
  vlt.add(vltCeil);

  const vltSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 0.92),
    new THREE.MeshBasicMaterial({ map: makeSign('SEALED VAULT 09', 'COHORT FOURTEEN · RESTRICTED', true) })
  );
  vltSign.position.set(0, 3.3, -5.58);
  vlt.add(vltSign);
  const vltLight = new THREE.PointLight(0xf6f6f0, 14, 18, 1.8);
  vltLight.position.set(0, 4.0, -1.6);
  vlt.add(vltLight);
  const vltStrip = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.24), mats.matGlowWhite);
  vltStrip.position.set(0, 4.35, -1.6);
  vlt.add(vltStrip);

  // Rolling steel archive stacks flanking west & east
  for (const sx of [-4.5, 4.5]) {
    const stack = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.2, 4.4), mats.matBlackMetal);
    stack.position.set(sx, 1.6, -1.5);
    vlt.add(stack);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.34, 0.56),
          (row + col) % 2 === 0 ? sharedBookLightMat : sharedBookDarkMat
        );
        box.position.set(sx + (sx < 0 ? 0.67 : -0.67), 0.55 + row * 0.68, -3.1 + col * 0.8);
        vlt.add(box);
      }
    }
  }

  // Central microfilm pedestal (-1.0..1.0, -3.4..-2.2)
  const microPed = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.92, 1.1), mats.matBlackMetal);
  microPed.position.set(0, 0.46, -2.8);
  vlt.add(microPed);
  const microTop = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.06, 1.16), mats.matSilver);
  microTop.position.set(0, 0.92, -2.8);
  vlt.add(microTop);

  // Build Paris 2054 major map expansions (boulevard, seine_quai, industrial_yard, press_loft, skyline rings)
  const cityExpansion = buildAllCityExpansions(
    locationGroups,
    textures,
    mats,
    makeSign,
    rippleTimeUniform,
    isSoftwareGl,
    secondaryLights,
    beaconMeshes,
    beaconMat,
    flickerLights,
    steamPuffs
  );

  // ======================== TERMINALS, DOORS, EVIDENCE, CHARACTERS ========================
  for (const term of TERMINALS) {
    const tGroup = new THREE.Group();
    tGroup.position.set(term.position.x, term.position.y, term.position.z);
    tGroup.rotation.y = term.rotationY;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.95, 0.42), mats.matBlackMetal);
    plinth.position.y = 0.98;
    tGroup.add(plinth);
    const screenTitle =
      term.mode === 'districts'
        ? 'SECTOR INDEX'
        : term.mode === 'transit_logs'
          ? 'TELEMETRY'
          : term.mode === 'office_logs'
            ? 'DISPATCH LOG'
            : term.mode === 'archive_logs'
              ? 'VAULT INDEX'
              : term.mode === 'press_logs'
                ? 'PRESS WIRE'
                : term.mode === 'newsroom_logs'
                  ? 'DRAFT CACHE'
                  : 'CORE LOG';
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.88),
      new THREE.MeshBasicMaterial({ map: makeSign(screenTitle, 'INTERACT [E]', false) })
    );
    screen.position.set(0, 1.32, 0.23);
    tGroup.add(screen);
    tGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.05), mats.matGlowWhite).translateY(1.88).translateZ(0.23));
    const pl = new THREE.PointLight(0xf0f0ec, 5.5, 8, 1.9);
    pl.position.set(0, 1.4, 0.7);
    tGroup.add(pl);
    locationGroups[term.location].add(tGroup);
  }

  for (const def of DOORS) {
    const group = new THREE.Group();
    group.position.set(def.position.x, def.position.y, def.position.z);
    group.rotation.y = def.rotationY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.6, 0.22), mats.matBlackMetal);
    frame.position.y = 1.3;
    group.add(frame);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 2.42, 0.24),
      new THREE.MeshStandardMaterial({ color: def.isElevator ? 0x565660 : 0x3b3b44, roughness: 0.46, metalness: def.isElevator ? 0.65 : 0.28 })
    );
    panel.position.y = 1.24;
    group.add(panel);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.28), mats.matSilver);
    handle.position.set(0.46, 1.05, 0.05);
    group.add(handle);
    const statusLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.1, 0.26),
      new THREE.MeshBasicMaterial({ color: def.lockedBy ? 0x777780 : 0xd2d4ce })
    );
    statusLight.position.set(0, 2.7, 0.04);
    group.add(statusLight);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.68, 0.44),
      new THREE.MeshBasicMaterial({ map: makeSign(def.signTitle, def.signSub, !def.lockedBy) })
    );
    sign.position.set(0, 3.04, 0.14);
    group.add(sign);
    locationGroups[def.location].add(group);
    doorRigs.push({ def, group, statusLight });
  }

  for (const ev of EVIDENCE_LIST) {
    const group = new THREE.Group();
    group.position.set(ev.position.x, ev.position.y, ev.position.z);
    group.add(createEvidencePropMesh(ev, mats));
    const glowRing = new THREE.Mesh(sharedGlowRingGeo, evidenceGlowMat);
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = 0.03;
    group.add(glowRing);
    locationGroups[ev.location].add(group);
    evidenceRigs.push({ def: ev, group, glowRing });
  }

  for (const def of CHARACTERS) {
    const coatColor =
      def.coatStyle === 'lab'
        ? 0xdcdcd8
        : def.coatStyle === 'suit'
          ? 0x26262e
          : def.coatStyle === 'cardigan'
            ? 0x5c5c68
            : def.coatStyle === 'uniform'
              ? 0x484854
              : 0x3b3b46;
    const h = createHumanoid(
      coatColor,
      0xcacbc6,
      !!def.hasHat,
      def.heightScale ?? 1.0,
      mats,
      sharedContactShadowMat,
      def.coatStyle !== 'lab'
    );
    h.root.position.set(def.position.x, def.position.y, def.position.z);
    h.root.rotation.y = def.rotationY;
    locationGroups[def.location].add(h.root);
    characterRigs.push({
      def,
      group: h.root,
      headGroup: h.headGroup,
      torso: h.torso,
      leftArm: h.leftArm,
      rightArm: h.rightArm,
      leftLeg: h.leftLeg,
      rightLeg: h.rightLeg,
      phase: Math.random() * Math.PI * 2,
      patrolIdx: 0,
      waitTimer: 0,
      pos: new THREE.Vector3(def.position.x, def.position.y, def.position.z),
      yaw: def.rotationY,
    });
  }

  // Articulated Player Character (Inspector Julien Vasseur)
  const playerRig = createHumanoid(0x2d2d36, 0xd0d0cc, true, 1.0, mats, sharedContactShadowMat, true);
  scene.add(playerRig.root);

  return {
    locationGroups,
    evidenceRigs,
    characterRigs,
    doorRigs,
    rainMesh,
    rainPositions,
    tapeReels,
    steamPuffs,
    monorailGroup,
    cruiserGroup,
    subwayTrainGroup,
    droneGroup,
    radarDish,
    turbineFans,
    beaconMeshes,
    beaconMat,
    flickerLights,
    secondaryLights,
    serverDots,
    relayLed,
    playerRig,
    evidenceGlowMat,
    rainMaxCount,
    cityExpansion,
  };
}
