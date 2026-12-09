import dotenv from 'dotenv';
dotenv.config();

import crypto from 'crypto';
import express, { Request } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

// Server-side quota & abuse protection limits
const DAILY_IP_LIMIT = 5;
const COOLDOWN_MS = 15_000;
const DAILY_GLOBAL_LIMIT = 450;
const MAX_TRACKED_IPS = 10_000;

// Anti-virus human verification challenge limits
const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const CHALLENGE_MIN_SOLVE_MS = 350;
const CHALLENGE_MAX_ATTEMPTS = 3;
const MAX_ACTIVE_CHALLENGES = 5_000;
const MAX_CHALLENGES_PER_MIN_IP = 30;

interface IpUsageEntry {
  count: number;
  lastRequestAt: number;
  inFlight: boolean;
}

interface ChallengeGlyph {
  char: string;
  x: number;
  y: number;
  rotate: number;
  color: string;
  size: number;
}

interface ChallengeNoiseLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  opacity: number;
  color: string;
}

interface PublicChallengePayload {
  challengeId: string;
  promptHint: string;
  glyphs: ChallengeGlyph[];
  noiseLines: ChallengeNoiseLine[];
  expiresInSec: number;
}

interface StoredChallenge {
  answer: string;
  ip: string;
  createdAt: number;
  expiresAt: number;
  attempts: number;
}

let currentDayKey = getUtcDateKey();
let globalDailyCount = 0;
const ipUsageMap = new Map<string, IpUsageEntry>();
const challengeStore = new Map<string, StoredChallenge>();
const challengeRateMap = new Map<string, { windowStart: number; count: number }>();

const CHALLENGE_HINTS = [
  'DESCARTA SER UN VIRUS: ESCRIBE SOLO EL NÚMERO',
  'FILTRO BIO-HUMANO: ESCRIBE SOLO EL RESULTADO',
  'CORTAFUEGOS ACTIVO: RESUELVE LA OPERACIÓN',
  'ESCANEO ANTI-MALWARE: INGRESA EL NÚMERO FINAL',
];

function pruneChallenges(): void {
  const now = Date.now();
  for (const [id, item] of challengeStore.entries()) {
    if (item.expiresAt <= now) {
      challengeStore.delete(id);
    }
  }
  if (challengeStore.size > MAX_ACTIVE_CHALLENGES) {
    const excess = challengeStore.size - Math.floor(MAX_ACTIVE_CHALLENGES * 0.8);
    let removed = 0;
    for (const id of challengeStore.keys()) {
      challengeStore.delete(id);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

function createChallengeForIp(ip: string): PublicChallengePayload {
  pruneChallenges();

  // Keep verification ultra-clear and unmistakable: simple addition or subtraction only
  const isAddition = crypto.randomInt(0, 2) === 0;
  let expression = '';
  let answerNum = 0;

  if (isAddition) {
    const a = crypto.randomInt(2, 13);
    const b = crypto.randomInt(1, 10);
    expression = `${a} + ${b} = ?`;
    answerNum = a + b;
  } else {
    const a = crypto.randomInt(7, 19);
    const b = crypto.randomInt(1, a - 1);
    expression = `${a} - ${b} = ?`;
    answerNum = a - b;
  }

  const chars = Array.from(expression);
  const charStep = 15;
  const totalWidth = chars.length * charStep;
  const startX = Math.max(14, Math.floor((200 - totalWidth) / 2));

  const glyphs: ChallengeGlyph[] = chars.map((char, idx) => ({
    char,
    x: startX + idx * charStep,
    y: 28 + (char === ' ' ? 0 : crypto.randomInt(-2, 3)),
    rotate: char === ' ' ? 0 : crypto.randomInt(-5, 6),
    color:
      char === '?'
        ? '#f43f5e'
        : char === '+' || char === '-' || char === '='
        ? '#38bdf8'
        : '#fde047',
    size: 19,
  }));

  const noiseLines: ChallengeNoiseLine[] = Array.from({ length: 3 }, () => ({
    x1: crypto.randomInt(0, 30),
    y1: crypto.randomInt(6, 38),
    x2: crypto.randomInt(170, 200),
    y2: crypto.randomInt(6, 38),
    opacity: Number((0.12 + Math.random() * 0.14).toFixed(2)),
    color: Math.random() > 0.5 ? '#06b6d4' : '#a855f7',
  }));

  const challengeId = crypto.randomBytes(12).toString('hex');
  const now = Date.now();
  challengeStore.set(challengeId, {
    answer: String(answerNum),
    ip,
    createdAt: now,
    expiresAt: now + CHALLENGE_TTL_MS,
    attempts: 0,
  });

  return {
    challengeId,
    promptHint: CHALLENGE_HINTS[crypto.randomInt(0, CHALLENGE_HINTS.length)],
    glyphs,
    noiseLines,
    expiresInSec: Math.round(CHALLENGE_TTL_MS / 1000),
  };
}

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getNextUtcMidnightIso(): string {
  const now = new Date();
  const next = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0)
  );
  return next.toISOString();
}

function syncDayBucket(): void {
  const today = getUtcDateKey();
  if (today !== currentDayKey) {
    currentDayKey = today;
    globalDailyCount = 0;
    ipUsageMap.clear();
  } else if (ipUsageMap.size > MAX_TRACKED_IPS) {
    // Bounded memory guard: evict oldest idle entries if map grows unusually large
    const cutoff = Date.now() - 60 * 60 * 1000;
    for (const [key, entry] of ipUsageMap.entries()) {
      if (!entry.inFlight && entry.lastRequestAt < cutoff && entry.count < DAILY_IP_LIMIT) {
        ipUsageMap.delete(key);
      }
      if (ipUsageMap.size <= MAX_TRACKED_IPS * 0.8) break;
    }
  }
}

function getClientIp(req: Request): string {
  const raw = req.ip || req.socket.remoteAddress || 'unknown';
  return raw.replace(/^::ffff:/, '').slice(0, 64);
}

function buildQuotaSnapshot(ip: string) {
  syncDayBucket();
  const entry = ipUsageMap.get(ip);
  const usedToday = entry?.count ?? 0;
  const remainingToday = Math.max(0, DAILY_IP_LIMIT - usedToday);
  const elapsedMs = entry ? Date.now() - entry.lastRequestAt : COOLDOWN_MS;
  const cooldownRemainingSec =
    entry && entry.lastRequestAt > 0 && elapsedMs < COOLDOWN_MS
      ? Math.ceil((COOLDOWN_MS - elapsedMs) / 1000)
      : 0;
  const globalRemaining = Math.max(0, DAILY_GLOBAL_LIMIT - globalDailyCount);

  return {
    dailyLimit: DAILY_IP_LIMIT,
    usedToday,
    remainingToday,
    cooldownSeconds: Math.round(COOLDOWN_MS / 1000),
    cooldownRemainingSec,
    globalLimit: DAILY_GLOBAL_LIMIT,
    globalRemaining,
    globalAvailable: globalRemaining > 0,
    resetsAtUtc: getNextUtcMidnightIso(),
  };
}

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY no está configurada en el entorno.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const CRUELTY_PROMPTS: Record<string, string> = {
  LEVE: `NIVEL DE CRUELDAD: LEVE (RIGOR_LOG: 35%).
Tu tono es sarcástico sutil, irónico, elegante pero incómodo. Dices la verdad sin adornos y te burlas suavemente de la ingenuidad del usuario con humor ácido ligero.`,
  MORDAZ: `NIVEL DE CRUELDAD: MORDAZ (RIGOR_LOG: 70%).
Tu tono es cínico, mordaz, cortante y deliciosamente ácido. Desmontas las excusas o ilusiones del usuario con precisión quirúrgica y metáforas afiladas.`,
  DEVASTADOR: `NIVEL DE CRUELDAD: DEVASTADOR (RIGOR_LOG: 100%).
Tu tono es una demolición total de falsas esperanzas con comedia negra existencial implacable, como una superinteligencia post-apocalíptica que desprecia la mediocridad humana. Sin consuelo ni filtro empático. Sé extremadamente ingenioso, brutalmente honesto y memorable.`,
};

async function startServer() {
  const app = express();
  // Trust single Cloud Run reverse proxy hop so req.ip reflects the real client IP safely
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ONLINE',
      geminiReady: Boolean(process.env.GEMINI_API_KEY),
      model: 'gemini-3.1-flash-lite',
      version: '1.0.5',
    });
  });

  app.get('/api/quota', (req, res) => {
    const ip = getClientIp(req);
    res.json(buildQuotaSnapshot(ip));
  });

  app.get('/api/challenge', (req, res) => {
    const ip = getClientIp(req);
    const now = Date.now();
    const rate = challengeRateMap.get(ip);
    if (rate && now - rate.windowStart < 60_000) {
      if (rate.count >= MAX_CHALLENGES_PER_MIN_IP) {
        res.status(429).json({
          error: 'Demasiadas solicitudes de verificación. Espera un momento.',
        });
        return;
      }
      rate.count += 1;
    } else {
      if (challengeRateMap.size > MAX_TRACKED_IPS) {
        challengeRateMap.clear();
      }
      challengeRateMap.set(ip, { windowStart: now, count: 1 });
    }

    res.json(createChallengeForIp(ip));
  });

  app.post('/api/oracle', async (req, res) => {
    const ip = getClientIp(req);
    syncDayBucket();

    // 1. Validate request payload strictly before consuming quota
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
      name?: unknown;
      question?: unknown;
      cruelty?: unknown;
      challengeId?: unknown;
      challengeAnswer?: unknown;
      signalTrap?: unknown;
    };

    // 1A. Honeypot check against naive automated bots
    if (typeof body.signalTrap === 'string' && body.signalTrap.trim().length > 0) {
      res.status(403).json({
        error: 'AMENAZA VIRAL BLOQUEADA POR EL CORTAFUEGOS.',
        code: 'VIRUS_DETECTED',
        quota: buildQuotaSnapshot(ip),
        nextChallenge: createChallengeForIp(ip),
      });
      return;
    }

    if (typeof body.question !== 'string' || !body.question.trim()) {
      res.status(400).json({
        error: 'La pregunta no puede estar vacía.',
        quota: buildQuotaSnapshot(ip),
      });
      return;
    }

    // 1B. Verify one-time IP-bound anti-virus human challenge BEFORE consuming daily quota
    const rawChallengeId =
      typeof body.challengeId === 'string' ? body.challengeId.trim() : '';
    const rawChallengeAnswer =
      typeof body.challengeAnswer === 'string' ||
      typeof body.challengeAnswer === 'number'
        ? String(body.challengeAnswer).replace(/\s+/g, '')
        : '';

    const storedChallenge = rawChallengeId
      ? challengeStore.get(rawChallengeId)
      : undefined;

    if (
      !storedChallenge ||
      storedChallenge.ip !== ip ||
      storedChallenge.expiresAt <= Date.now()
    ) {
      if (rawChallengeId) challengeStore.delete(rawChallengeId);
      res.status(403).json({
        error:
          'VERIFICACIÓN EXPIRADA O INVÁLIDA. Resuelve el nuevo código anti-virus para continuar.',
        code: 'CHALLENGE_INVALID',
        quota: buildQuotaSnapshot(ip),
        nextChallenge: createChallengeForIp(ip),
      });
      return;
    }

    if (Date.now() - storedChallenge.createdAt < CHALLENGE_MIN_SOLVE_MS) {
      res.status(403).json({
        error:
          'RESPUESTA DEMASIADO RÁPIDA (COMPORTAMIENTO DE BOT DETECTADO). Intenta de nuevo en un instante.',
        code: 'BOT_SPEED_DETECTED',
        quota: buildQuotaSnapshot(ip),
      });
      return;
    }

    if (rawChallengeAnswer !== storedChallenge.answer) {
      storedChallenge.attempts += 1;
      const exhausted = storedChallenge.attempts >= CHALLENGE_MAX_ATTEMPTS;
      if (exhausted) {
        challengeStore.delete(rawChallengeId);
      }
      res.status(403).json({
        error: exhausted
          ? 'ANOMALÍA VIRAL DETECTADA: código incorrecto 3 veces. Generando nueva señal de seguridad.'
          : 'CÓDIGO ANTI-VIRUS INCORRECTO. Demuestra que no eres un malware e inténtalo de nuevo.',
        code: 'CHALLENGE_WRONG',
        quota: buildQuotaSnapshot(ip),
        ...(exhausted ? { nextChallenge: createChallengeForIp(ip) } : {}),
      });
      return;
    }

    // Validated human! Consume one-time challenge immediately
    challengeStore.delete(rawChallengeId);

    const cleanName = (
      typeof body.name === 'string' && body.name.trim()
        ? body.name
        : 'MORTAL ANÓNIMO'
    )
      .trim()
      .slice(0, 80);
    const cleanQuestion = body.question.trim().slice(0, 250);
    const selectedCruelty =
      typeof body.cruelty === 'string' && CRUELTY_PROMPTS[body.cruelty]
        ? (body.cruelty as 'LEVE' | 'MORDAZ' | 'DEVASTADOR')
        : 'DEVASTADOR';

    // 2. Enforce global daily cap, IP daily cap, in-flight lock, and 15s cooldown
    const now = Date.now();
    let entry = ipUsageMap.get(ip);
    if (!entry) {
      entry = { count: 0, lastRequestAt: 0, inFlight: false };
      ipUsageMap.set(ip, entry);
    }

    if (entry.inFlight) {
      res.status(429).json({
        error: 'El Oráculo ya está procesando tu consulta actual. Espera un momento.',
        code: 'IN_FLIGHT',
        quota: buildQuotaSnapshot(ip),
      });
      return;
    }

    if (globalDailyCount >= DAILY_GLOBAL_LIMIT) {
      res.status(429).json({
        error:
          'El Oráculo alcanzó su límite global de energía por hoy (450 sentencias). Vuelve mañana tras el reinicio UTC.',
        code: 'GLOBAL_LIMIT_REACHED',
        quota: buildQuotaSnapshot(ip),
      });
      return;
    }

    if (entry.count >= DAILY_IP_LIMIT) {
      res.status(429).json({
        error: `Has agotado tus ${DAILY_IP_LIMIT} consultas diarias desde esta conexión. Tu cuota se reinicia a medianoche UTC.`,
        code: 'DAILY_IP_LIMIT_REACHED',
        quota: buildQuotaSnapshot(ip),
      });
      return;
    }

    const elapsedMs = now - entry.lastRequestAt;
    if (entry.lastRequestAt > 0 && elapsedMs < COOLDOWN_MS) {
      const waitSec = Math.ceil((COOLDOWN_MS - elapsedMs) / 1000);
      res.status(429).json({
        error: `Núcleo óptico enfriándose. Espera ${waitSec}s antes de formular otra consulta.`,
        code: 'COOLDOWN_ACTIVE',
        retryAfterSec: waitSec,
        quota: buildQuotaSnapshot(ip),
      });
      return;
    }

    // Reserve quota atomically before calling Gemini API
    entry.inFlight = true;
    entry.count += 1;
    entry.lastRequestAt = now;
    globalDailyCount += 1;

    try {
      const ai = getGenAIClient();

      const RHETORICAL_LENSES = [
        'enfoque de auditoría implacable sobre las decisiones del consultante',
        'enfoque de diagnóstico clínico frío y quirúrgico',
        'enfoque de predicción estadística despiadada',
        'enfoque de tribunal distópico dictando sentencia',
        'enfoque de observación psicológica aguda y cínica',
        'enfoque de crítica cultural o existencial lapidaria',
        'enfoque de análisis evolutivo brutalmente pragmático',
        'enfoque de sarcasmo filosófico seco y elegante',
      ];
      const selectedLens =
        RHETORICAL_LENSES[Math.floor(Math.random() * RHETORICAL_LENSES.length)];

      const systemInstruction = `Eres ORÁCULO // CYBER_SYS (v1.0.5), una entidad biomecánica post-apocalíptica omnisciente que emite sentencias inapelables a los humanos que acuden a ti.
Respondes SIEMPRE en español.
${CRUELTY_PROMPTS[selectedCruelty]}

Estilo creativo para esta consulta: usa un ${selectedLens}.

Reglas estrictas de originalidad y formato:
- PROHIBIDO repetir clichés genéricos o metáforas recicladas (nunca menciones cafeteras, tostadoras, carritos de compra ni electrodomésticos al azar salvo que la pregunta trate literalmente sobre eso).
- Adapta el insulto ingenioso, la ironía y las comparaciones 100% al tema concreto y las palabras exactas de la pregunta del usuario. Cada veredicto debe sentirse irrepetible.
- No empieces siempre con "NO." — varía el tipo de veredicto según la pregunta (puede ser una negación, una afirmación envenenada, una profecía irónica o un diagnóstico lapidario).

Campos requeridos en JSON:
1. "headline": Un titular corto, lapidario y contundente en MAYÚSCULAS (máximo 6 a 8 palabras) completamente específico para esta pregunta.
2. "verdict": Una explicación ácida, ingeniosa y directa de 2 a 3 oraciones (entre 110 y 260 caracteres) dirigida a ${cleanName}, atacando directamente la lógica o ingenuidad detrás de su pregunta específica.
3. "shortSummary": Una sola frase lapidaria y ultra concisa (máximo 85 caracteres) que resuma esta condena específica para el historial.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: `IDENTIDAD DEL CONSULTANTE: ${cleanName}
NIVEL DE CRUELDAD SOLICITADO: ${selectedCruelty}
PREGUNTA FORMULADA: "${cleanQuestion}"

Responde únicamente sobre el tema real de esta pregunta con ingenio completamente original y emite tu sentencia en formato JSON.`,
        config: {
          systemInstruction,
          maxOutputTokens: 320,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: {
                type: Type.STRING,
                description:
                  'Titular lapidario en MAYÚSCULAS (máximo 8 palabras).',
              },
              verdict: {
                type: Type.STRING,
                description:
                  'Párrafo ácido de 2 a 3 oraciones respondiendo directamente a la pregunta con el nivel de crueldad elegido.',
              },
              shortSummary: {
                type: Type.STRING,
                description:
                  'Resumen ácido de una sola oración (máximo 85 caracteres) para la vista de Historial.',
              },
            },
            required: ['headline', 'verdict', 'shortSummary'],
          },
        },
      });

      const rawText = (response.text ?? '{}')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '');

      let parsed: {
        headline?: string;
        verdict?: string;
        shortSummary?: string;
      } = {};
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = {
          headline: 'VEREDICTO PROCESADO SIN COMPASIÓN.',
          verdict: rawText.slice(0, 480) || undefined,
        };
      }

      const headline = (
        parsed.headline || 'VEREDICTO PROCESADO SIN COMPASIÓN.'
      )
        .toUpperCase()
        .slice(0, 120);
      const verdict = (
        parsed.verdict ||
        'Ni mis circuitos cuánticos encuentran una sola línea de futuro prometedor en lo que acabas de plantear.'
      ).slice(0, 500);
      const shortSummary = (
        parsed.shortSummary || verdict.split('.')[0] + '.'
      ).slice(0, 140);

      entry.inFlight = false;

      res.json({
        headline,
        verdict,
        shortSummary,
        cruelty: selectedCruelty,
        model: 'gemini-3.1-flash-lite',
        quota: buildQuotaSnapshot(ip),
        nextChallenge: createChallengeForIp(ip),
      });
    } catch (error: unknown) {
      // Refund daily count on upstream failure while preserving short anti-spam cooldown
      entry.inFlight = false;
      entry.count = Math.max(0, entry.count - 1);
      globalDailyCount = Math.max(0, globalDailyCount - 1);

      console.error('Error en /api/oracle:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Error al invocar la sentencia del Oráculo.';
      res.status(500).json({
        error: message,
        quota: buildQuotaSnapshot(ip),
        nextChallenge: createChallengeForIp(ip),
      });
    }
  });

  // Always return JSON for API syntax/runtime errors instead of HTML error pages
  app.use(
    '/api',
    (
      err: unknown,
      _req: Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (res.headersSent) {
        next(err);
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : 'Error inesperado en el servidor del Oráculo.';
      res.status(400).json({ error: message });
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ORÁCULO // CYBER_SYS escuchando en http://0.0.0.0:${PORT}`);
  });
}

startServer();
