import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

export interface TexturePack {
  cobbleMap: THREE.CanvasTexture;
  cobbleRough: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  facadeMap: THREE.CanvasTexture;
  brutalistMap: THREE.CanvasTexture;
  parquetMap: THREE.CanvasTexture;
  concreteMap: THREE.CanvasTexture;
  metroTileMap: THREE.CanvasTexture;
  titaniumMap: THREE.CanvasTexture;
  marbleMap: THREE.CanvasTexture;
  helipadMap: THREE.CanvasTexture;
  steelGrateMap: THREE.CanvasTexture;
  blindsMap: THREE.CanvasTexture;
  steamTex: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

export function createNoirTextures(maxAnisotropy: number): TexturePack {
  const created: THREE.Texture[] = [];

  const finishTex = (c: HTMLCanvasElement, rx = 1, ry = 1, srgb = true) => {
    const tex = new THREE.CanvasTexture(c);
    if (rx !== 1 || ry !== 1) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
    } else {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    }
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    created.push(tex);
    return tex;
  };

  // 1. Wet Paris Cobblestones (Albedo + Puddle Roughness + Bump Map)
  const [cCanvas, cCtx] = createCanvas(512, 512);
  const [rCanvas, rCtx] = createCanvas(512, 512);
  const [bpCanvas, bpCtx] = createCanvas(512, 512);
  cCtx.fillStyle = '#18181e';
  cCtx.fillRect(0, 0, 512, 512);
  rCtx.fillStyle = '#a0a0a0';
  rCtx.fillRect(0, 0, 512, 512);
  bpCtx.fillStyle = '#141414';
  bpCtx.fillRect(0, 0, 512, 512);

  const rows = 16;
  const cols = 10;
  const cellH = 512 / rows;
  const cellW = 512 / cols;
  for (let row = 0; row < rows; row++) {
    const offset = row % 2 === 0 ? 0 : cellW * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cellW + offset;
      const y = row * cellH;
      const hash = ((row * 37 + col * 19) & 63) / 63;
      const shade = 54 + Math.round(hash * 52);
      cCtx.fillStyle = `rgb(${shade},${shade},${shade + 3})`;
      cCtx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
      const rough = 158 + Math.round(hash * 70);
      rCtx.fillStyle = `rgb(${rough},${rough},${rough})`;
      rCtx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);
      const bVal = 175 + Math.round(hash * 70);
      bpCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bpCtx.fillRect(x + 3, y + 3, cellW - 6, cellH - 6);
      cCtx.fillStyle = 'rgba(255,255,255,0.09)';
      cCtx.fillRect(x + 2, y + 2, cellW - 4, 2);
    }
  }
  const puddles = [
    { x: 130, y: 120, rx: 120, ry: 78 },
    { x: 372, y: 318, rx: 140, ry: 92 },
    { x: 242, y: 446, rx: 112, ry: 60 },
  ];
  for (const p of puddles) {
    const grad = rCtx.createRadialGradient(p.x, p.y, 12, p.x, p.y, Math.max(p.rx, p.ry));
    grad.addColorStop(0, '#4a4a4a');
    grad.addColorStop(0.68, '#686868');
    grad.addColorStop(1, 'rgba(180,180,180,0)');
    rCtx.fillStyle = grad;
    rCtx.beginPath();
    rCtx.ellipse(p.x, p.y, p.rx, p.ry, 0.25, 0, Math.PI * 2);
    rCtx.fill();

    const bGrad = bpCtx.createRadialGradient(p.x, p.y, 10, p.x, p.y, Math.max(p.rx, p.ry));
    bGrad.addColorStop(0, '#808080');
    bGrad.addColorStop(1, 'rgba(128,128,128,0)');
    bpCtx.fillStyle = bGrad;
    bpCtx.beginPath();
    bpCtx.ellipse(p.x, p.y, p.rx, p.ry, 0.25, 0, Math.PI * 2);
    bpCtx.fill();
  }
  const cobbleMap = finishTex(cCanvas, 6, 8, true);
  const cobbleRough = finishTex(rCanvas, 6, 8, false);
  const cobbleBump = finishTex(bpCanvas, 6, 8, false);

  // 2. Haussmann Parisian Stone Facade
  const [fCanvas, fCtx] = createCanvas(512, 512);
  fCtx.fillStyle = '#3c3c44';
  fCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    fCtx.fillStyle = y % 64 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.16)';
    fCtx.fillRect(0, y, 512, 2);
    for (let x = y % 64 === 0 ? 0 : 32; x < 512; x += 64) {
      fCtx.fillStyle = 'rgba(0,0,0,0.22)';
      fCtx.fillRect(x, y, 2, 32);
    }
  }
  for (let i = 0; i < 40; i++) {
    const sx = (i * 19.3) % 512;
    const g = fCtx.createLinearGradient(sx, 0, sx, 170 + (i % 5) * 35);
    g.addColorStop(0, 'rgba(0,0,0,0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    fCtx.fillStyle = g;
    fCtx.fillRect(sx, 0, 4 + (i % 4) * 3, 210);
  }
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const wx = 44 + col * 156;
      const wy = 48 + row * 236;
      const lit = (row === 0 && col === 1) || (row === 1 && col === 2) || (row === 1 && col === 0);
      fCtx.fillStyle = lit ? '#ecece6' : '#0a0a0e';
      fCtx.fillRect(wx, wy, 76, 134);
      if (lit) {
        fCtx.fillStyle = 'rgba(0,0,0,0.28)';
        for (let sl = wy + 12; sl < wy + 128; sl += 14) {
          fCtx.fillRect(wx, sl, 76, 4);
        }
      }
      fCtx.fillStyle = '#18181e';
      fCtx.fillRect(wx + 36, wy, 4, 134);
      fCtx.fillRect(wx, wy + 64, 76, 4);
      fCtx.fillStyle = '#101014';
      fCtx.fillRect(wx - 10, wy + 124, 96, 16);
      for (let bx = wx - 6; bx < wx + 84; bx += 12) {
        fCtx.fillRect(bx, wy + 104, 3, 22);
      }
      fCtx.fillStyle = 'rgba(255,255,255,0.22)';
      fCtx.fillRect(wx - 12, wy - 10, 100, 6);
    }
  }
  const facadeMap = finishTex(fCanvas, 1, 1, true);

  // 3. Brutalist Vertical Megastructure Facade
  const [mCanvas, mCtx] = createCanvas(512, 512);
  mCtx.fillStyle = '#25252c';
  mCtx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) {
    mCtx.fillStyle = '#44444e';
    mCtx.fillRect(x, 0, 14, 512);
    mCtx.fillStyle = 'rgba(255,255,255,0.14)';
    mCtx.fillRect(x + 12, 0, 2, 512);
  }
  for (let y = 16; y < 512; y += 28) {
    for (let x = 18; x < 512; x += 64) {
      const litChance = (y * 17 + x * 31) % 100;
      mCtx.fillStyle = litChance > 89 ? '#f2f2ed' : litChance > 74 ? '#a4a4aa' : '#09090d';
      mCtx.fillRect(x, y, 42, 8);
    }
  }
  const brutalistMap = finishTex(mCanvas, 1, 1, true);

  // 4. Monochrome Hardwood Parquet (Residential)
  const [pCanvas, pCtx] = createCanvas(512, 512);
  pCtx.fillStyle = '#2f2f36';
  pCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 8; j++) {
      const s = 50 + ((i * 19 + j * 11) % 44);
      pCtx.fillStyle = `rgb(${s},${s},${s + 2})`;
      pCtx.fillRect(j * 64 + 1, i * 32 + 1, 62, 30);
      pCtx.fillStyle = 'rgba(255,255,255,0.06)';
      pCtx.fillRect(j * 64 + 1, i * 32 + 1, 62, 2);
    }
  }
  const parquetMap = finishTex(pCanvas, 3, 3, true);

  // 5. Raw Shuttered Concrete (Corporate / Archive)
  const [bCanvas, bCtx] = createCanvas(512, 512);
  bCtx.fillStyle = '#383842';
  bCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1100; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 512;
    const v = 40 + Math.random() * 48;
    bCtx.fillStyle = `rgba(${v},${v},${v + 2},0.35)`;
    bCtx.fillRect(gx, gy, 3 + Math.random() * 14, 2 + Math.random() * 4);
  }
  bCtx.fillStyle = 'rgba(0,0,0,0.48)';
  bCtx.fillRect(0, 170, 512, 3);
  bCtx.fillRect(0, 340, 512, 3);
  bCtx.fillRect(256, 0, 3, 512);
  bCtx.fillStyle = '#0e0e12';
  for (const ty of [85, 255, 425]) {
    for (const tx of [64, 192, 320, 448]) {
      bCtx.beginPath();
      bCtx.arc(tx, ty, 4, 0, Math.PI * 2);
      bCtx.fill();
    }
  }
  const concreteMap = finishTex(bCanvas, 2, 2, true);

  // 6. Paris Metro Ceramic Tiles (Underground Transit)
  const [mtCanvas, mtCtx] = createCanvas(512, 512);
  mtCtx.fillStyle = '#b4b4b0';
  mtCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    const off = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = -32; x < 512; x += 64) {
      const hash = ((y * 13 + x * 7) & 31) / 31;
      const tone = 110 + Math.round(hash * 62);
      mtCtx.fillStyle = `rgb(${tone},${tone},${tone + 2})`;
      mtCtx.fillRect(x + off + 2, y + 2, 60, 28);
      mtCtx.fillStyle = 'rgba(255,255,255,0.22)';
      mtCtx.fillRect(x + off + 2, y + 2, 60, 3);
    }
  }
  // Grime band near bottom
  const mg = mtCtx.createLinearGradient(0, 320, 0, 512);
  mg.addColorStop(0, 'rgba(0,0,0,0)');
  mg.addColorStop(1, 'rgba(0,0,0,0.48)');
  mtCtx.fillStyle = mg;
  mtCtx.fillRect(0, 320, 512, 192);
  const metroTileMap = finishTex(mtCanvas, 4, 1, true);

  // 7. Brushed Titanium Corporate Panels (Meridian Halden HQ)
  const [tiCanvas, tiCtx] = createCanvas(512, 512);
  tiCtx.fillStyle = '#5a5a64';
  tiCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 128) {
    for (let x = 0; x < 512; x += 128) {
      const g = tiCtx.createLinearGradient(x, y, x + 128, y + 128);
      g.addColorStop(0, '#6a6a74');
      g.addColorStop(1, '#44444c');
      tiCtx.fillStyle = g;
      tiCtx.fillRect(x + 2, y + 2, 124, 124);
      tiCtx.strokeStyle = 'rgba(255,255,255,0.18)';
      tiCtx.strokeRect(x + 6, y + 6, 116, 116);
    }
  }
  const titaniumMap = finishTex(tiCanvas, 3, 2, true);

  // 8. Monumental Monochrome Marble Floor (Préfecture Hall)
  const [maCanvas, maCtx] = createCanvas(512, 512);
  maCtx.fillStyle = '#2a2a32';
  maCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      const white = ((x / 64 + y / 64) % 2) === 0;
      maCtx.fillStyle = white ? '#c8c8c4' : '#26262e';
      maCtx.fillRect(x + 1, y + 1, 62, 62);
      maCtx.fillStyle = white ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)';
      maCtx.fillRect(x + 6, y + 18, 50, 2);
      maCtx.fillRect(x + 14, y + 40, 34, 2);
    }
  }
  const marbleMap = finishTex(maCanvas, 4, 4, true);

  // 9. Rooftop Helipad Emblem
  const [hCanvas, hCtx] = createCanvas(512, 512);
  hCtx.fillStyle = '#2c2c34';
  hCtx.fillRect(0, 0, 512, 512);
  hCtx.strokeStyle = '#f2f2ee';
  hCtx.lineWidth = 18;
  hCtx.beginPath();
  hCtx.arc(256, 256, 210, 0, Math.PI * 2);
  hCtx.stroke();
  hCtx.lineWidth = 6;
  hCtx.setLineDash([18, 12]);
  hCtx.beginPath();
  hCtx.arc(256, 256, 178, 0, Math.PI * 2);
  hCtx.stroke();
  hCtx.setLineDash([]);
  hCtx.fillStyle = '#f4f4f0';
  hCtx.fillRect(166, 140, 34, 232);
  hCtx.fillRect(312, 140, 34, 232);
  hCtx.fillRect(166, 239, 180, 34);
  const helipadMap = finishTex(hCanvas, 1, 1, true);

  // 10. Steel Rooftop Deck Grating
  const [sgCanvas, sgCtx] = createCanvas(256, 256);
  sgCtx.fillStyle = '#2c2c34';
  sgCtx.fillRect(0, 0, 256, 256);
  sgCtx.strokeStyle = 'rgba(255,255,255,0.16)';
  sgCtx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 32) {
    sgCtx.beginPath();
    sgCtx.moveTo(i, 0);
    sgCtx.lineTo(i, 256);
    sgCtx.stroke();
    sgCtx.beginPath();
    sgCtx.moveTo(0, i);
    sgCtx.lineTo(256, i);
    sgCtx.stroke();
  }
  const steelGrateMap = finishTex(sgCanvas, 5, 5, true);

  // 11. Venetian Blind Floor Light Projection
  const [vCanvas, vCtx] = createCanvas(512, 512);
  vCtx.clearRect(0, 0, 512, 512);
  for (let s = 0; s < 12; s++) {
    const y = 32 + s * 38;
    const grad = vCtx.createLinearGradient(0, y, 512, y);
    grad.addColorStop(0, 'rgba(248,248,244,0)');
    grad.addColorStop(0.16, 'rgba(248,248,244,0.38)');
    grad.addColorStop(0.76, 'rgba(248,248,244,0.24)');
    grad.addColorStop(1, 'rgba(248,248,244,0)');
    vCtx.fillStyle = grad;
    vCtx.fillRect(0, y, 512, 18);
  }
  const blindsMap = new THREE.CanvasTexture(vCanvas);
  blindsMap.colorSpace = THREE.SRGBColorSpace;
  created.push(blindsMap);

  // 12. Steam puff + Contact shadow
  const [stCanvas, stCtx] = createCanvas(128, 128);
  const stg = stCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  stg.addColorStop(0, 'rgba(235,235,232,0.42)');
  stg.addColorStop(0.5, 'rgba(180,180,182,0.16)');
  stg.addColorStop(1, 'rgba(120,120,124,0)');
  stCtx.fillStyle = stg;
  stCtx.fillRect(0, 0, 128, 128);
  const steamTex = new THREE.CanvasTexture(stCanvas);
  created.push(steamTex);

  const [sCanvas, sCtx] = createCanvas(128, 128);
  const sg = sCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  sg.addColorStop(0, 'rgba(0,0,0,0.78)');
  sg.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = sg;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(sCanvas);
  created.push(contactShadow);

  return {
    cobbleMap,
    cobbleRough,
    cobbleBump,
    facadeMap,
    brutalistMap,
    parquetMap,
    concreteMap,
    metroTileMap,
    titaniumMap,
    marbleMap,
    helipadMap,
    steelGrateMap,
    blindsMap,
    steamTex,
    contactShadow,
    dispose: () => created.forEach((t) => t.dispose()),
  };
}

export function createSignTexture(text: string, subText?: string, inverted = false): THREE.CanvasTexture {
  const [c, ctx] = createCanvas(512, 160);
  ctx.fillStyle = inverted ? '#f2f2ef' : '#09090d';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = inverted ? '#121216' : 'rgba(242,242,239,0.72)';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 492, 140);
  ctx.fillStyle = inverted ? '#09090c' : '#f6f6f2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText(text, 256, subText ? 64 : 82);
  if (subText) {
    ctx.fillStyle = inverted ? '#383840' : 'rgba(242,242,239,0.8)';
    ctx.font = '600 20px monospace';
    ctx.fillText(subText, 256, 114);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
