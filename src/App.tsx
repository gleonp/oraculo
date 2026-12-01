/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  CrueltyLevel,
  ConsultationRecord,
  fetchConsultationsBySession,
  saveConsultationToFirestore,
  clearConsultationsBySession,
  generateCyberTimestamp,
  generateRegCode,
  getOrCreateLocalSessionId,
  normalizeSessionId,
  isValidSessionId,
} from './firebase';
import { BiomechanicalEyeScene } from './components/BiomechanicalEyeScene';
import { TopHudNavbar, ScreenTab } from './components/TopHudNavbar';
import { BottomTelemetryBar } from './components/BottomTelemetryBar';
import { ConsultaView } from './components/ConsultaView';
import { RespuestaView } from './components/RespuestaView';
import { InstruccionesView } from './components/InstruccionesView';
import { HistorialView } from './components/HistorialView';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { CyberCursor } from './components/CyberCursor';
import { ErrorBoundary } from './components/ErrorBoundary';

export interface QuotaStatus {
  dailyLimit: number;
  usedToday: number;
  remainingToday: number;
  cooldownSeconds: number;
  cooldownRemainingSec: number;
  globalLimit: number;
  globalRemaining: number;
  globalAvailable: boolean;
  resetsAtUtc: string;
}

export interface ChallengeGlyph {
  char: string;
  x: number;
  y: number;
  rotate: number;
  color: string;
  size: number;
}

export interface ChallengeNoiseLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  opacity: number;
  color: string;
}

export interface AntiVirusChallenge {
  challengeId: string;
  promptHint: string;
  glyphs: ChallengeGlyph[];
  noiseLines: ChallengeNoiseLine[];
  expiresInSec: number;
}

const INITIAL_QUOTA: QuotaStatus = {
  dailyLimit: 5,
  usedToday: 0,
  remainingToday: 5,
  cooldownSeconds: 15,
  cooldownRemainingSec: 0,
  globalLimit: 450,
  globalRemaining: 450,
  globalAvailable: true,
  resetsAtUtc: '',
};

const DEFAULT_FALLBACK_RECORD: ConsultationRecord = {
  id: 'demo_initial_01',
  sessionId: 'ORAC-DEMO-0001',
  name: 'NOSTRA',
  question: '¿Debería renunciar a mi trabajo para dedicarme a la música?',
  cruelty: 'DEVASTADOR',
  headline: 'NO. NI SIQUIERA LO INTENTES.',
  verdict:
    'Tu entusiasmo supera con creces cualquier plan realista. Antes de quemar tus puentes, demuestra que puedes sostener una rutina sin depender de golpes de suerte.',
  shortSummary: 'Demuestra constancia antes de quemar tus puentes.',
  regCode: '0842-A',
  timestampDisplay: '2084.11.04 - 03:41',
  createdAtMs: Date.now(),
};

async function safeReadJson<T>(res: Response): Promise<T | null> {
  const raw = await res.text();
  if (!raw.trim()) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ScreenTab>('CONSULTA');
  // Startup modal for Instructions: open by default at the beginning so users read it, close it, and advance
  const [isInstructionsOpen, setIsInstructionsOpen] = useState<boolean>(true);

  // Privacy-first anonymous session code (no emails or personal data collected)
  const [sessionId, setSessionId] = useState<string>(() => {
    localStorage.removeItem('oraculo_email');
    return getOrCreateLocalSessionId();
  });

  // Form states
  const [name, setName] = useState<string>(() => {
    return localStorage.getItem('oraculo_name') || '';
  });
  const [question, setQuestion] = useState<string>('');
  const [cruelty, setCruelty] = useState<CrueltyLevel>('DEVASTADOR');

  // Server rate-limit, daily quota & anti-virus challenge states
  const [quota, setQuota] = useState<QuotaStatus>(INITIAL_QUOTA);
  const [challenge, setChallenge] = useState<AntiVirusChallenge | null>(null);
  const [challengeAnswer, setChallengeAnswer] = useState<string>('');
  const [isLoadingChallenge, setIsLoadingChallenge] = useState<boolean>(false);
  const [signalTrap, setSignalTrap] = useState<string>('');

  // Execution & Result states
  const [isQuerying, setIsQuerying] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentRecord, setCurrentRecord] = useState<ConsultationRecord>(
    DEFAULT_FALLBACK_RECORD
  );
  const [isCurrentSaved, setIsCurrentSaved] = useState<boolean>(true);

  // Firestore History states
  const [historyRecords, setHistoryRecords] = useState<ConsultationRecord[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);

  // Command palette & Game UI controls
  const [isCmdOpen, setIsCmdOpen] = useState<boolean>(false);
  const [uiVisible, setUiVisible] = useState<boolean>(true);
  const [pulseTriggerCount, setPulseTriggerCount] = useState<number>(0);
  const [isShockwave, setIsShockwave] = useState<boolean>(false);

  const triggerOraclePulse = useCallback(() => {
    setPulseTriggerCount((c) => c + 1);
    setIsShockwave(false);
    requestAnimationFrame(() => {
      setIsShockwave(true);
    });
    setTimeout(() => {
      setIsShockwave(false);
    }, 680);
  }, []);

  // Fetch initial quota snapshot and anti-virus challenge from server
  const refreshQuota = useCallback(async () => {
    try {
      const res = await fetch('/api/quota');
      if (res.ok) {
        const data = await safeReadJson<QuotaStatus>(res);
        if (data) setQuota(data);
      }
    } catch {
      // Keep default fallback quota display if offline
    }
  }, []);

  const refreshChallenge = useCallback(async () => {
    setIsLoadingChallenge(true);
    try {
      const res = await fetch('/api/challenge');
      if (res.ok) {
        const data = await safeReadJson<AntiVirusChallenge>(res);
        if (data && data.challengeId) {
          setChallenge(data);
          setChallengeAnswer('');
        }
      }
    } catch {
      // Keep existing state if offline
    } finally {
      setIsLoadingChallenge(false);
    }
  }, []);

  useEffect(() => {
    refreshQuota();
    refreshChallenge();
  }, [refreshQuota, refreshChallenge]);

  // Live 1-second tick for cooldown countdown
  useEffect(() => {
    if (quota.cooldownRemainingSec <= 0) return;
    const timer = setInterval(() => {
      setQuota((prev) => ({
        ...prev,
        cooldownRemainingSec: Math.max(0, prev.cooldownRemainingSec - 1),
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, [quota.cooldownRemainingSec > 0]);

  useEffect(() => {
    localStorage.setItem('oraculo_name', name);
  }, [name]);

  useEffect(() => {
    if (isValidSessionId(sessionId)) {
      localStorage.setItem('oraculo_session_id', normalizeSessionId(sessionId));
    }
  }, [sessionId]);

  const loadHistoryForSession = useCallback(async (targetSessionId: string) => {
    const clean = normalizeSessionId(targetSessionId);
    if (!isValidSessionId(clean)) {
      setHistoryRecords([]);
      return;
    }
    setIsLoadingHistory(true);
    try {
      const list = await fetchConsultationsBySession(clean);
      setHistoryRecords(list);
    } catch (err) {
      console.error('Error al consultar historial en Firestore:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadHistoryForSession(sessionId);
    }, 200);
    return () => clearTimeout(timer);
  }, [sessionId, loadHistoryForSession]);

  const handleCrueltyChange = useCallback(
    (lvl: CrueltyLevel) => {
      setCruelty(lvl);
      triggerOraclePulse();
    },
    [triggerOraclePulse]
  );

  // Submit question to Gemini API (respecting IP/global quotas & cooldown) & auto-save anonymously to Firestore
  const handleConsultOracle = useCallback(
    async (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (isQuerying) return;

      if (!quota.globalAvailable) {
        setErrorMsg(
          'El Oráculo alcanzó su límite global diario (450 consultas). Vuelve mañana tras el reinicio UTC.'
        );
        return;
      }

      if (quota.remainingToday <= 0) {
        setErrorMsg(
          `Has agotado tus ${quota.dailyLimit} consultas diarias. Tu cuota se reinicia a medianoche UTC.`
        );
        return;
      }

      if (quota.cooldownRemainingSec > 0) {
        setErrorMsg(
          `Núcleo óptico enfriándose. Espera ${quota.cooldownRemainingSec}s antes de preguntar de nuevo.`
        );
        return;
      }

      const cleanName = name.trim();
      const cleanQuestion = question.trim();
      const cleanAnswer = challengeAnswer.trim();

      if (!cleanName) {
        setErrorMsg('INGRESA TU NOMBRE O ALIAS PARA CONTINUAR.');
        return;
      }
      if (!cleanQuestion) {
        setErrorMsg('FORMULA UNA PREGUNTA EXISTENCIAL O TÉCNICA.');
        return;
      }
      if (!challenge || !cleanAnswer) {
        setErrorMsg(
          'RESUELVE LA PRUEBA ANTI-VIRUS PARA DEMOSTRAR QUE ERES HUMANO.'
        );
        return;
      }

      setErrorMsg(null);
      setIsQuerying(true);
      triggerOraclePulse();

      try {
        const res = await fetch('/api/oracle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: cleanName,
            question: cleanQuestion,
            cruelty,
            challengeId: challenge.challengeId,
            challengeAnswer: cleanAnswer,
            signalTrap,
          }),
        });

        const data = await safeReadJson<{
          headline?: string;
          verdict?: string;
          shortSummary?: string;
          error?: string;
          quota?: QuotaStatus;
          nextChallenge?: AntiVirusChallenge;
        }>(res);

        if (!data) {
          await refreshChallenge();
          throw new Error(
            'El servidor devolvió una respuesta incompleta. Intenta de nuevo en un segundo.'
          );
        }

        if (data.quota) {
          setQuota(data.quota);
        }
        if (data.nextChallenge) {
          setChallenge(data.nextChallenge);
          setChallengeAnswer('');
        }

        if (!res.ok) {
          throw new Error(
            data.error || 'Fallo al recibir sentencia de Gemini IA.'
          );
        }

        const activeSession = isValidSessionId(sessionId)
          ? normalizeSessionId(sessionId)
          : getOrCreateLocalSessionId();
        const regCode = generateRegCode(historyRecords.length);
        const timestampDisplay = generateCyberTimestamp();
        const createdAtMs = Date.now();

        const newRecordPayload = {
          sessionId: activeSession,
          name: cleanName.toUpperCase(),
          question: cleanQuestion,
          cruelty,
          headline: data.headline || 'VEREDICTO PROCESADO.',
          verdict: data.verdict || '',
          shortSummary: data.shortSummary || '',
          regCode,
          timestampDisplay,
          createdAtMs,
        };

        try {
          const savedRecord = await saveConsultationToFirestore(newRecordPayload);
          setCurrentRecord(savedRecord);
          setIsCurrentSaved(true);
          setHistoryRecords((prev) => [savedRecord, ...prev]);
        } catch (dbErr) {
          console.error('Error al guardar veredicto en Firestore:', dbErr);
          const localFallback: ConsultationRecord = {
            id: `local_${createdAtMs}`,
            ...newRecordPayload,
          };
          setCurrentRecord(localFallback);
          setIsCurrentSaved(false);
        }

        triggerOraclePulse();
        setActiveTab('RESPUESTA');
      } catch (err: unknown) {
        const rawMsg =
          err instanceof Error
            ? err.message
            : 'Error inesperado al consultar al Oráculo.';
        const friendlyMsg = rawMsg.includes('did not match the expected pattern')
          ? 'Error de comunicación temporal con el servidor. Recarga la operación e intenta de nuevo.'
          : rawMsg;
        setErrorMsg(friendlyMsg);
      } finally {
        setIsQuerying(false);
      }
    },
    [
      name,
      sessionId,
      question,
      cruelty,
      challenge,
      challengeAnswer,
      signalTrap,
      isQuerying,
      quota,
      historyRecords.length,
      triggerOraclePulse,
      refreshChallenge,
    ]
  );

  // Keyboard shortcuts (ESC, CMD+K, ENTER)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (isInstructionsOpen) {
          setIsInstructionsOpen(false);
        } else if (isCmdOpen) {
          setIsCmdOpen(false);
        } else if (!uiVisible) {
          setUiVisible(true);
        } else if (activeTab === 'CONSULTA') {
          setQuestion('');
          setErrorMsg(null);
        } else {
          setActiveTab('CONSULTA');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCmdOpen, isInstructionsOpen, activeTab, uiVisible]);

  const handleManualSave = async () => {
    const activeSession = isValidSessionId(currentRecord.sessionId)
      ? currentRecord.sessionId
      : sessionId;
    if (!isValidSessionId(activeSession)) return;

    if (!isCurrentSaved) {
      const saved = await saveConsultationToFirestore({
        sessionId: activeSession,
        name: currentRecord.name,
        question: currentRecord.question,
        cruelty: currentRecord.cruelty,
        headline: currentRecord.headline,
        verdict: currentRecord.verdict,
        shortSummary: currentRecord.shortSummary,
        regCode: currentRecord.regCode,
        timestampDisplay: currentRecord.timestampDisplay,
        createdAtMs: Date.now(),
      });
      setCurrentRecord(saved);
      setIsCurrentSaved(true);
    }
    triggerOraclePulse();
    await loadHistoryForSession(activeSession);
  };

  const handleClearHistory = async () => {
    if (!isValidSessionId(sessionId)) return;
    await clearConsultationsBySession(sessionId);
    setHistoryRecords([]);
    triggerOraclePulse();
  };

  return (
    <ErrorBoundary>
      <div
        className={`scanlines relative min-h-dvh w-full bg-[#030206] text-[#f3e8ff] flex flex-col justify-between overflow-x-hidden ${
          isShockwave ? 'oracle-shockwave' : ''
        }`}
      >
        {/* Background Live Cyberpunk 3D Biomechanical Eye, Moss Cables & Welding Sparks */}
        <BiomechanicalEyeScene
          isQuerying={isQuerying}
          cruelty={cruelty}
          pulseTriggerCount={pulseTriggerCount}
        />

        {/* Custom Cyberpunk Optical Targeting Reticle Cursor */}
        <CyberCursor cruelty={cruelty} isQuerying={isQuerying} />

        {/* Top Cyberpunk HUD Navigation Bar */}
        <TopHudNavbar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setUiVisible(true);
            setActiveTab(tab);
          }}
          historyCount={historyRecords.length}
          onTriggerPulse={triggerOraclePulse}
          uiVisible={uiVisible}
          onToggleUiVisible={() => setUiVisible((v) => !v)}
          onOpenInstructions={() => setIsInstructionsOpen(true)}
        />

        {/* Main Split Viewport Content Area */}
        <main className="relative z-20 flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-12 py-4 sm:py-6 flex items-center justify-center lg:justify-end pointer-events-none">
          <div
            className={`w-full lg:w-[54%] xl:w-[50%] flex items-center justify-center transition-all duration-500 ${
              uiVisible
                ? 'opacity-100 scale-100 pointer-events-auto'
                : 'opacity-0 scale-95 pointer-events-none'
            }`}
          >
            {activeTab === 'CONSULTA' && (
              <ConsultaView
                name={name}
                setName={setName}
                question={question}
                setQuestion={setQuestion}
                cruelty={cruelty}
                setCruelty={handleCrueltyChange}
                onSubmit={handleConsultOracle}
                isQuerying={isQuerying}
                errorMsg={errorMsg}
                historyCountForSession={historyRecords.length}
                onGoToHistory={() => setActiveTab('HISTORIAL')}
                quota={quota}
                challenge={challenge}
                challengeAnswer={challengeAnswer}
                setChallengeAnswer={setChallengeAnswer}
                isLoadingChallenge={isLoadingChallenge}
                onRefreshChallenge={refreshChallenge}
                signalTrap={signalTrap}
                setSignalTrap={setSignalTrap}
              />
            )}

            {activeTab === 'RESPUESTA' && (
              <RespuestaView
                record={currentRecord}
                onAskAnother={() => {
                  setQuestion('');
                  setActiveTab('CONSULTA');
                }}
                onSaveManual={handleManualSave}
                isSavedInDb={isCurrentSaved}
              />
            )}

            {activeTab === 'HISTORIAL' && (
              <HistorialView
                sessionId={sessionId}
                onSessionChange={(newCode) => {
                  const normalized = normalizeSessionId(newCode);
                  if (isValidSessionId(normalized)) {
                    setSessionId(normalized);
                    loadHistoryForSession(normalized);
                  }
                }}
                records={historyRecords}
                isLoading={isLoadingHistory}
                onSelectRecord={(rec) => {
                  setCurrentRecord(rec);
                  setIsCurrentSaved(true);
                  setActiveTab('RESPUESTA');
                }}
                onNewQuery={() => {
                  setQuestion('');
                  setActiveTab('CONSULTA');
                }}
                onClearHistory={handleClearHistory}
              />
            )}
          </div>
        </main>

        {/* Bottom Cyberpunk Telemetry & Shortcut Footer */}
        <BottomTelemetryBar
          isQuerying={isQuerying}
          onCancelOrReset={() => {
            if (isInstructionsOpen) {
              setIsInstructionsOpen(false);
            } else if (!uiVisible) {
              setUiVisible(true);
            } else if (activeTab === 'CONSULTA') {
              setQuestion('');
              setErrorMsg(null);
            } else {
              setActiveTab('CONSULTA');
            }
          }}
          onOpenCommands={() => setIsCmdOpen(true)}
          onExecutePrimary={() => {
            if (isInstructionsOpen) {
              setIsInstructionsOpen(false);
            } else if (!uiVisible) {
              setUiVisible(true);
            } else if (activeTab === 'CONSULTA') {
              handleConsultOracle();
            } else {
              setActiveTab('CONSULTA');
            }
          }}
        />

        {/* Startup Instructions Modal (Opens automatically on arrival, closes to reveal Consulta) */}
        <InstruccionesView
          isOpen={isInstructionsOpen}
          onClose={() => {
            setIsInstructionsOpen(false);
            triggerOraclePulse();
          }}
        />

        {/* Quick Command Palette Modal (CMD+K) */}
        <CommandPaletteModal
          isOpen={isCmdOpen}
          onClose={() => setIsCmdOpen(false)}
          onNavigate={(tab) => {
            setUiVisible(true);
            setActiveTab(tab);
          }}
          onOpenInstructions={() => setIsInstructionsOpen(true)}
          onSetCruelty={(lvl) => handleCrueltyChange(lvl)}
          onFillSampleQuestion={(q) => setQuestion(q)}
        />
      </div>
    </ErrorBoundary>
  );
}
