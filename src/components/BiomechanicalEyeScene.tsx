import React, { useEffect, useRef } from 'react';
import { CrueltyLevel } from '../firebase';
import {
  createRealisticEyeAssets,
  renderRealisticEyeFrame,
} from '../utils/realisticEyeRenderer';

interface BiomechanicalEyeSceneProps {
  isQuerying: boolean;
  cruelty: CrueltyLevel;
  pulseTriggerCount: number;
}

interface ThemeConfig {
  primary: string;
  secondary: string;
  accent: string;
  sparkRate: number;
  cableSpeed: number;
  pupilBase: number;
  glowStyle: string;
}

const THEMES: Record<CrueltyLevel, ThemeConfig> = {
  LEVE: {
    primary: '#c026d3',
    secondary: '#fde047',
    accent: '#06b6d4',
    sparkRate: 1.0,
    cableSpeed: 1.0,
    pupilBase: 0.95,
    glowStyle:
      'radial-gradient(circle, rgba(147,51,234,0.34) 0%, rgba(120,53,15,0.18) 48%, transparent 72%)',
  },
  MORDAZ: {
    primary: '#06b6d4',
    secondary: '#a855f7',
    accent: '#f43f5e',
    sparkRate: 1.65,
    cableSpeed: 1.4,
    pupilBase: 0.78,
    glowStyle:
      'radial-gradient(circle, rgba(6,182,212,0.36) 0%, rgba(159,18,57,0.22) 48%, transparent 74%)',
  },
  DEVASTADOR: {
    primary: '#f43f5e',
    secondary: '#fde047',
    accent: '#06b6d4',
    sparkRate: 2.5,
    cableSpeed: 1.9,
    pupilBase: 0.58,
    glowStyle:
      'radial-gradient(circle, rgba(225,29,72,0.44) 0%, rgba(120,53,15,0.26) 46%, transparent 74%)',
  },
};

interface Cable {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  thick: number;
  sag: number;
  moss: boolean;
  phase: number;
  freq: number;
  amp: number;
  pulsePos: number;
  pulseSpeed: number;
  hasPulse: boolean;
}

interface Spark {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  life: number;
  decay: number;
  size: number;
  isNeon: boolean;
}

interface AshParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  color: string;
}

interface CircuitTrace {
  x: number;
  y: number;
  len1: number;
  len2: number;
  len3: number;
  dir: number;
  color: string;
  alpha: number;
}

interface GlitchBlock {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  baseAlpha: number;
  flickerSpeed: number;
  phase: number;
}

interface ElectricArc {
  points: { x: number; y: number }[];
  life: number;
  color: string;
}

export const BiomechanicalEyeScene: React.FC<BiomechanicalEyeSceneProps> = ({
  isQuerying,
  cruelty,
  pulseTriggerCount,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const eyeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const eyeMonolithRef = useRef<HTMLDivElement | null>(null);
  const coordsReadoutRef = useRef<HTMLSpanElement | null>(null);

  const crueltyRef = useRef<CrueltyLevel>(cruelty);
  crueltyRef.current = cruelty;

  const isQueryingRef = useRef<boolean>(isQuerying);
  isQueryingRef.current = isQuerying;

  // Store burst trigger callback in ref so pulseTriggerCount or cruelty change can invoke it
  const triggerPulseFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const bgCanvas = bgCanvasRef.current;
    const fxCanvas = fxCanvasRef.current;
    const eyeCanvas = eyeCanvasRef.current;
    if (!bgCanvas || !fxCanvas || !eyeCanvas) return;

    const bgCtx = bgCanvas.getContext('2d');
    const fxCtx = fxCanvas.getContext('2d');
    const eyeCtx = eyeCanvas.getContext('2d');
    if (!bgCtx || !fxCtx || !eyeCtx) return;

    // Configure Retina-sharp 600x600 eyeball render target & pre-bake procedural eye textures
    const eyeDpr = Math.min(window.devicePixelRatio || 1, 2);
    eyeCanvas.width = Math.round(600 * eyeDpr);
    eyeCanvas.height = Math.round(600 * eyeDpr);
    eyeCtx.setTransform(eyeDpr, 0, 0, eyeDpr, 0, 0);
    const eyeAssets = createRealisticEyeAssets();

    // Offscreen static canvas for right-side circuits & pre-baked pulse sprites per cruelty theme
    const staticBgCanvas = document.createElement('canvas');
    const staticBgCtx = staticBgCanvas.getContext('2d');

    const pulseSprites: Record<CrueltyLevel, HTMLCanvasElement> = {
      LEVE: document.createElement('canvas'),
      MORDAZ: document.createElement('canvas'),
      DEVASTADOR: document.createElement('canvas'),
    };
    (Object.keys(THEMES) as CrueltyLevel[]).forEach((lvl) => {
      const sp = pulseSprites[lvl];
      sp.width = 40;
      sp.height = 40;
      const sctx = sp.getContext('2d');
      if (!sctx) return;
      const grad = sctx.createRadialGradient(20, 20, 1, 20, 20, 18);
      grad.addColorStop(0, '#fde047');
      grad.addColorStop(0.4, THEMES[lvl].primary);
      grad.addColorStop(1, 'transparent');
      sctx.fillStyle = grad;
      sctx.beginPath();
      sctx.arc(20, 20, 18, 0, Math.PI * 2);
      sctx.fill();
    });

    let width = window.innerWidth;
    let height = window.innerHeight;
    let eyeCenter = { x: width * 0.26, y: height * 0.5 };

    const mouse = {
      x: width * 0.55,
      y: height * 0.5,
      vx: 0,
      vy: 0,
      lastX: width * 0.55,
      lastY: height * 0.5,
      speed: 0,
    };

    const eyeState = {
      gazeX: 0,
      gazeY: 0,
      saccadeX: 0,
      saccadeY: 0,
      nextSaccadeAt: 0,
      tiltX: 0,
      tiltY: 0,
      pupilScale: 0.85,
      blinkPhase: 0, // 0 = open, 1 = closing, 2 = holding closed, 3 = opening
      blinkAmount: 0,
      blinkTimer: 0,
      pendingDoubleBlink: false,
      pulseFlash: 0,
    };

    let cables: Cable[] = [];
    const sparks: Spark[] = [];
    let ashParticles: AshParticle[] = [];
    let circuitTraces: CircuitTrace[] = [];
    let glitchBlocks: GlitchBlock[] = [];
    const electricArcs: ElectricArc[] = [];

    const getCubicBezierPoint = (
      t: number,
      p0: { x: number; y: number },
      p1: { x: number; y: number },
      p2: { x: number; y: number },
      p3: { x: number; y: number }
    ) => {
      const u = 1 - t;
      const tt = t * t;
      const uu = u * u;
      const uuu = uu * u;
      const ttt = tt * t;

      return {
        x:
          uuu * p0.x +
          3 * uu * t * p1.x +
          3 * u * tt * p2.x +
          ttt * p3.x,
        y:
          uuu * p0.y +
          3 * uu * t * p1.y +
          3 * u * tt * p2.y +
          ttt * p3.y,
      };
    };

    const initCables = () => {
      cables = [];
      const ex = eyeCenter.x;
      const ey = eyeCenter.y;
      const r = Math.min(width, height) * 0.16;

      const cableBlueprints = [
        { sx: ex + r * 0.35, sy: ey - r * 0.35, tx: width * 0.72, ty: -40, thick: 14, sag: -90, moss: true },
        { sx: ex + r * 0.45, sy: ey - r * 0.25, tx: width * 0.85, ty: -30, thick: 10, sag: -60, moss: true },
        { sx: ex + r * 0.55, sy: ey - r * 0.1, tx: width + 40, ty: height * 0.12, thick: 16, sag: -110, moss: true },
        { sx: ex + r * 0.5, sy: ey - r * 0.05, tx: width + 40, ty: height * 0.26, thick: 9, sag: -45, moss: false },

        { sx: ex + r * 0.45, sy: ey + r * 0.35, tx: width + 50, ty: height * 0.58, thick: 15, sag: 95, moss: true },
        { sx: ex + r * 0.35, sy: ey + r * 0.48, tx: width + 40, ty: height * 0.76, thick: 12, sag: 120, moss: true },
        { sx: ex + r * 0.25, sy: ey + r * 0.55, tx: width * 0.92, ty: height + 40, thick: 11, sag: 80, moss: true },
        { sx: ex + r * 0.15, sy: ey + r * 0.65, tx: width * 0.64, ty: height + 50, thick: 14, sag: 65, moss: false },
        { sx: ex + r * 0.05, sy: ey + r * 0.68, tx: width * 0.56, ty: height + 50, thick: 8, sag: 40, moss: false },

        { sx: ex - r * 0.15, sy: ey - r * 0.72, tx: width * 0.22, ty: -40, thick: 11, sag: -40, moss: false },
        { sx: ex + r * 0.1, sy: ey - r * 0.68, tx: width * 0.38, ty: -40, thick: 9, sag: -50, moss: true },
        { sx: ex + r * 0.25, sy: ey - r * 0.6, tx: width * 0.48, ty: -40, thick: 8, sag: -30, moss: false },

        { sx: ex - r * 0.55, sy: ey - r * 0.35, tx: -40, ty: height * 0.18, thick: 13, sag: -30, moss: false },
        { sx: ex - r * 0.62, sy: ey - r * 0.2, tx: -40, ty: height * 0.28, thick: 10, sag: 20, moss: true },
        { sx: ex - r * 0.58, sy: ey - r * 0.08, tx: -40, ty: height * 0.36, thick: 8, sag: 35, moss: false },
      ];

      cableBlueprints.forEach((bp, idx) => {
        cables.push({
          ...bp,
          phase: idx * 0.85 + Math.random() * 2,
          freq: 0.0012 + Math.random() * 0.0008,
          amp: 18 + Math.random() * 24,
          pulsePos: Math.random(),
          pulseSpeed: 0.002 + Math.random() * 0.003,
          hasPulse: idx % 2 === 0,
        });
      });
    };

    const initCircuitGlitches = () => {
      circuitTraces = [];
      glitchBlocks = [];

      const startX = width * 0.46;
      const endX = width * 0.96;

      for (let i = 0; i < 18; i++) {
        const yBase = height * (0.18 + (i / 18) * 0.68);
        circuitTraces.push({
          x: startX + Math.random() * 140,
          y: yBase,
          len1: 60 + Math.random() * 140,
          len2: 30 + Math.random() * 60,
          len3: 80 + Math.random() * 190,
          dir: Math.random() > 0.5 ? 1 : -1,
          color:
            i % 3 === 0 ? '#fde047' : i % 2 === 0 ? '#d946ef' : '#06b6d4',
          alpha: 0.18 + Math.random() * 0.35,
        });
      }

      for (let i = 0; i < 36; i++) {
        glitchBlocks.push({
          x: startX + Math.random() * (endX - startX),
          y: height * (0.16 + Math.random() * 0.68),
          w: 18 + Math.random() * 95,
          h: 3 + Math.random() * 12,
          color:
            Math.random() > 0.42
              ? '#d946ef'
              : Math.random() > 0.3
              ? '#06b6d4'
              : '#fde047',
          baseAlpha: 0.15 + Math.random() * 0.45,
          flickerSpeed: 0.005 + Math.random() * 0.02,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const initAshParticles = () => {
      ashParticles = [];
      for (let i = 0; i < 65; i++) {
        ashParticles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: 0.15 + Math.random() * 0.45,
          vy: -0.25 - Math.random() * 0.55,
          r: 0.8 + Math.random() * 2.2,
          alpha: 0.15 + Math.random() * 0.45,
          color: Math.random() > 0.5 ? '#fde047' : '#d946ef',
        });
      }
    };

    const bakeStaticBg = () => {
      if (!staticBgCtx) return;
      staticBgCanvas.width = width;
      staticBgCanvas.height = height;
      staticBgCtx.clearRect(0, 0, width, height);
      staticBgCtx.save();
      staticBgCtx.translate(width * 0.68, height * 0.5);
      staticBgCtx.rotate(0.16);
      staticBgCtx.translate(-width * 0.68, -height * 0.5);

      const winX = width * 0.51;
      const winY = height * 0.46;
      staticBgCtx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
      staticBgCtx.fillStyle = 'rgba(14, 8, 28, 0.45)';
      staticBgCtx.lineWidth = 1;
      staticBgCtx.beginPath();
      staticBgCtx.rect(winX, winY, 175, 92);
      staticBgCtx.fill();
      staticBgCtx.stroke();
      staticBgCtx.fillStyle = 'rgba(253, 224, 71, 0.18)';
      staticBgCtx.fillRect(winX + 8, winY + 22, 145, 14);

      circuitTraces.forEach((tr) => {
        staticBgCtx.strokeStyle = tr.color;
        staticBgCtx.globalAlpha = tr.alpha;
        staticBgCtx.lineWidth = 1.3;

        const x1 = tr.x + tr.len1;
        const y1 = tr.y;
        const x2 = x1 + tr.len2;
        const y2 = y1 + tr.len2 * 0.6 * tr.dir;
        const x3 = x2 + tr.len3;
        const y3 = y2;

        staticBgCtx.beginPath();
        staticBgCtx.moveTo(tr.x, tr.y);
        staticBgCtx.lineTo(x1, y1);
        staticBgCtx.lineTo(x2, y2);
        staticBgCtx.lineTo(x3, y3);
        staticBgCtx.stroke();

        staticBgCtx.fillStyle = tr.color;
        staticBgCtx.beginPath();
        staticBgCtx.arc(x3, y3, 2.5, 0, Math.PI * 2);
        staticBgCtx.fill();
      });
      staticBgCtx.restore();
    };

    const resizeCanvases = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      bgCanvas.width = width;
      bgCanvas.height = height;
      fxCanvas.width = width;
      fxCanvas.height = height;
      eyeCenter = { x: width >= 1024 ? width * 0.26 : width * 0.5, y: height * 0.5 };
      initCables();
      initCircuitGlitches();
      initAshParticles();
      bakeStaticBg();
    };

    const spawnWeldingSparks = (
      originX: number,
      originY: number,
      count: number,
      baseAngle: number | null = null,
      spread = Math.PI
    ) => {
      for (let i = 0; i < count; i++) {
        const angle =
          baseAngle !== null
            ? baseAngle + (Math.random() - 0.5) * spread
            : Math.random() * Math.PI * 2;
        const speed = 2.5 + Math.random() * 11.5;

        sparks.push({
          x: originX + (Math.random() - 0.5) * 8,
          y: originY + (Math.random() - 0.5) * 8,
          prevX: originX,
          prevY: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - Math.random() * 2.5,
          gravity: 0.16 + Math.random() * 0.12,
          drag: 0.975,
          life: 1.0,
          decay: 0.014 + Math.random() * 0.026,
          size: 1.2 + Math.random() * 2.4,
          isNeon: Math.random() > 0.78,
        });
      }
    };

    const spawnElectricArc = (x1: number, y1: number, x2: number, y2: number) => {
      const currentTheme = THEMES[crueltyRef.current];
      const points = [{ x: x1, y: y1 }];
      const segments = 7;
      for (let i = 1; i < segments; i++) {
        const t = i / segments;
        points.push({
          x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 34,
          y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 34,
        });
      }
      points.push({ x: x2, y: y2 });

      electricArcs.push({
        points,
        life: 1.0,
        color: Math.random() > 0.45 ? currentTheme.primary : '#38bdf8',
      });
    };

    const triggerMechanicalBlink = (allowDouble = false) => {
      if (eyeState.blinkPhase !== 0) return;
      eyeState.blinkPhase = 1;
      eyeState.blinkTimer = 0;
      eyeState.pendingDoubleBlink = allowDouble && Math.random() < 0.22;
      spawnWeldingSparks(eyeCenter.x, eyeCenter.y, 10, 0, Math.PI * 2);
    };

    triggerPulseFnRef.current = () => {
      triggerMechanicalBlink(false);
      eyeState.pulseFlash = 1.0;
      const ex = eyeCenter.x;
      const ey = eyeCenter.y;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        spawnWeldingSparks(
          ex + Math.cos(ang) * 120,
          ey + Math.sin(ang) * 120,
          18,
          ang,
          1.4
        );
        spawnElectricArc(
          ex,
          ey,
          ex + Math.cos(ang) * 260,
          ey + Math.sin(ang) * 260
        );
      }
    };

    const drawRightSideCircuits = (time: number) => {
      bgCtx.drawImage(staticBgCanvas, 0, 0);

      bgCtx.save();
      bgCtx.translate(width * 0.68, height * 0.5);
      bgCtx.rotate(0.16);
      bgCtx.translate(-width * 0.68, -height * 0.5);

      glitchBlocks.forEach((b) => {
        const flicker = Math.sin(time * b.flickerSpeed + b.phase);
        if (flicker > -0.2) {
          const shiftX = flicker > 0.88 ? (Math.random() - 0.5) * 18 : 0;
          bgCtx.fillStyle = b.color;
          bgCtx.globalAlpha = b.baseAlpha * (0.5 + 0.5 * Math.abs(flicker));
          bgCtx.fillRect(b.x + shiftX, b.y, b.w, b.h);
        }
      });

      bgCtx.restore();
    };

    const drawFloatingCables = (time: number, dt: number) => {
      const currentTheme = THEMES[crueltyRef.current];
      const pulseSprite = pulseSprites[crueltyRef.current];
      const speedMult = currentTheme.cableSpeed * (isQueryingRef.current ? 1.5 : 1);

      bgCtx.save();

      cables.forEach((c, idx) => {
        const wave1 = Math.sin(time * c.freq * speedMult + c.phase) * c.amp;
        const wave2 =
          Math.cos(time * c.freq * 0.85 * speedMult + c.phase * 1.3) *
          (c.amp * 1.15);

        const p0 = { x: c.sx, y: c.sy };
        const p3 = { x: c.tx, y: c.ty };

        const p1 = {
          x: c.sx + (c.tx - c.sx) * 0.33 + wave1 * 0.6,
          y: c.sy + (c.ty - c.sy) * 0.33 + c.sag + wave2,
        };
        const p2 = {
          x: c.sx + (c.tx - c.sx) * 0.66 - wave2 * 0.6,
          y: c.sy + (c.ty - c.sy) * 0.66 + c.sag * 0.7 + wave1,
        };

        // Cursor repulsion on cables
        [p1, p2].forEach((pt) => {
          const dx = pt.x - mouse.x;
          const dy = pt.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 220 && dist > 1) {
            const force = ((220 - dist) / 220) * 38;
            pt.x += (dx / dist) * force;
            pt.y += (dy / dist) * force;
          }
        });

        bgCtx.lineCap = 'round';

        // 1. Deep shadow
        bgCtx.beginPath();
        bgCtx.moveTo(p0.x, p0.y + 8);
        bgCtx.bezierCurveTo(
          p1.x,
          p1.y + 8,
          p2.x,
          p2.y + 8,
          p3.x,
          p3.y + 8
        );
        bgCtx.strokeStyle = 'rgba(2, 1, 5, 0.85)';
        bgCtx.lineWidth = c.thick + 6;
        bgCtx.stroke();

        // 2. Dark metallic body
        bgCtx.beginPath();
        bgCtx.moveTo(p0.x, p0.y);
        bgCtx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
        bgCtx.strokeStyle = '#140e1d';
        bgCtx.lineWidth = c.thick;
        bgCtx.stroke();

        // 3. Corrugated biomechanical segments (butt cap avoids heavy round-cap dash tessellation)
        bgCtx.lineCap = 'butt';
        bgCtx.beginPath();
        bgCtx.moveTo(p0.x, p0.y);
        bgCtx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
        bgCtx.strokeStyle = 'rgba(45, 32, 60, 0.85)';
        bgCtx.lineWidth = Math.max(1, c.thick - 2);
        bgCtx.setLineDash([4, 7]);
        bgCtx.stroke();
        bgCtx.setLineDash([]);
        bgCtx.lineCap = 'round';

        // 4. Specular highlight ridge
        bgCtx.beginPath();
        bgCtx.moveTo(p0.x, p0.y - c.thick * 0.22);
        bgCtx.bezierCurveTo(
          p1.x,
          p1.y - c.thick * 0.22,
          p2.x,
          p2.y - c.thick * 0.22,
          p3.x,
          p3.y - c.thick * 0.22
        );
        bgCtx.strokeStyle =
          idx % 3 === 0
            ? 'rgba(245, 158, 11, 0.22)'
            : 'rgba(192, 38, 211, 0.25)';
        bgCtx.lineWidth = 1.6;
        bgCtx.stroke();

        // 5. Post-apocalyptic moss & corrosion clusters
        if (c.moss) {
          for (let m = 0.22; m <= 0.78; m += 0.26) {
            const mp = getCubicBezierPoint(m, p0, p1, p2, p3);
            bgCtx.fillStyle = 'rgba(74, 107, 45, 0.42)';
            bgCtx.beginPath();
            bgCtx.arc(mp.x, mp.y + 2, c.thick * 0.58, 0, Math.PI * 2);
            bgCtx.fill();

            bgCtx.fillStyle = 'rgba(132, 204, 22, 0.22)';
            bgCtx.beginPath();
            bgCtx.arc(mp.x - 4, mp.y - 2, c.thick * 0.35, 0, Math.PI * 2);
            bgCtx.fill();
          }
        }

        // 6. Energy packets travelling along cables (pre-baked sprite)
        if (c.hasPulse) {
          c.pulsePos = (c.pulsePos + c.pulseSpeed * speedMult * dt) % 1;
          const pulsePt = getCubicBezierPoint(c.pulsePos, p0, p1, p2, p3);
          bgCtx.drawImage(pulseSprite, pulsePt.x - 20, pulsePt.y - 20);
        }
      });

      bgCtx.restore();
    };

    let wasTwitching = false;

    const updateEyeTracking = (time: number, dt: number) => {
      const currentTheme = THEMES[crueltyRef.current];
      const dx = mouse.x - eyeCenter.x;
      const dy = mouse.y - eyeCenter.y;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      // Subtle organic micro-saccades (real living eyes constantly make tiny scanning darts)
      if (time > eyeState.nextSaccadeAt) {
        const amp = isQueryingRef.current ? 0.16 : 0.055;
        eyeState.saccadeX = (Math.random() - 0.5) * 2 * amp;
        eyeState.saccadeY = (Math.random() - 0.5) * 2 * amp * 0.7;
        eyeState.nextSaccadeAt =
          time +
          (isQueryingRef.current
            ? 140 + Math.random() * 260
            : 550 + Math.random() * 1450);
      }

      const factor = Math.min(dist / 390, 1);
      const targetGazeX = Math.cos(angle) * factor + eyeState.saccadeX;
      const targetGazeY = Math.sin(angle) * factor + eyeState.saccadeY;

      const gazeAlpha = 1 - Math.pow(1 - 0.12, dt);
      eyeState.gazeX += (targetGazeX - eyeState.gazeX) * gazeAlpha;
      eyeState.gazeY += (targetGazeY - eyeState.gazeY) * gazeAlpha;

      const targetTiltY = ((mouse.x - eyeCenter.x) / width) * 24;
      const targetTiltX = -((mouse.y - eyeCenter.y) / height) * 20;

      const tiltAlpha = 1 - Math.pow(1 - 0.08, dt);
      eyeState.tiltX += (targetTiltX - eyeState.tiltX) * tiltAlpha;
      eyeState.tiltY += (targetTiltY - eyeState.tiltY) * tiltAlpha;

      mouse.speed *= Math.pow(0.9, dt);
      const speedDilate = Math.min(mouse.speed * 0.004, 0.26);
      const queryShrink = isQueryingRef.current ? -0.18 : 0;
      const targetScale = Math.max(
        0.42,
        currentTheme.pupilBase + speedDilate + queryShrink
      );
      eyeState.pupilScale += (targetScale - eyeState.pupilScale) * gazeAlpha;

      // Smooth organic-mechanical blink physics (fast close, brief hold, smooth reopen)
      if (eyeState.blinkPhase === 1) {
        eyeState.blinkAmount = Math.min(1, eyeState.blinkAmount + 0.23 * dt);
        if (eyeState.blinkAmount >= 1) {
          eyeState.blinkPhase = 2;
          eyeState.blinkTimer = 3;
        }
      } else if (eyeState.blinkPhase === 2) {
        eyeState.blinkTimer -= dt;
        if (eyeState.blinkTimer <= 0) {
          eyeState.blinkPhase = 3;
        }
      } else if (eyeState.blinkPhase === 3) {
        eyeState.blinkAmount = Math.max(0, eyeState.blinkAmount - 0.13 * dt);
        if (eyeState.blinkAmount <= 0) {
          eyeState.blinkPhase = 0;
          if (eyeState.pendingDoubleBlink) {
            eyeState.pendingDoubleBlink = false;
            setTimeout(() => triggerMechanicalBlink(false), 90);
          }
        }
      }

      if (eyeState.pulseFlash > 0.005) {
        eyeState.pulseFlash *= Math.pow(0.88, dt);
      } else {
        eyeState.pulseFlash = 0;
      }

      // Sporadic analog-horror mechanical eye servo twitch (2-3 frames of unsettling jitter + RGB split)
      const isTwitching =
        Math.random() < (isQueryingRef.current ? 0.055 : 0.011);
      const jitterX = isTwitching ? (Math.random() - 0.5) * 12 : 0;
      const jitterY = isTwitching ? (Math.random() - 0.5) * 7 : 0;

      if (eyeMonolithRef.current) {
        eyeMonolithRef.current.style.transform = `rotateX(${eyeState.tiltX.toFixed(
          2
        )}deg) rotateY(${eyeState.tiltY.toFixed(2)}deg) translate3d(${(
          jitterX * 0.45
        ).toFixed(1)}px, ${(jitterY * 0.35).toFixed(1)}px, 0)`;

        if (isTwitching !== wasTwitching) {
          wasTwitching = isTwitching;
          eyeMonolithRef.current.style.filter = isTwitching
            ? 'drop-shadow(-5px 0 0 rgba(6,182,212,0.75)) drop-shadow(5px 0 0 rgba(244,63,94,0.85)) contrast(1.28)'
            : '';
        }
      }

      // Render photorealistic 3D eyeball frame in exact sync with monolith tilt & glitches
      renderRealisticEyeFrame({
        ctx: eyeCtx,
        assets: eyeAssets,
        cruelty: crueltyRef.current,
        time,
        gazeX: eyeState.gazeX + (isTwitching ? (Math.random() - 0.5) * 0.25 : 0),
        gazeY: eyeState.gazeY + (isTwitching ? (Math.random() - 0.5) * 0.18 : 0),
        pupilScale: eyeState.pupilScale * (isTwitching ? 0.8 : 1),
        blinkAmount: eyeState.blinkAmount,
        isQuerying: isQueryingRef.current,
        isTwitching,
        pulseFlash: eyeState.pulseFlash,
      });
    };

    const updateAndDrawSparks = (dt: number) => {
      const currentTheme = THEMES[crueltyRef.current];
      const sparkMult =
        currentTheme.sparkRate * (isQueryingRef.current ? 1.8 : 1);

      fxCtx.clearRect(0, 0, width, height);

      const ex = eyeCenter.x;
      const ey = eyeCenter.y;
      const diamondR = Math.min(width, height) * 0.235;

      const emitterNodes = [
        { x: ex, y: ey - diamondR, angle: -Math.PI * 0.65, spread: 1.2 },
        {
          x: ex + diamondR * 0.45,
          y: ey - diamondR * 0.52,
          angle: -Math.PI * 0.25,
          spread: 1.1,
        },
        {
          x: ex - diamondR * 0.52,
          y: ey + diamondR * 0.42,
          angle: Math.PI * 0.78,
          spread: 1.3,
        },
        { x: ex, y: ey + diamondR, angle: Math.PI * 0.5, spread: 0.9 },
      ];

      emitterNodes.forEach((node, idx) => {
        const chance = (idx === 1 || idx === 2 ? 0.34 : 0.16) * sparkMult * dt;
        if (Math.random() < chance) {
          const burstCount = Math.random() < 0.15 ? 8 : 2;
          spawnWeldingSparks(
            node.x,
            node.y,
            burstCount,
            node.angle,
            node.spread
          );
        }
      });

      if (Math.random() < 0.06 * sparkMult * dt) {
        const n1 =
          emitterNodes[Math.floor(Math.random() * emitterNodes.length)];
        spawnElectricArc(
          n1.x,
          n1.y,
          n1.x + (Math.random() - 0.5) * 130,
          n1.y + (Math.random() - 0.5) * 130
        );
      }

      ashParticles.forEach((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < -10) p.y = height + 10;
        if (p.x > width + 10) p.x = -10;

        fxCtx.fillStyle = p.color;
        fxCtx.globalAlpha = p.alpha;
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        fxCtx.fill();
      });

      fxCtx.save();
      fxCtx.globalCompositeOperation = 'lighter';

      const dragStep = Math.pow(0.975, dt);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.prevX = s.x;
        s.prevY = s.y;

        s.vx *= dragStep;
        s.vy = s.vy * dragStep + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= s.decay * dt;

        if (s.life <= 0 || s.y > height + 40) {
          sparks.splice(i, 1);
          continue;
        }

        let strokeColor = '#fde047';
        if (s.life > 0.75) {
          strokeColor = '#ffffff';
        } else if (s.isNeon) {
          strokeColor = currentTheme.primary;
        } else if (s.life < 0.35) {
          strokeColor = '#ea580c';
        }

        fxCtx.strokeStyle = strokeColor;
        fxCtx.lineWidth = s.size * s.life;
        fxCtx.globalAlpha = Math.min(1, s.life * 1.3);

        fxCtx.beginPath();
        fxCtx.moveTo(s.prevX, s.prevY);
        fxCtx.lineTo(s.x, s.y);
        fxCtx.stroke();

        fxCtx.fillStyle = '#fef9c3';
        fxCtx.beginPath();
        fxCtx.arc(s.x, s.y, s.size * 0.7, 0, Math.PI * 2);
        fxCtx.fill();
      }

      for (let i = electricArcs.length - 1; i >= 0; i--) {
        const arc = electricArcs[i];
        arc.life -= 0.12 * dt;
        if (arc.life <= 0) {
          electricArcs.splice(i, 1);
          continue;
        }

        fxCtx.beginPath();
        arc.points.forEach((pt, idx) => {
          if (idx === 0) fxCtx.moveTo(pt.x, pt.y);
          else fxCtx.lineTo(pt.x, pt.y);
        });

        // Two-pass glow (wide translucent halo + crisp core) instead of shadowBlur
        fxCtx.strokeStyle = arc.color;
        fxCtx.lineWidth = 6 * arc.life;
        fxCtx.globalAlpha = arc.life * 0.28;
        fxCtx.stroke();

        fxCtx.lineWidth = 2 * arc.life;
        fxCtx.globalAlpha = arc.life;
        fxCtx.stroke();
      }

      // Analog-horror horizontal RGB signal tear slices & dead-pixel bursts
      if (Math.random() < (isQueryingRef.current ? 0.14 : 0.032)) {
        const sliceCount = 1 + Math.floor(Math.random() * 3);
        for (let k = 0; k < sliceCount; k++) {
          const sy = Math.random() * height;
          const sh = 1.5 + Math.random() * 5;
          const sw = width * (0.18 + Math.random() * 0.65);
          const sx = Math.random() * (width - sw);

          // Split cyan + crimson chromatic interference bars
          fxCtx.globalAlpha = 0.22 + Math.random() * 0.28;
          fxCtx.fillStyle = '#06b6d4';
          fxCtx.fillRect(sx - 4, sy, sw, sh);
          fxCtx.fillStyle = '#f43f5e';
          fxCtx.fillRect(sx + 4, sy + 1, sw, sh);

          if (Math.random() < 0.45) {
            fxCtx.fillStyle = 'rgba(253, 224, 71, 0.35)';
            fxCtx.fillRect(sx, sy + sh, sw * 0.4, 1);
          }
        }
      }

      // Brief ominous dark power-dip vignette pulse
      if (Math.random() < 0.008) {
        fxCtx.globalCompositeOperation = 'source-over';
        fxCtx.globalAlpha = 0.24;
        fxCtx.fillStyle = '#020105';
        fxCtx.fillRect(0, 0, width, height);
      }

      fxCtx.restore();
    };

    let lastHudX = -1;
    let lastHudY = -1;

    const handleMouseMove = (e: MouseEvent) => {
      mouse.vx = e.clientX - mouse.lastX;
      mouse.vy = e.clientY - mouse.lastY;
      mouse.speed = Math.hypot(mouse.vx, mouse.vy);
      mouse.lastX = mouse.x = e.clientX;
      mouse.lastY = mouse.y = e.clientY;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        mouse.x = e.touches[0].clientX;
        mouse.y = e.touches[0].clientY;
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        target.closest('button, input, textarea, form, a, [role="button"]')
      ) {
        return;
      }
      spawnWeldingSparks(e.clientX, e.clientY, 26);
      spawnElectricArc(eyeCenter.x, eyeCenter.y, e.clientX, e.clientY);
      eyeState.pupilScale = 0.52;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (e.code === 'Space' && !isInput) {
        triggerMechanicalBlink();
      }
    };

    window.addEventListener('resize', resizeCanvases);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown);

    const blinkInterval = setInterval(() => {
      if (Math.random() < 0.65) {
        triggerMechanicalBlink(true);
      }
    }, 4200);

    let animId: number;
    let prevTime = 0;
    const animate = (time: number) => {
      const rawDt = prevTime ? (time - prevTime) / (1000 / 60) : 1;
      prevTime = time;
      const dt = Math.min(Math.max(rawDt, 0.1), 3);

      const rx = Math.round(mouse.x);
      const ry = Math.round(mouse.y);
      if (coordsReadoutRef.current && (rx !== lastHudX || ry !== lastHudY)) {
        lastHudX = rx;
        lastHudY = ry;
        coordsReadoutRef.current.textContent = `TRK_XY: ${String(rx).padStart(
          4,
          '0'
        )} / ${String(ry).padStart(4, '0')}`;
      }

      bgCtx.clearRect(0, 0, width, height);
      drawRightSideCircuits(time);
      drawFloatingCables(time, dt);
      updateEyeTracking(time, dt);
      updateAndDrawSparks(dt);
      animId = requestAnimationFrame(animate);
    };

    resizeCanvases();
    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      clearInterval(blinkInterval);
      window.removeEventListener('resize', resizeCanvases);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Trigger dramatic spark/arc pulse when cruelty changes or pulseTriggerCount increments
  useEffect(() => {
    if (pulseTriggerCount > 0 && triggerPulseFnRef.current) {
      triggerPulseFnRef.current();
    }
  }, [pulseTriggerCount, cruelty]);

  const currentTheme = THEMES[cruelty];

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none">
      {/* 1. CAPA DE REJILLA TÁCTICA Y ÓXIDO */}
      <div className="absolute inset-0 rust-vignette z-0" />
      <div className="absolute inset-0 tactical-grid z-0" />
      <div className="absolute inset-0 tactical-subgrid z-0" />

      {/* 2. DETALLES ARQUITECTÓNICOS POSTAPOCALÍPTICOS (Viga oxidada superior izq y microchips de fondo) */}
      <svg
        className="absolute inset-0 w-full h-full z-[2] opacity-85"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="rustBeamGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2a1810" />
            <stop offset="45%" stopColor="#1a1118" />
            <stop offset="80%" stopColor="#3b1d11" />
            <stop offset="100%" stopColor="#09050d" />
          </linearGradient>
          <pattern
            id="chipPins"
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
          >
            <rect
              x="0"
              y="2"
              width="5"
              height="1.5"
              fill="rgba(245, 158, 11, 0.22)"
            />
          </pattern>
        </defs>

        {/* Viga industrial oxidada esquina superior izquierda */}
        <g>
          <polygon
            points="0,0 240,0 0,295"
            fill="url(#rustBeamGrad)"
            stroke="#5c2d16"
            strokeWidth="1.5"
          />
          <polygon
            points="0,0 195,0 0,240"
            fill="none"
            stroke="rgba(245,158,11,0.18)"
            strokeWidth="1"
            strokeDasharray="10 6"
          />
          <circle
            cx="115"
            cy="24"
            r="10"
            fill="#08040c"
            stroke="#78350f"
            strokeWidth="2.5"
          />
          <circle
            cx="38"
            cy="120"
            r="9"
            fill="#08040c"
            stroke="#78350f"
            strokeWidth="2"
          />
          <rect
            x="155"
            y="72"
            width="18"
            height="7"
            transform="rotate(-51 155 72)"
            fill="#451a03"
            opacity="0.7"
          />
          <rect
            x="142"
            y="88"
            width="18"
            height="7"
            transform="rotate(-51 142 88)"
            fill="#451a03"
            opacity="0.7"
          />
          <rect
            x="75"
            y="170"
            width="18"
            height="7"
            transform="rotate(-51 75 170)"
            fill="#451a03"
            opacity="0.7"
          />
        </g>

        {/* Microchips quemados en la placa madre del fondo */}
        <g transform="translate(175, 110)" opacity="0.55">
          <rect x="-12" y="8" width="114" height="74" fill="url(#chipPins)" />
          <rect x="8" y="-12" width="74" height="114" fill="url(#chipPins)" />
          <rect
            x="0"
            y="0"
            width="90"
            height="90"
            rx="3"
            fill="#0b0713"
            stroke="#4c1d95"
            strokeWidth="1.5"
          />
          <rect
            x="10"
            y="10"
            width="70"
            height="70"
            fill="#130d1e"
            stroke="rgba(245,158,11,0.22)"
            strokeWidth="0.8"
          />
          <text
            x="16"
            y="72"
            fill="rgba(245,158,11,0.3)"
            fontSize="7"
            fontFamily="monospace"
          >
            SYS_ROM // 09X
          </text>
        </g>

        <g transform="translate(220, 740)" opacity="0.45">
          <rect x="-14" y="10" width="138" height="90" fill="url(#chipPins)" />
          <rect x="10" y="-14" width="90" height="138" fill="url(#chipPins)" />
          <rect
            x="0"
            y="0"
            width="110"
            height="110"
            rx="4"
            fill="#08050e"
            stroke="#3b1d11"
            strokeWidth="1.5"
          />
          <rect
            x="14"
            y="14"
            width="82"
            height="82"
            fill="#0d0816"
            stroke="rgba(168,85,247,0.18)"
            strokeWidth="1"
          />
        </g>

        <g transform="translate(495, 675)" opacity="0.4">
          <rect x="-10" y="8" width="100" height="64" fill="url(#chipPins)" />
          <rect x="8" y="-10" width="64" height="100" fill="url(#chipPins)" />
          <rect
            x="0"
            y="0"
            width="80"
            height="80"
            rx="3"
            fill="#07040c"
            stroke="rgba(245,158,11,0.2)"
            strokeWidth="1"
          />
        </g>
      </svg>

      {/* 3. CANVAS DE FONDO: Glitches de circuito a la derecha, cables flotantes con musgo y pulsos */}
      <canvas ref={bgCanvasRef} className="absolute inset-0 w-full h-full z-[5]" />

      {/* 4. MONOLITO GEOMÉTRICO 3D DEL OJO DEL ORÁCULO */}
      <div
        className="eye-stage-3d absolute z-[12] top-[46%] lg:top-1/2 left-1/2 lg:left-[26%] -translate-x-1/2 -translate-y-1/2 opacity-30 sm:opacity-35 lg:opacity-100 transition-opacity duration-500 w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] lg:w-[47vw] lg:h-[47vw] max-w-[630px] max-h-[630px]"
      >
        <div
          ref={eyeMonolithRef}
          className="eye-monolith-3d relative w-full h-full flex items-center justify-center"
        >
          {/* Resplandor abisal detrás del diamante (contenido en inset-12, sin filter: blur en runtime) */}
          <div
            className="absolute inset-12 rounded-full transition-all duration-500 pointer-events-none"
            style={{
              background: currentTheme.glowStyle,
            }}
          />

          {/* SVG Hiper-detallado del Ojo Geométrico Post-Apocalíptico */}
          <svg
            viewBox="0 0 600 600"
            className="w-full h-full overflow-visible"
          >
            <defs>
              <linearGradient
                id="weatheredMetal"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#26192e" />
                <stop offset="25%" stopColor="#120c1a" />
                <stop offset="50%" stopColor="#2e1b18" />
                <stop offset="75%" stopColor="#0d0814" />
                <stop offset="100%" stopColor="#1f1210" />
              </linearGradient>

              <linearGradient id="darkArmor" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#06030a" />
                <stop offset="50%" stopColor="#140c1d" />
                <stop offset="100%" stopColor="#1f1424" />
              </linearGradient>

              <linearGradient
                id="goldNeonEdge"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#c026d3" />
                <stop offset="25%" stopColor="#eab308" />
                <stop offset="50%" stopColor="#be123c" />
                <stop offset="75%" stopColor="#d97706" />
                <stop offset="100%" stopColor="#7e22ce" />
              </linearGradient>
            </defs>

            {/* A. ESTRUCTURA EXTERIOR DEL MONOLITO (ROMBO INDUSTRIAL) */}
            <g>
              <g stroke="#4a2c1d" strokeWidth="1.5" fill="#160f1d">
                <polygon points="105,195 135,140 155,150 125,205" />
                <polygon points="135,165 162,118 180,128 152,175" />
                <polygon points="168,132 192,94 210,104 185,142" />
                <polygon
                  points="415,120 475,180 455,200 395,140"
                  fill="#1e1324"
                  stroke="#78350f"
                />
                <polygon
                  points="125,415 185,475 205,455 145,395"
                  fill="#1b1120"
                  stroke="#78350f"
                />
                <polygon
                  points="465,405 405,465 385,445 445,385"
                  fill="#191022"
                  stroke="#581c87"
                />
              </g>

              <polygon
                points="300,26 574,300 300,574 26,300"
                fill="url(#weatheredMetal)"
                stroke="#78350f"
                strokeWidth="3"
              />

              <g
                stroke="rgba(253, 224, 71, 0.28)"
                strokeWidth="1.2"
                fill="url(#darkArmor)"
              >
                <polygon points="300,42 425,167 300,145 175,167" />
                <polygon points="300,558 425,433 300,455 175,433" />
                <polygon points="42,300 167,175 145,300 167,425" />
                <polygon points="558,300 433,175 455,300 433,425" />
              </g>

              <g
                stroke="rgba(245, 158, 11, 0.38)"
                strokeWidth="1.2"
                fill="none"
              >
                <path d="M 300 35 L 300 185 M 265 115 L 300 85 L 335 115 M 240 145 L 300 110 L 360 145" />
                <path d="M 300 565 L 300 415 M 265 485 L 300 515 L 335 485 M 240 455 L 300 490 L 360 455" />
                <path d="M 38 300 L 135 300 M 95 268 L 65 300 L 95 332" />
                <path d="M 562 300 L 465 300 M 505 268 L 535 300 L 505 332" />
              </g>

              {/* Halo sutil de neón sin bandas gruesas ni feGaussianBlur */}
              <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.11">
                <polygon points="300,26 574,300 300,574 26,300" stroke="url(#goldNeonEdge)" strokeWidth="7" />
                <polyline points="195,152 300,48 405,152" stroke="#e879f9" strokeWidth="7" />
                <polyline points="170,185 300,82 430,185" stroke="#fde047" strokeWidth="6" />
                <polyline points="145,215 300,118 455,215" stroke="#d946ef" strokeWidth="5.5" />
                <polyline points="120,242 300,152 480,242" stroke="#f59e0b" strokeWidth="5" />
                <polyline points="195,448 300,552 405,448" stroke="#e879f9" strokeWidth="7" />
                <polyline points="170,415 300,518 430,415" stroke="#fde047" strokeWidth="6" />
                <polyline points="145,385 300,482 455,385" stroke="#d946ef" strokeWidth="5.5" />
                <polyline points="120,358 300,448 480,358" stroke="#f59e0b" strokeWidth="5" />
              </g>
              <g fill="none" opacity="0.58">
                <polygon
                  points="300,26 574,300 300,574 26,300"
                  stroke="url(#goldNeonEdge)"
                  strokeWidth="2.8"
                />
                <polyline
                  points="195,152 300,48 405,152"
                  stroke="#e879f9"
                  strokeWidth="3"
                />
                <polyline
                  points="170,185 300,82 430,185"
                  stroke="#fde047"
                  strokeWidth="2.5"
                />
                <polyline
                  points="145,215 300,118 455,215"
                  stroke="#d946ef"
                  strokeWidth="2.2"
                />
                <polyline
                  points="120,242 300,152 480,242"
                  stroke="#f59e0b"
                  strokeWidth="2"
                />

                <polyline
                  points="195,448 300,552 405,448"
                  stroke="#e879f9"
                  strokeWidth="3"
                />
                <polyline
                  points="170,415 300,518 430,415"
                  stroke="#fde047"
                  strokeWidth="2.5"
                />
                <polyline
                  points="145,385 300,482 455,385"
                  stroke="#d946ef"
                  strokeWidth="2.2"
                />
                <polyline
                  points="120,358 300,448 480,358"
                  stroke="#f59e0b"
                  strokeWidth="2"
                />
              </g>
            </g>

            {/* B. CAVIDAD ORBITAL OSCURA DETRÁS DEL GLOBO OCULAR */}
            <path
              d="M 76 300 Q 300 124 524 300 Q 300 476 76 300 Z"
              fill="#030106"
              stroke="#1f1429"
              strokeWidth="4"
            />
          </svg>

          {/* GLOBO OCULAR BIOMECÁNICO HIPERREALISTA (Canvas 2D Retina 60FPS) */}
          <canvas
            ref={eyeCanvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          {/* C. BISEL METÁLICO ORBITAL Y COSTURAS LUMINOSAS SOBRE EL OJO */}
          <svg
            viewBox="0 0 600 600"
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          >
            <defs>
              <linearGradient
                id="orbitalTitanium"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#3b2f45" />
                <stop offset="30%" stopColor="#140e1c" />
                <stop offset="65%" stopColor="#2c1d24" />
                <stop offset="100%" stopColor="#09050e" />
              </linearGradient>
              <linearGradient
                id="orbitalAccentRim"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor={currentTheme.accent} stopOpacity="0.55" />
                <stop offset="25%" stopColor={currentTheme.primary} stopOpacity="0.9" />
                <stop offset="50%" stopColor={currentTheme.secondary} stopOpacity="0.8" />
                <stop offset="75%" stopColor={currentTheme.primary} stopOpacity="0.9" />
                <stop offset="100%" stopColor={currentTheme.accent} stopOpacity="0.55" />
              </linearGradient>
            </defs>

            {/* Bisel blindado exterior de titanio desgastado rodeando la cámara de párpados */}
            <path
              d="M 64 300 Q 300 112 536 300 Q 300 488 64 300 Z"
              fill="none"
              stroke="url(#orbitalTitanium)"
              strokeWidth="14"
            />
            {/* Brillo especular metálico superior del bisel orbital */}
            <path
              d="M 68 299 Q 300 116 532 299"
              fill="none"
              stroke="rgba(225, 218, 240, 0.2)"
              strokeWidth="1.4"
            />
            {/* Surco oscuro de encaje entre el monolito y los párpados articulados */}
            <path
              d="M 74 300 Q 300 124 526 300 Q 300 476 74 300 Z"
              fill="none"
              stroke="#040108"
              strokeWidth="5.5"
            />
            {/* Costura óptica sutil incrustada en el marco exterior (halo vectorial sin blur) */}
            <path
              d="M 62 300 Q 300 109 538 300 Q 300 491 62 300 Z"
              fill="none"
              stroke="url(#orbitalAccentRim)"
              strokeWidth="6"
              opacity="0.16"
            />
            <path
              d="M 62 300 Q 300 109 538 300 Q 300 491 62 300 Z"
              fill="none"
              stroke="url(#orbitalAccentRim)"
              strokeWidth="1.2"
              opacity="0.58"
            />

            {/* Micro-remaches y anclajes quirúrgicos en la cuenca orbital */}
            <g fill="#08050e" stroke="#5b4358" strokeWidth="1.2">
              <circle cx="65" cy="300" r="3.4" />
              <circle cx="535" cy="300" r="3.4" />
              <circle cx="192" cy="198" r="2.5" />
              <circle cx="408" cy="198" r="2.5" />
              <circle cx="192" cy="402" r="2.5" />
              <circle cx="408" cy="402" r="2.5" />
              <circle cx="300" cy="113" r="3" />
              <circle cx="300" cy="487" r="3" />
            </g>

            {/* Nodos de energía del diamante exterior */}
            <circle cx="300" cy="26" r="9" fill={currentTheme.secondary} opacity="0.22" />
            <circle cx="300" cy="26" r="3.8" fill={currentTheme.secondary} />
            <circle cx="300" cy="574" r="8" fill={currentTheme.primary} opacity="0.22" />
            <circle cx="300" cy="574" r="3.2" fill={currentTheme.primary} />
            <circle cx="26" cy="300" r="8" fill={currentTheme.accent} opacity="0.22" />
            <circle cx="26" cy="300" r="3.2" fill={currentTheme.accent} />
            <circle cx="574" cy="300" r="9" fill={currentTheme.secondary} opacity="0.22" />
            <circle cx="574" cy="300" r="3.8" fill={currentTheme.secondary} />
          </svg>

          {/* Etiquetas HUD flotantes discretas debajo del Ojo */}
          <div className="hidden lg:flex absolute -bottom-5 left-1/2 -translate-x-1/2 items-center gap-4 font-cyber text-[10px] tracking-[0.22em] text-amber-300/80 uppercase whitespace-nowrap">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-amber-400 inline-block shadow-[0_0_8px_#fbbf24]" />
              <span className="text-amber-400 font-semibold">
                SENSOR ÓPTICO: ACTIVO
              </span>
            </span>
            <span className="text-purple-400/50">//</span>
            <span ref={coordsReadoutRef} className="text-fuchsia-300/85">
              TRK_XY: 0000 / 0000
            </span>
          </div>
        </div>
      </div>

      {/* 5. CANVAS DE PRIMER PLANO: Chispas de soldadura, relámpagos, ceniza y rasgados RGB de señal */}
      <canvas ref={fxCanvasRef} className="absolute inset-0 w-full h-full z-[18]" />

      {/* 5B. ATMÓSFERA ANALOG-HORROR CYBERPUNK: Grano CRT y barrido VHS */}
      <div className="crt-noise absolute inset-0 pointer-events-none z-[18]" />
      <div className="vhs-sweep absolute inset-x-0 top-0 pointer-events-none z-[18]" />

      {/* 6. MARCO TÉCNICO HUD INTERIOR */}
      <div className="hidden sm:block absolute inset-12 top-14 bottom-12 pointer-events-none z-[19] border border-amber-500/15">
        <div className="absolute -top-[1px] -left-[1px] w-5 h-5 border-t-2 border-l-2 border-amber-400/50" />
        <div className="absolute -top-[1px] -right-[1px] w-5 h-5 border-t-2 border-r-2 border-amber-400/50" />
        <div className="absolute -bottom-[1px] -left-[1px] w-5 h-5 border-b-2 border-l-2 border-amber-400/50" />
        <div className="absolute -bottom-[1px] -right-[1px] w-5 h-5 border-b-2 border-r-2 border-amber-400/50" />
      </div>
    </div>
  );
};
