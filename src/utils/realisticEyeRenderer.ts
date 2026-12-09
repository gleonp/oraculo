import { CrueltyLevel } from '../firebase';

export interface EyeThemePalette {
  limbusOuter: string;
  irisDeep: string;
  irisMid: string;
  irisFiberLight: string;
  irisFiberWarm: string;
  collarette: string;
  cyberAccent: string;
  causticColor: string;
  retinalGlow: string;
  veinAlpha: number;
  scleraTint: string;
}

const EYE_PALETTES: Record<CrueltyLevel, EyeThemePalette> = {
  LEVE: {
    limbusOuter: '#0a0514',
    irisDeep: '#26143d',
    irisMid: '#6b3a5b',
    irisFiberLight: '#e2a96e',
    irisFiberWarm: '#c084fc',
    collarette: '#fde68a',
    cyberAccent: '#38bdf8',
    causticColor: 'rgba(245, 188, 108, 0.42)',
    retinalGlow: 'rgba(192, 38, 211, 0.24)',
    veinAlpha: 0.34,
    scleraTint: '#cbc4d2',
  },
  MORDAZ: {
    limbusOuter: '#040b14',
    irisDeep: '#0d2638',
    irisMid: '#1c5f73',
    irisFiberLight: '#7dd3fc',
    irisFiberWarm: '#a5b4fc',
    collarette: '#e0f2fe',
    cyberAccent: '#f43f5e',
    causticColor: 'rgba(103, 232, 249, 0.46)',
    retinalGlow: 'rgba(6, 182, 212, 0.28)',
    veinAlpha: 0.44,
    scleraTint: '#c2cbd4',
  },
  DEVASTADOR: {
    limbusOuter: '#0e0205',
    irisDeep: '#360812',
    irisMid: '#7f1d22',
    irisFiberLight: '#fb7185',
    irisFiberWarm: '#f59e0b',
    collarette: '#fde047',
    cyberAccent: '#22d3ee',
    causticColor: 'rgba(251, 146, 60, 0.48)',
    retinalGlow: 'rgba(225, 29, 72, 0.38)',
    veinAlpha: 0.62,
    scleraTint: '#c9bcbf',
  },
};

// Deterministic pseudo-random generator so iris fibers & capillaries stay organic and consistent
function createSeededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface RealisticEyeAssets {
  irisTextures: Record<CrueltyLevel, HTMLCanvasElement>;
  veinsCanvas: HTMLCanvasElement;
  lidMetalCanvas: HTMLCanvasElement;
  cornerGlowCanvas: HTMLCanvasElement;
  causticTextures: Record<CrueltyLevel, HTMLCanvasElement>;
  corneaOverlays: Record<CrueltyLevel, HTMLCanvasElement>;
  caruncleCanvas: HTMLCanvasElement;
  hingeCanvas: HTMLCanvasElement;
  socketShadowCanvas: HTMLCanvasElement;
}

/**
 * Pre-bakes ultra-detailed procedural iris textures (stromal fibers, Fuchs' crypts,
 * contraction furrows, pigment flecks, limbal ring, and subtle Kiroshi-style cyber engravings),
 * a branching scleral capillary network, a brushed weathered titanium-carbon metal surface,
 * and static optical shadow/specular overlays so runtime frames avoid shadowBlur & redundant gradients.
 */
export function createRealisticEyeAssets(): RealisticEyeAssets {
  const irisTextures: Record<CrueltyLevel, HTMLCanvasElement> = {
    LEVE: bakeIrisTexture('LEVE', 1013),
    MORDAZ: bakeIrisTexture('MORDAZ', 2029),
    DEVASTADOR: bakeIrisTexture('DEVASTADOR', 3041),
  };
  const causticTextures: Record<CrueltyLevel, HTMLCanvasElement> = {
    LEVE: bakeCausticTexture('LEVE'),
    MORDAZ: bakeCausticTexture('MORDAZ'),
    DEVASTADOR: bakeCausticTexture('DEVASTADOR'),
  };
  const corneaOverlays: Record<CrueltyLevel, HTMLCanvasElement> = {
    LEVE: bakeCorneaOverlay('LEVE'),
    MORDAZ: bakeCorneaOverlay('MORDAZ'),
    DEVASTADOR: bakeCorneaOverlay('DEVASTADOR'),
  };
  const veinsCanvas = bakeScleraVeinsTexture(7717);
  const lidMetalCanvas = bakeWeatheredTitaniumTexture(9091);
  const cornerGlowCanvas = bakeCornerGlowTexture();
  const caruncleCanvas = bakeCaruncleTexture();
  const hingeCanvas = bakeCornerHingeTexture();
  const socketShadowCanvas = bakeSocketShadowTexture();
  return {
    irisTextures,
    veinsCanvas,
    lidMetalCanvas,
    cornerGlowCanvas,
    causticTextures,
    corneaOverlays,
    caruncleCanvas,
    hingeCanvas,
    socketShadowCanvas,
  };
}

function bakeWeatheredTitaniumTexture(seed: number): HTMLCanvasElement {
  const size = 600;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rand = createSeededRandom(seed);

  // Dark matte gunmetal-obsidian base
  ctx.fillStyle = '#14111b';
  ctx.fillRect(0, 0, size, size);

  // Fine horizontal brushed titanium grain
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 18 + rand() * 85;
    const bright = rand() > 0.45;
    ctx.strokeStyle = bright
      ? `rgba(210, 205, 225, ${0.02 + rand() * 0.045})`
      : `rgba(3, 1, 7, ${0.06 + rand() * 0.1})`;
    ctx.lineWidth = 0.6 + rand() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * 1.6);
    ctx.stroke();
  }

  // Subtle weathered oxidation & oil-grime mottling (post-apocalyptic wear)
  for (let i = 0; i < 55; i++) {
    const rx = rand() * size;
    const ry = rand() * size;
    const rad = 18 + rand() * 54;
    const grad = ctx.createRadialGradient(rx, ry, 0, rx, ry, rad);
    const isRust = rand() < 0.35;
    grad.addColorStop(
      0,
      isRust
        ? `rgba(110, 48, 28, ${0.06 + rand() * 0.09})`
        : `rgba(4, 2, 10, ${0.12 + rand() * 0.14})`
    );
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine micro-scratches catching light
  for (let i = 0; i < 42; i++) {
    const x = 60 + rand() * 480;
    const y = 110 + rand() * 380;
    const ang = (rand() - 0.5) * 0.7;
    const len = 8 + rand() * 28;
    ctx.strokeStyle = `rgba(235, 228, 245, ${0.05 + rand() * 0.09})`;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  return canvas;
}

function bakeCornerGlowTexture(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const leftCornerGlow = ctx.createRadialGradient(92, 300, 4, 98, 300, 92);
  leftCornerGlow.addColorStop(0, 'rgba(136, 19, 55, 0.72)');
  leftCornerGlow.addColorStop(0.55, 'rgba(76, 15, 38, 0.34)');
  leftCornerGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = leftCornerGlow;
  ctx.fillRect(60, 180, 160, 240);

  const rightCornerGlow = ctx.createRadialGradient(508, 300, 4, 502, 300, 92);
  rightCornerGlow.addColorStop(0, 'rgba(112, 22, 52, 0.65)');
  rightCornerGlow.addColorStop(0.55, 'rgba(62, 14, 34, 0.3)');
  rightCornerGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = rightCornerGlow;
  ctx.fillRect(380, 180, 160, 240);

  return canvas;
}

function bakeCausticTexture(level: CrueltyLevel): HTMLCanvasElement {
  const irisRadius = 112;
  const size = 224;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const pal = EYE_PALETTES[level];
  const causticGrad = ctx.createRadialGradient(
    c - irisRadius * 0.36,
    c + irisRadius * 0.38,
    irisRadius * 0.06,
    c - irisRadius * 0.28,
    c + irisRadius * 0.28,
    irisRadius * 0.76
  );
  causticGrad.addColorStop(0, pal.causticColor);
  causticGrad.addColorStop(0.55, 'rgba(255, 220, 175, 0.12)');
  causticGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = causticGrad;
  ctx.beginPath();
  ctx.arc(c, c, irisRadius * 0.94, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

function bakeCorneaOverlay(level: CrueltyLevel): HTMLCanvasElement {
  const irisRadius = 112;
  const size = 240;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const pal = EYE_PALETTES[level];

  const domeSheen = ctx.createRadialGradient(
    c + 26,
    c - 30,
    4,
    c,
    c,
    irisRadius * 0.95
  );
  domeSheen.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
  domeSheen.addColorStop(0.32, 'rgba(220, 235, 255, 0.04)');
  domeSheen.addColorStop(1, 'transparent');
  ctx.fillStyle = domeSheen;
  ctx.beginPath();
  ctx.arc(c, c, irisRadius * 0.96, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(c + 34, c - 34);
  ctx.rotate(0.55);

  ctx.fillStyle = 'rgba(255, 252, 240, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.moveTo(-15, -7);
  ctx.quadraticCurveTo(0, -11, 15, -5);
  ctx.quadraticCurveTo(18, 2, 11, 8);
  ctx.quadraticCurveTo(-2, 5, -13, 6);
  ctx.quadraticCurveTo(-18, 0, -15, -7);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 10, 24, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-2, -10);
  ctx.lineTo(-1, 8);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.ellipse(c + 54, c - 12, 4.5, 3, 0.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal.cyberAccent;
  ctx.globalAlpha = 0.32;
  ctx.beginPath();
  ctx.ellipse(c - 46, c + 42, 9, 3.2, 0.72, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

function bakeCaruncleTexture(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 80;
  canvas.height = 60;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Origin corresponds to (60, 270) in 600x600 space
  const caruncleGrad = ctx.createRadialGradient(30, 30, 2, 35, 30, 30);
  caruncleGrad.addColorStop(0, '#4f1526');
  caruncleGrad.addColorStop(0.55, '#220812');
  caruncleGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = caruncleGrad;
  ctx.beginPath();
  ctx.ellipse(36, 30, 28, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 225, 235, 0.5)';
  ctx.beginPath();
  ctx.ellipse(42, 27, 4.2, 1.6, -0.25, 0, Math.PI * 2);
  ctx.fill();

  return canvas;
}

function bakeCornerHingeTexture(): HTMLCanvasElement {
  const size = 36;
  const c = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#09060e';
  ctx.beginPath();
  ctx.arc(c, c, 14, 0, Math.PI * 2);
  ctx.fill();

  const hingeGrad = ctx.createLinearGradient(c - 10, c - 10, c + 10, c + 10);
  hingeGrad.addColorStop(0, '#4c405c');
  hingeGrad.addColorStop(0.5, '#191324');
  hingeGrad.addColorStop(1, '#08050d');
  ctx.fillStyle = hingeGrad;
  ctx.beginPath();
  ctx.arc(c, c, 10.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#050209';
  ctx.beginPath();
  ctx.arc(c, c, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(215, 208, 232, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(c, c, 7.5, -Math.PI * 0.6, Math.PI * 0.25);
  ctx.stroke();

  return canvas;
}

function bakeSocketShadowTexture(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.beginPath();
  ctx.moveTo(74, 300);
  ctx.quadraticCurveTo(300, 124, 526, 300);
  ctx.quadraticCurveTo(300, 476, 74, 300);
  ctx.closePath();
  ctx.clip();

  ctx.strokeStyle = 'rgba(2, 1, 6, 0.9)';
  ctx.lineWidth = 16;
  ctx.shadowColor = '#020105';
  ctx.shadowBlur = 16;
  ctx.stroke();

  return canvas;
}

function bakeIrisTexture(
  level: CrueltyLevel,
  seed: number
): HTMLCanvasElement {
  const size = 420;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.47;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const pal = EYE_PALETTES[level];
  const rand = createSeededRandom(seed);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
  ctx.clip();

  // 1. Deep organic base radial stroma gradient
  const baseGrad = ctx.createRadialGradient(
    cx,
    cy,
    maxR * 0.14,
    cx,
    cy,
    maxR
  );
  baseGrad.addColorStop(0, '#040206');
  baseGrad.addColorStop(0.26, pal.irisDeep);
  baseGrad.addColorStop(0.56, pal.irisMid);
  baseGrad.addColorStop(0.84, pal.irisDeep);
  baseGrad.addColorStop(0.95, pal.limbusOuter);
  baseGrad.addColorStop(1, 'rgba(6, 3, 12, 0.96)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // 2. Subtle mottled dark clouding inside the ciliary zone for depth
  for (let i = 0; i < 42; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = maxR * (0.34 + rand() * 0.48);
    const rx = cx + Math.cos(ang) * dist;
    const ry = cy + Math.sin(ang) * dist;
    const rad = maxR * (0.06 + rand() * 0.13);
    const cloud = ctx.createRadialGradient(rx, ry, 0, rx, ry, rad);
    cloud.addColorStop(
      0,
      rand() > 0.5 ? 'rgba(5, 2, 10, 0.34)' : 'rgba(255, 235, 210, 0.08)'
    );
    cloud.addColorStop(1, 'transparent');
    ctx.fillStyle = cloud;
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Concentric contraction furrows (subtle curved creases in outer iris)
  ctx.strokeStyle = 'rgba(4, 2, 10, 0.28)';
  for (let f = 0; f < 5; f++) {
    const rFurrow = maxR * (0.64 + f * 0.058);
    const startA = rand() * Math.PI * 2;
    const span = Math.PI * (0.55 + rand() * 0.9);
    ctx.lineWidth = 1.1 + rand() * 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, rFurrow, startA, startA + span);
    ctx.stroke();
  }

  // 4. Hundreds of organic radial stromal fibers (the signature of a real human iris)
  const fiberCount = 460;
  for (let i = 0; i < fiberCount; i++) {
    const baseAngle = (i / fiberCount) * Math.PI * 2 + (rand() - 0.5) * 0.025;
    const innerR = maxR * (0.24 + rand() * 0.14);
    const outerR = maxR * (0.76 + rand() * 0.19);
    const midR = (innerR + outerR) * (0.45 + rand() * 0.12);
    const bend = (rand() - 0.5) * 0.095;

    const x0 = cx + Math.cos(baseAngle) * innerR;
    const y0 = cy + Math.sin(baseAngle) * innerR;
    const xm = cx + Math.cos(baseAngle + bend) * midR;
    const ym = cy + Math.sin(baseAngle + bend) * midR;
    const x1 = cx + Math.cos(baseAngle + bend * 0.45) * outerR;
    const y1 = cy + Math.sin(baseAngle + bend * 0.45) * outerR;

    const roll = rand();
    if (roll < 0.26) {
      ctx.strokeStyle = 'rgba(3, 1, 8, 0.48)';
      ctx.lineWidth = 1.2 + rand() * 1.6;
    } else if (roll < 0.65) {
      ctx.strokeStyle = pal.irisFiberLight;
      ctx.globalAlpha = 0.13 + rand() * 0.26;
      ctx.lineWidth = 0.7 + rand() * 1.3;
    } else if (roll < 0.88) {
      ctx.strokeStyle = pal.irisFiberWarm;
      ctx.globalAlpha = 0.12 + rand() * 0.22;
      ctx.lineWidth = 0.6 + rand() * 1.1;
    } else {
      ctx.strokeStyle = pal.collarette;
      ctx.globalAlpha = 0.16 + rand() * 0.28;
      ctx.lineWidth = 0.5 + rand() * 0.9;
    }

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(xm, ym, x1, y1);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 5. Fuchs' Crypts (dark sunken organic lacunae around mid-inner iris)
  for (let i = 0; i < 34; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = maxR * (0.37 + rand() * 0.24);
    const rx = cx + Math.cos(ang) * dist;
    const ry = cy + Math.sin(ang) * dist;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(ang);
    ctx.fillStyle = `rgba(3, 1, 7, ${0.32 + rand() * 0.36})`;
    ctx.beginPath();
    ctx.ellipse(
      0,
      0,
      maxR * (0.045 + rand() * 0.055),
      maxR * (0.012 + rand() * 0.02),
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  // 6. Organic undulating collarette ring (jagged bright ridge surrounding pupillary zone)
  ctx.save();
  ctx.beginPath();
  const collaretteSteps = 72;
  for (let i = 0; i <= collaretteSteps; i++) {
    const a = (i / collaretteSteps) * Math.PI * 2;
    const wobble =
      Math.sin(a * 7 + seed) * 0.032 +
      Math.cos(a * 13 - seed) * 0.022 +
      (rand() - 0.5) * 0.024;
    const r = maxR * (0.43 + wobble);
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.strokeStyle = pal.collarette;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 2.6;
  ctx.shadowColor = pal.collarette;
  ctx.shadowBlur = 7;
  ctx.stroke();

  // Inner darker pupillary ruff shading inside the collarette
  const innerShade = ctx.createRadialGradient(
    cx,
    cy,
    maxR * 0.2,
    cx,
    cy,
    maxR * 0.46
  );
  innerShade.addColorStop(0, 'rgba(2, 1, 5, 0.72)');
  innerShade.addColorStop(0.65, 'rgba(18, 6, 12, 0.26)');
  innerShade.addColorStop(1, 'transparent');
  ctx.fillStyle = innerShade;
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  ctx.fill();
  ctx.restore();

  // 7. Tiny organic pigment nevi / amber-gold flecks
  for (let i = 0; i < 48; i++) {
    const a = rand() * Math.PI * 2;
    const r = maxR * (0.32 + rand() * 0.5);
    const fx = cx + Math.cos(a) * r;
    const fy = cy + Math.sin(a) * r;
    ctx.fillStyle =
      rand() > 0.35
        ? pal.collarette
        : 'rgba(15, 6, 4, 0.65)';
    ctx.globalAlpha = 0.2 + rand() * 0.35;
    ctx.beginPath();
    ctx.arc(fx, fy, 0.8 + rand() * 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 8. Subtle Kiroshi-style cybernetic micro-engravings embedded beneath the cornea
  ctx.save();
  ctx.strokeStyle = pal.cyberAccent;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  // Precision hairline calibration ticks around outer cyber ring
  for (let t = 0; t < 72; t++) {
    const a = (t / 72) * Math.PI * 2;
    const isMajor = t % 6 === 0;
    const r1 = maxR * (isMajor ? 0.735 : 0.76);
    const r2 = maxR * (isMajor ? 0.815 : 0.795);
    ctx.strokeStyle = isMajor ? pal.collarette : pal.cyberAccent;
    ctx.globalAlpha = isMajor ? 0.44 : 0.22;
    ctx.lineWidth = isMajor ? 1.3 : 0.75;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    ctx.stroke();
  }

  // Segmented optical focus arcs inside the stroma
  ctx.strokeStyle = pal.cyberAccent;
  ctx.globalAlpha = 0.34;
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 4; k++) {
    const a0 = k * (Math.PI / 2) + 0.32;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 0.6, a0, a0 + 0.55);
    ctx.stroke();
  }
  ctx.restore();

  // 9. Dark feathered limbal ring blending realistically into sclera
  const limbusGrad = ctx.createRadialGradient(
    cx,
    cy,
    maxR * 0.78,
    cx,
    cy,
    maxR
  );
  limbusGrad.addColorStop(0, 'transparent');
  limbusGrad.addColorStop(0.58, 'rgba(6, 3, 12, 0.58)');
  limbusGrad.addColorStop(0.86, 'rgba(4, 2, 9, 0.92)');
  limbusGrad.addColorStop(1, 'rgba(3, 1, 6, 0.98)');
  ctx.fillStyle = limbusGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  return canvas;
}

function bakeScleraVeinsTexture(seed: number): HTMLCanvasElement {
  const size = 600;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rand = createSeededRandom(seed);

  const drawBranch = (
    x: number,
    y: number,
    angle: number,
    length: number,
    thickness: number,
    depth: number
  ) => {
    if (depth <= 0 || length < 5) return;

    const steps = 6;
    let curX = x;
    let curY = y;
    let curAngle = angle;

    ctx.beginPath();
    ctx.moveTo(curX, curY);

    for (let s = 0; s < steps; s++) {
      // Stop capillaries before entering the central iris area
      const distFromCenter = Math.hypot(curX - 300, curY - 300);
      if (distFromCenter < 126) break;

      curAngle += (rand() - 0.5) * 0.42;
      const stepLen = length / steps;
      curX += Math.cos(curAngle) * stepLen;
      curY += Math.sin(curAngle) * stepLen;
      ctx.lineTo(curX, curY);

      if (s === 2 || s === 4) {
        if (rand() < 0.65) {
          const forkDir = rand() > 0.5 ? 1 : -1;
          drawBranch(
            curX,
            curY,
            curAngle + forkDir * (0.28 + rand() * 0.45),
            length * (0.55 + rand() * 0.25),
            thickness * 0.66,
            depth - 1
          );
        }
      }
    }

    ctx.strokeStyle =
      depth > 2 ? 'rgba(136, 19, 55, 0.72)' : 'rgba(180, 35, 65, 0.48)';
    ctx.lineWidth = thickness;
    ctx.lineCap = 'round';
    ctx.stroke();
  };

  // Left-corner capillaries creeping inward
  for (let i = 0; i < 11; i++) {
    const startY = 235 + (i / 10) * 130 + (rand() - 0.5) * 18;
    const startX = 62 + rand() * 26;
    const baseAngle = (300 - startY) * 0.003 + (rand() - 0.5) * 0.45;
    drawBranch(startX, startY, baseAngle, 78 + rand() * 48, 1.55, 3);
  }

  // Right-corner capillaries creeping inward
  for (let i = 0; i < 11; i++) {
    const startY = 235 + (i / 10) * 130 + (rand() - 0.5) * 18;
    const startX = 538 - rand() * 26;
    const baseAngle = Math.PI + (startY - 300) * 0.003 + (rand() - 0.5) * 0.45;
    drawBranch(startX, startY, baseAngle, 78 + rand() * 48, 1.55, 3);
  }

  // Subtle top/bottom scleral capillaries near orbital rim
  for (let i = 0; i < 6; i++) {
    const sx = 200 + rand() * 200;
    const sy = 152 + rand() * 20;
    drawBranch(sx, sy, Math.PI * 0.5 + (rand() - 0.5) * 0.6, 46 + rand() * 26, 1.1, 2);
  }
  for (let i = 0; i < 6; i++) {
    const sx = 200 + rand() * 200;
    const sy = 448 - rand() * 20;
    drawBranch(sx, sy, -Math.PI * 0.5 + (rand() - 0.5) * 0.6, 46 + rand() * 26, 1.1, 2);
  }

  return canvas;
}

export interface RenderRealisticEyeParams {
  ctx: CanvasRenderingContext2D;
  assets: RealisticEyeAssets;
  cruelty: CrueltyLevel;
  time: number;
  /** Normalized gaze X in [-1, 1] */
  gazeX: number;
  /** Normalized gaze Y in [-1, 1] */
  gazeY: number;
  /** Pupil radius multiplier (0.45 to 1.25) */
  pupilScale: number;
  /** Blink closure from 0 (fully open) to 1 (fully closed) */
  blinkAmount: number;
  /** Whether Gemini is currently processing */
  isQuerying: boolean;
  /** Brief analog-horror servo twitch active */
  isTwitching: boolean;
  /** Flash intensity (0 to 1) during oracle pulse */
  pulseFlash: number;
}

/**
 * Renders the 3D photorealistic biomechanical eyeball inside a 600x600 coordinate space
 * matching the almond socket M 82 300 Q 300 135 518 300 Q 300 465 82 300 Z.
 */
export function renderRealisticEyeFrame(params: RenderRealisticEyeParams): void {
  const {
    ctx,
    assets,
    cruelty,
    time,
    gazeX,
    gazeY,
    pupilScale,
    blinkAmount,
    isQuerying,
    isTwitching,
    pulseFlash,
  } = params;

  const pal = EYE_PALETTES[cruelty];
  ctx.clearRect(0, 0, 600, 600);

  // Define anatomical orbital socket chamber (wider than visible opening so real 3D eyelids frame the globe)
  const traceEyeAperture = () => {
    ctx.beginPath();
    ctx.moveTo(74, 300);
    ctx.quadraticCurveTo(300, 124, 526, 300);
    ctx.quadraticCurveTo(300, 476, 74, 300);
    ctx.closePath();
  };

  ctx.save();
  traceEyeAperture();
  ctx.clip();

  // Compute 3D eyeball projection coordinates
  const clampedGx = Math.max(-1, Math.min(1, gazeX));
  const clampedGy = Math.max(-1, Math.min(1, gazeY));

  const irisCx = 300 + clampedGx * 72;
  const irisCy = 300 + clampedGy * 38;
  const gazeMag = Math.min(1, Math.hypot(clampedGx, clampedGy));
  const gazeAngle = Math.atan2(clampedGy, clampedGx);

  // Realistic 3D spherical foreshortening along the gaze axis
  const foreshorten = Math.cos(gazeMag * 0.52);
  const irisRadius = 112;

  // -------------------------------------------------------------------------
  // 1. 3D SHADED BIOLOGICAL-SYNTHETIC SCLERA GLOBE
  // -------------------------------------------------------------------------
  const scleraLightX = 325 + clampedGx * 22;
  const scleraLightY = 278 + clampedGy * 14;
  const scleraGrad = ctx.createRadialGradient(
    scleraLightX,
    scleraLightY,
    24,
    300,
    300,
    235
  );
  scleraGrad.addColorStop(0, pal.scleraTint);
  scleraGrad.addColorStop(0.42, '#8b7f94');
  scleraGrad.addColorStop(0.72, '#3d2f47');
  scleraGrad.addColorStop(0.9, '#190e22');
  scleraGrad.addColorStop(1, '#07030b');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(60, 120, 480, 360);

  // Subtle reddish bruised subsurface tint in the inner & outer orbital corners (pre-baked)
  ctx.drawImage(assets.cornerGlowCanvas, 0, 0);

  // -------------------------------------------------------------------------
  // 2. ORGANIC BRANCHING SCLERA CAPILLARIES (Moving with the globe surface)
  // -------------------------------------------------------------------------
  ctx.save();
  const veinPulse = 1 + Math.sin(time * (isQuerying ? 0.008 : 0.0025)) * 0.14;
  ctx.globalAlpha = Math.min(0.88, pal.veinAlpha * veinPulse);
  ctx.translate(clampedGx * 36, clampedGy * 18);
  ctx.drawImage(assets.veinsCanvas, 0, 0);
  ctx.restore();

  // -------------------------------------------------------------------------
  // 3. SOFT AMBIENT SHADOW AROUND LIMBUS (Corneal bulge shading on sclera)
  // -------------------------------------------------------------------------
  ctx.save();
  ctx.translate(irisCx, irisCy);
  ctx.rotate(gazeAngle);
  ctx.scale(foreshorten, 1);
  ctx.rotate(-gazeAngle);

  const limbusShadow = ctx.createRadialGradient(
    0,
    0,
    irisRadius * 0.92,
    0,
    0,
    irisRadius * 1.18
  );
  limbusShadow.addColorStop(0, 'rgba(4, 2, 10, 0.62)');
  limbusShadow.addColorStop(0.55, 'rgba(12, 5, 22, 0.25)');
  limbusShadow.addColorStop(1, 'transparent');
  ctx.fillStyle = limbusShadow;
  ctx.beginPath();
  ctx.arc(0, 0, irisRadius * 1.18, 0, Math.PI * 2);
  ctx.fill();

  // -------------------------------------------------------------------------
  // 4. PHOTOREALISTIC FIBROUS IRIS (With subtle 3D foreshortening & rotation)
  // -------------------------------------------------------------------------
  const irisTex = assets.irisTextures[cruelty];
  const drawSize = irisRadius * 2.13;

  // Slight RGB chromatic split during analog-horror twitch
  if (isTwitching) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(
      irisTex,
      -drawSize / 2 - 5,
      -drawSize / 2,
      drawSize,
      drawSize
    );
    ctx.restore();
  }

  ctx.drawImage(irisTex, -drawSize / 2, -drawSize / 2, drawSize, drawSize);

  // Subtle animated cybernetic optical HUD ring embedded beneath the cornea
  ctx.save();
  const spinSpeed = isQuerying ? 0.0018 : 0.00035;
  ctx.rotate(time * spinSpeed);
  ctx.strokeStyle = pal.cyberAccent;
  ctx.globalAlpha = isQuerying ? 0.55 : 0.26;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([14, 18, 4, 22]);
  ctx.beginPath();
  ctx.arc(0, 0, irisRadius * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(-time * spinSpeed * 2.3);
  ctx.strokeStyle = pal.collarette;
  ctx.globalAlpha = isQuerying ? 0.45 : 0.2;
  ctx.setLineDash([6, 26]);
  ctx.beginPath();
  ctx.arc(0, 0, irisRadius * 0.54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // -------------------------------------------------------------------------
  // 5. REFRACTED CAUSTIC CRESCENT ON OPPOSITE IRIS WALL (Pre-baked)
  // -------------------------------------------------------------------------
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.drawImage(assets.causticTextures[cruelty], -irisRadius, -irisRadius);
  ctx.restore();

  // -------------------------------------------------------------------------
  // 6. RECESSED PUPIL WITH MECHANICAL MICRO-APERTURE SHUTTER BLADES
  // -------------------------------------------------------------------------
  const hippus = Math.sin(time * 0.0031) * 0.028 + Math.sin(time * 0.0073) * 0.014;
  const effectivePupilScale = Math.max(
    0.38,
    Math.min(1.22, pupilScale + hippus)
  );
  const pupilR = 42 * effectivePupilScale;

  // Subtle anterior chamber parallax: pupil sits slightly deeper inside the eye
  const pupilOffsetX = -clampedGx * 5.5;
  const pupilOffsetY = -clampedGy * 3.5;

  ctx.save();
  ctx.translate(pupilOffsetX, pupilOffsetY);

  // Soft pupillary edge shadow blending iris into void
  const pupilRim = ctx.createRadialGradient(
    0,
    0,
    pupilR * 0.82,
    0,
    0,
    pupilR * 1.24
  );
  pupilRim.addColorStop(0, '#010003');
  pupilRim.addColorStop(0.65, 'rgba(3, 1, 7, 0.88)');
  pupilRim.addColorStop(1, 'transparent');
  ctx.fillStyle = pupilRim;
  ctx.beginPath();
  ctx.arc(0, 0, pupilR * 1.24, 0, Math.PI * 2);
  ctx.fill();

  // Deep pitch-black optical aperture core
  ctx.fillStyle = '#020105';
  ctx.beginPath();
  ctx.arc(0, 0, pupilR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle 6-blade titanium mechanical camera-aperture edge (biomechanical signature)
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, pupilR * 1.12, 0, Math.PI * 2);
  ctx.clip();

  const bladeCount = 6;
  const bladeRot = (1 - effectivePupilScale) * 0.6 + time * 0.00012;
  ctx.strokeStyle = 'rgba(180, 195, 220, 0.22)';
  ctx.lineWidth = 1.1;
  for (let b = 0; b < bladeCount; b++) {
    const a = bladeRot + (b / bladeCount) * Math.PI * 2;
    const x1 = Math.cos(a) * pupilR * 0.96;
    const y1 = Math.sin(a) * pupilR * 0.96;
    const x2 = Math.cos(a + 0.95) * pupilR * 1.18;
    const y2 = Math.sin(a + 0.95) * pupilR * 1.18;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Deep retinal optical sensor bounce-glow ("Terminator / cyber-retina" depth)
  const retinaIntensity = (isQuerying ? 1.55 : 1) + pulseFlash * 1.4;
  const retinaGrad = ctx.createRadialGradient(
    -pupilR * 0.14,
    -pupilR * 0.12,
    1,
    0,
    0,
    pupilR * 0.92
  );
  retinaGrad.addColorStop(0, pal.retinalGlow);
  retinaGrad.addColorStop(0.55, 'rgba(30, 8, 35, 0.18)');
  retinaGrad.addColorStop(1, 'transparent');
  ctx.globalAlpha = Math.min(1, 0.72 * retinaIntensity);
  ctx.fillStyle = retinaGrad;
  ctx.beginPath();
  ctx.arc(0, 0, pupilR * 0.95, 0, Math.PI * 2);
  ctx.fill();

  // Tiny internal optical glass-lens ghost reflection deep inside the pupil
  ctx.globalAlpha = 0.28 + pulseFlash * 0.35;
  ctx.fillStyle = pal.cyberAccent;
  ctx.beginPath();
  ctx.ellipse(
    -pupilR * 0.28,
    pupilR * 0.26,
    pupilR * 0.14,
    pupilR * 0.08,
    -0.5,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  ctx.restore(); // end pupil parallax
  ctx.restore(); // end foreshortened iris space

  // -------------------------------------------------------------------------
  // 7. CONVEX WET CORNEA SPECULAR REFLECTIONS (Pre-baked per cruelty theme)
  // -------------------------------------------------------------------------
  const corneaX = irisCx + clampedGx * 7;
  const corneaY = irisCy + clampedGy * 4;
  ctx.drawImage(assets.corneaOverlays[cruelty], corneaX - 120, corneaY - 120);

  // -------------------------------------------------------------------------
  // 8. WET CARUNCLE (INNER TEAR DUCT) & DYNAMIC EYELID GEOMETRY
  // -------------------------------------------------------------------------
  // Gaze-coupled eyelid follow + cruelty/querying predatory squint
  const crueltySquint =
    cruelty === 'DEVASTADOR' ? 0.14 : cruelty === 'MORDAZ' ? 0.06 : 0.0;
  const querySquint = isQuerying ? 0.08 : 0;
  const microSquint = Math.sin(time * 0.0014) * 0.015;
  const baseSquint = Math.max(0, crueltySquint + querySquint + microSquint);

  // Real eyes drop the upper lid when looking down and lift slightly when looking up
  const gazeFollowUpper = clampedGy * 22;
  const gazeFollowLower = clampedGy * 9;

  // Open resting positions leave articulated mechanical eyelids visible around the globe
  const openUpperY = 152 + baseSquint * 76 + gazeFollowUpper;
  const openLowerY = 446 - baseSquint * 44 + gazeFollowLower;

  // Meeting curve when fully closed (slightly below midline like natural anatomy)
  const closedMeetingY = 316;

  // Smooth eased blink interpolation (upper lid travels ~76%, lower lid rises ~24%)
  const easedBlink =
    blinkAmount < 0.5
      ? 2 * blinkAmount * blinkAmount
      : 1 - Math.pow(-2 * blinkAmount + 2, 2) / 2;

  const upperLidControlY =
    openUpperY + (closedMeetingY - openUpperY) * easedBlink;
  const lowerLidControlY =
    openLowerY + (closedMeetingY - openLowerY) * easedBlink;

  // Inner left caruncle / synthetic orbital sensor recess (pre-baked)
  ctx.drawImage(assets.caruncleCanvas, 60, 270);

  // -------------------------------------------------------------------------
  // 9. PHYSICALLY ACCURATE CAST SHADOWS FROM UPPER & LOWER EYELIDS ONTO EYEBALL
  // -------------------------------------------------------------------------
  // Upper lid deep cast shadow falling onto upper sclera & iris
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(70, 300);
  ctx.quadraticCurveTo(300, upperLidControlY - 4, 530, 300);
  ctx.quadraticCurveTo(300, upperLidControlY + 66, 70, 300);
  ctx.closePath();
  const upperShadowTopY = (300 + upperLidControlY) * 0.5;
  const castGrad = ctx.createLinearGradient(
    300,
    upperShadowTopY - 4,
    300,
    upperShadowTopY + 52
  );
  castGrad.addColorStop(0, 'rgba(2, 1, 6, 0.94)');
  castGrad.addColorStop(0.42, 'rgba(3, 1, 8, 0.62)');
  castGrad.addColorStop(0.78, 'rgba(4, 2, 10, 0.22)');
  castGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = castGrad;
  ctx.fill();
  ctx.restore();

  // Subtle ambient contact shadow cast upward from lower lid onto bottom sclera
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(74, 300);
  ctx.quadraticCurveTo(300, lowerLidControlY + 4, 526, 300);
  ctx.quadraticCurveTo(300, lowerLidControlY - 34, 74, 300);
  ctx.closePath();
  const lowerShadowY = (300 + lowerLidControlY) * 0.5;
  const lowCastGrad = ctx.createLinearGradient(
    300,
    lowerShadowY + 6,
    300,
    lowerShadowY - 26
  );
  lowCastGrad.addColorStop(0, 'rgba(3, 1, 8, 0.72)');
  lowCastGrad.addColorStop(0.55, 'rgba(4, 2, 10, 0.22)');
  lowCastGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = lowCastGrad;
  ctx.fill();
  ctx.restore();

  // Wet tear-film meniscus hugging the exact dynamic curve of the lower eyelid
  if (easedBlink < 0.85) {
    ctx.save();
    ctx.globalAlpha = (1 - easedBlink) * 0.78;
    ctx.strokeStyle = 'rgba(235, 244, 255, 0.42)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(110, 314);
    ctx.quadraticCurveTo(300, lowerLidControlY - 6, 490, 314);
    ctx.stroke();

    // Crisp moisture glints sitting on the lower tear meniscus
    const meniscusMidY = (300 + lowerLidControlY) * 0.5 - 3;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(238, meniscusMidY - 5, 11, 1.4, 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(366, meniscusMidY - 6, 15, 1.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 10. REALISTIC ARTICULATED BIOMECHANICAL EYELIDS (ALWAYS VISIBLE + SHUTTER BLINK)
  // Matte brushed titanium, overlapping segmented plates, 3D wet elastomer rim,
  // directional cylindrical specular shading, micro-fasteners & corner hinges.
  // -------------------------------------------------------------------------

  // === A. LOWER ARTICULATED BIOMECHANICAL EYELID ===
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(60, 520);
  ctx.lineTo(540, 520);
  ctx.lineTo(540, 300);
  ctx.lineTo(524, 300);
  ctx.quadraticCurveTo(300, lowerLidControlY, 76, 300);
  ctx.lineTo(60, 300);
  ctx.closePath();
  ctx.clip();

  // 1. Brushed weathered titanium surface texture
  ctx.drawImage(assets.lidMetalCanvas, 0, 0);

  // 2. 3D cylindrical volume lighting across lower lid (catches upper-right light!)
  const lowLidMidY = (300 + lowerLidControlY) * 0.5;
  const lowVolGrad = ctx.createLinearGradient(300, lowLidMidY - 12, 300, 495);
  lowVolGrad.addColorStop(0, 'rgba(130, 120, 148, 0.34)');
  lowVolGrad.addColorStop(0.16, 'rgba(42, 34, 52, 0.55)');
  lowVolGrad.addColorStop(0.52, 'rgba(14, 10, 22, 0.78)');
  lowVolGrad.addColorStop(1, 'rgba(3, 1, 7, 0.96)');
  ctx.fillStyle = lowVolGrad;
  ctx.fillRect(60, 280, 480, 220);

  // Directional metallic specular sheen biased toward upper-right light source
  const lowSpecGrad = ctx.createRadialGradient(
    365,
    lowLidMidY + 8,
    12,
    350,
    lowLidMidY + 26,
    165
  );
  lowSpecGrad.addColorStop(0, 'rgba(225, 220, 240, 0.16)');
  lowSpecGrad.addColorStop(0.5, 'rgba(165, 140, 185, 0.06)');
  lowSpecGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = lowSpecGrad;
  ctx.fillRect(60, 280, 480, 220);

  // 3. Telescoping lower armor plate seam + recessed dark groove & micro-highlight
  const lowSeamY = lowerLidControlY + 34;
  ctx.strokeStyle = 'rgba(2, 1, 5, 0.92)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(86, 314);
  ctx.quadraticCurveTo(300, lowSeamY, 514, 314);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(195, 185, 215, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(92, 316);
  ctx.quadraticCurveTo(300, lowSeamY + 2.5, 508, 316);
  ctx.stroke();

  // Secondary lower orbital crease (visible when blinking or squinting)
  ctx.strokeStyle = 'rgba(2, 1, 6, 0.78)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(106, 336);
  ctx.quadraticCurveTo(300, lowSeamY + 38, 494, 336);
  ctx.stroke();

  // 4. 3D Wet Dark Elastomer / Silicone Waterline Margin (Physical thickness of lower lid!)
  ctx.strokeStyle = '#1b1420';
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.moveTo(76, 300);
  ctx.quadraticCurveTo(300, lowerLidControlY + 3.5, 524, 300);
  ctx.stroke();

  // Soft glossy top bevel of the lower synthetic waterline catching overhead light
  ctx.strokeStyle = 'rgba(215, 210, 232, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(94, 303);
  ctx.quadraticCurveTo(300, lowerLidControlY + 1.5, 506, 303);
  ctx.stroke();

  // Subtle dark underside recess below the elastomer gasket lip
  ctx.strokeStyle = 'rgba(2, 1, 5, 0.85)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(84, 307);
  ctx.quadraticCurveTo(300, lowerLidControlY + 8, 516, 307);
  ctx.stroke();

  // Micro-fasteners along the lower plate seam
  const drawLidRivet = (rx: number, ry: number, r = 2.1) => {
    ctx.fillStyle = '#06030a';
    ctx.beginPath();
    ctx.arc(rx, ry, r + 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3c324a';
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(240, 235, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(rx - 0.6, ry - 0.6, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  };

  const lowRivetY = (300 + lowSeamY) * 0.5 + 4;
  drawLidRivet(212, lowRivetY - 12);
  drawLidRivet(300, lowRivetY + 2);
  drawLidRivet(388, lowRivetY - 12);
  ctx.restore();

  // === B. UPPER ARTICULATED BIOMECHANICAL EYELID ===
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(60, 80);
  ctx.lineTo(540, 80);
  ctx.lineTo(540, 300);
  ctx.lineTo(524, 300);
  ctx.quadraticCurveTo(300, upperLidControlY, 76, 300);
  ctx.lineTo(60, 300);
  ctx.closePath();
  ctx.clip();

  // 1. Brushed weathered titanium surface texture (shifts subtly with upper shutter motion)
  ctx.save();
  ctx.translate(0, (upperLidControlY - 152) * 0.42);
  ctx.drawImage(assets.lidMetalCanvas, 0, -40);
  ctx.restore();

  // 2. 3D Curved Cylindrical Volume Shading across upper lid plates
  const upLidMidY = (300 + upperLidControlY) * 0.5;
  const upVolGrad = ctx.createLinearGradient(300, 118, 300, upLidMidY + 14);
  upVolGrad.addColorStop(0, 'rgba(3, 1, 7, 0.96)');
  upVolGrad.addColorStop(0.45, 'rgba(18, 13, 28, 0.72)');
  upVolGrad.addColorStop(0.78, 'rgba(68, 56, 82, 0.36)');
  upVolGrad.addColorStop(0.93, 'rgba(26, 20, 36, 0.65)');
  upVolGrad.addColorStop(1, 'rgba(4, 2, 9, 0.92)');
  ctx.fillStyle = upVolGrad;
  ctx.fillRect(60, 100, 480, 260);

  // Realistic brushed-metal curved ridge highlight (upper-right key light)
  const upSpecGrad = ctx.createRadialGradient(
    368,
    upLidMidY - 26,
    10,
    350,
    upLidMidY - 18,
    175
  );
  upSpecGrad.addColorStop(0, 'rgba(235, 228, 248, 0.24)');
  upSpecGrad.addColorStop(0.42, 'rgba(190, 165, 205, 0.08)');
  upSpecGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = upSpecGrad;
  ctx.fillRect(60, 100, 480, 260);

  // Subtle bounced iris/caustic under-glow reflected onto the beveled lower rim of the upper lid
  const bounceGlow = ctx.createRadialGradient(
    irisCx,
    upLidMidY + 8,
    10,
    irisCx,
    upLidMidY,
    140
  );
  bounceGlow.addColorStop(0, pal.causticColor);
  bounceGlow.addColorStop(1, 'transparent');
  ctx.save();
  ctx.globalAlpha = 0.22 * (1 - easedBlink * 0.8);
  ctx.fillStyle = bounceGlow;
  ctx.fillRect(60, 120, 480, 240);
  ctx.restore();

  // 3. Overlapping 3-Plate Telescoping Shutter Seams (Upper Lid)
  const plate1SeamY = upperLidControlY - 38;
  const plate2SeamY = upperLidControlY - 82;

  // Inner articulated shutter seam (closest to eye opening)
  ctx.strokeStyle = 'rgba(2, 1, 6, 0.94)';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(80, 290);
  ctx.quadraticCurveTo(300, plate1SeamY, 520, 290);
  ctx.stroke();

  // Machined metallic catch-edge right above seam 1
  ctx.strokeStyle = 'rgba(220, 212, 238, 0.26)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(86, 287.5);
  ctx.quadraticCurveTo(300, plate1SeamY - 2.4, 514, 287.5);
  ctx.stroke();

  // Secondary upper telescoping armor hood seam (clearly revealed as lid closes!)
  ctx.strokeStyle = 'rgba(2, 1, 6, 0.88)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(86, 272);
  ctx.quadraticCurveTo(300, plate2SeamY, 514, 272);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(215, 205, 232, 0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(92, 269.5);
  ctx.quadraticCurveTo(300, plate2SeamY - 2.2, 508, 269.5);
  ctx.stroke();

  // Subtle vertical mechanical panel split lines on the central armored shutter
  ctx.strokeStyle = 'rgba(4, 2, 9, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(222, (300 + plate2SeamY) * 0.5 - 24);
  ctx.lineTo(234, (300 + upperLidControlY) * 0.5 - 6);
  ctx.moveTo(378, (300 + plate2SeamY) * 0.5 - 24);
  ctx.lineTo(366, (300 + upperLidControlY) * 0.5 - 6);
  ctx.stroke();

  // 4. Heavy Matte-Rubber / Carbon Lash-Gasket Lip along Upper Lid Margin
  ctx.strokeStyle = '#09060e';
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.moveTo(76, 300);
  ctx.quadraticCurveTo(300, upperLidControlY - 3, 524, 300);
  ctx.stroke();

  // Fine metallic bevel ridge just above the dark elastomer lip
  ctx.strokeStyle = 'rgba(210, 200, 230, 0.34)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(88, 295.5);
  ctx.quadraticCurveTo(300, upperLidControlY - 7.5, 512, 295.5);
  ctx.stroke();

  // Faint optical telemetry micro-pip embedded in the central upper lid bevel
  ctx.strokeStyle = pal.cyberAccent;
  ctx.globalAlpha = 0.42 + (isQuerying ? 0.32 : 0);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(276, upLidMidY - 5);
  ctx.quadraticCurveTo(300, upLidMidY - 7, 324, upLidMidY - 5);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Recessed micro-rivets across the articulated upper titanium shutter
  const upRivetY1 = (300 + plate1SeamY) * 0.5 + 8;
  drawLidRivet(186, upRivetY1 + 12, 2.2);
  drawLidRivet(256, upRivetY1 - 4, 2.0);
  drawLidRivet(344, upRivetY1 - 4, 2.0);
  drawLidRivet(414, upRivetY1 + 12, 2.2);

  if (easedBlink > 0.2) {
    const upRivetY2 = (300 + plate2SeamY) * 0.5 + 10;
    drawLidRivet(235, upRivetY2, 2.1);
    drawLidRivet(300, upRivetY2 - 6, 2.3);
    drawLidRivet(365, upRivetY2, 2.1);
  }
  ctx.restore();

  // === C. CLOSED INTERLOCKING SEAM DETAIL (When blinking shut) ===
  if (easedBlink > 0.78) {
    const sealAlpha = (easedBlink - 0.78) / 0.22;
    ctx.save();
    ctx.globalAlpha = sealAlpha;
    ctx.strokeStyle = '#020105';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(76, 300);
    ctx.quadraticCurveTo(300, closedMeetingY, 524, 300);
    ctx.stroke();

    // Subtle glowing sensor slit leak right at the center of the interlocked shutters
    ctx.strokeStyle = pal.cyberAccent;
    ctx.globalAlpha = sealAlpha * 0.55;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(255, (300 + closedMeetingY) * 0.5 - 1);
    ctx.quadraticCurveTo(300, (300 + closedMeetingY) * 0.5 + 1, 345, (300 + closedMeetingY) * 0.5 - 1);
    ctx.stroke();
    ctx.restore();
  }

  // === D. MECHANICAL CORNER PIVOT HINGES (Inner & Outer Canthus Actuators) ===
  const drawCornerHinge = (hx: number, dir: 1 | -1) => {
    ctx.drawImage(assets.hingeCanvas, hx - 18, 282);

    // Tiny micro-piston linkage arm extending slightly into lid margin
    ctx.strokeStyle = 'rgba(140, 130, 160, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx + dir * 6, 300);
    ctx.lineTo(hx + dir * 16, 300 - 4 * (1 - easedBlink));
    ctx.stroke();
  };

  drawCornerHinge(79, 1);
  drawCornerHinge(521, -1);

  // Pre-baked deep orbital socket shadow framing the entire chamber perimeter
  ctx.drawImage(assets.socketShadowCanvas, 0, 0);

  // Brief pulse optical flash inside socket when oracle triggers
  if (pulseFlash > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = pulseFlash * 0.36;
    const flashGrad = ctx.createRadialGradient(
      irisCx,
      irisCy,
      12,
      irisCx,
      irisCy,
      210
    );
    flashGrad.addColorStop(0, '#ffffff');
    flashGrad.addColorStop(0.35, pal.collarette);
    flashGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = flashGrad;
    ctx.fillRect(60, 120, 480, 360);
    ctx.restore();
  }

  ctx.restore(); // end almond orbital chamber clip
}
