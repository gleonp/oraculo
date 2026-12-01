import React, { useEffect, useState } from 'react';
import { CrueltyLevel } from '../firebase';
import { AntiVirusChallenge, QuotaStatus } from '../App';
import { OracleCard3D } from './OracleCard3D';

interface ConsultaViewProps {
  name: string;
  setName: (val: string) => void;
  question: string;
  setQuestion: (val: string) => void;
  cruelty: CrueltyLevel;
  setCruelty: (val: CrueltyLevel) => void;
  onSubmit: (e?: React.FormEvent) => void;
  isQuerying: boolean;
  errorMsg: string | null;
  historyCountForSession: number;
  onGoToHistory: () => void;
  quota: QuotaStatus;
  challenge: AntiVirusChallenge | null;
  challengeAnswer: string;
  setChallengeAnswer: (val: string) => void;
  isLoadingChallenge: boolean;
  onRefreshChallenge: () => void;
  signalTrap: string;
  setSignalTrap: (val: string) => void;
}

export const ConsultaView: React.FC<ConsultaViewProps> = ({
  name,
  setName,
  question,
  setQuestion,
  cruelty,
  setCruelty,
  onSubmit,
  isQuerying,
  errorMsg,
  historyCountForSession,
  onGoToHistory,
  quota,
  challenge,
  challengeAnswer,
  setChallengeAnswer,
  isLoadingChallenge,
  onRefreshChallenge,
  signalTrap,
  setSignalTrap,
}) => {
  const [versionSub, setVersionSub] = useState('4.2');

  useEffect(() => {
    const interval = setInterval(() => {
      setVersionSub(`4.${Math.floor(1 + Math.random() * 9)}`);
    }, 1200);
    return () => clearInterval(interval);
  }, []);

  const rigorPercentage =
    cruelty === 'LEVE' ? '35%' : cruelty === 'MORDAZ' ? '70%' : '100%';

  const isExhausted = !quota.globalAvailable || quota.remainingToday <= 0;
  const isCoolingDown = quota.cooldownRemainingSec > 0;
  const isSubmitDisabled =
    isQuerying || isExhausted || isCoolingDown || !challenge;

  return (
    <OracleCard3D className="w-full max-w-[515px] rounded-sm text-[#f3e8ff] select-none">
      {/* Corner Gold Square Anchors */}
      <span className="absolute top-0 left-0 w-2.5 h-2.5 bg-[#fde047] z-30" />
      <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-[#fde047] z-30" />
      <span className="absolute bottom-0 left-0 w-2.5 h-2.5 bg-[#fde047] z-30" />
      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#fde047] z-30" />

      {/* Sub-header Bar: MOD: QUERY_INPUT | CUOTA */}
      <div className="px-4 sm:px-6 py-2 border-b border-[#a855f7]/25 flex items-center justify-between gap-2 font-cyber text-[9px] sm:text-[10px] tracking-widest bg-black/30">
        <div className="flex items-center gap-1.5 text-[#fde047]">
          <span className="text-[#38bdf8]">▲</span>
          <span>MOD: QUERY_INPUT</span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`px-1.5 py-0.5 border font-bold ${
              isExhausted
                ? 'border-[#f43f5e]/70 bg-[#4c0519]/70 text-[#fda4af]'
                : quota.remainingToday <= 2
                ? 'border-[#f59e0b]/70 bg-[#451a03]/70 text-[#fde047]'
                : 'border-[#38bdf8]/45 bg-[#082032]/70 text-[#7dd3fc]'
            }`}
          >
            CUOTA HOY: {quota.remainingToday}/{quota.dailyLimit}
          </span>
        </div>
      </div>

      {/* Main Form Body */}
      <form
        noValidate
        onSubmit={onSubmit}
        className="p-4 sm:p-5 space-y-3 sm:space-y-3.5"
      >
        <div className="flex items-center justify-between gap-2 pb-0.5">
          <h1
            data-text="ORÁCULO"
            className="glitch-text font-oracle text-xl sm:text-3xl font-bold text-[#fde047] oracle-glow-gold tracking-wider"
          >
            ORÁCULO
          </h1>

          {historyCountForSession > 0 && (
            <button
              type="button"
              onClick={onGoToHistory}
              className="font-cyber text-[9px] sm:text-[10px] tracking-wider text-[#38bdf8] border border-[#38bdf8]/50 px-2 py-1 bg-[#082032]/80 hover:bg-[#38bdf8] hover:text-[#08040f] transition-colors cursor-pointer shrink-0 uppercase"
            >
              {historyCountForSession} EN HISTORIAL →
            </button>
          )}
        </div>

        {/* Invisible off-screen honeypot trap for automated scrapers/bots */}
        <div
          className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden"
          aria-hidden="true"
        >
          <label htmlFor="oracle-signal-trap">No llenar este campo</label>
          <input
            id="oracle-signal-trap"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={signalTrap}
            onChange={(e) => setSignalTrap(e.target.value)}
          />
        </div>

        {/* 01 // IDENTIDAD O ALIAS (SIN CORREO, 100% ANÓNIMO) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 font-cyber text-[10px] tracking-wider">
            <label
              htmlFor="oracle-name"
              className="text-[#fde047] font-semibold truncate"
            >
              01 // ¿CUÁL ES TU NOMBRE O ALIAS?
            </label>
            <span className="text-[9px] text-[#c084fc] border border-[#a855f7]/40 px-1.5 py-0.2 bg-[#1e0b36]/60 shrink-0">
              SESIÓN ANÓNIMA
            </span>
          </div>
          <input
            id="oracle-name"
            type="text"
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="TU ALIAS AQUÍ (NO PEDIMOS CORREO)..."
            className="w-full bg-[#06020c]/90 border border-[#f5c518]/45 focus:border-[#fde047] px-3 py-2 font-cyber text-xs text-[#f3e8ff] placeholder-[#6b4c8c] outline-none transition-colors"
          />
        </div>

        {/* 02 // ¿QUÉ DESEAS PREGUNTAR? */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 font-cyber text-[10px] tracking-wider">
            <label
              htmlFor="oracle-question"
              className="text-[#fde047] font-semibold"
            >
              02 // ¿QUÉ DESEAS PREGUNTAR?
            </label>
            <span className="text-[#a78bfa]/75 shrink-0">
              {question.length} / 250
            </span>
          </div>
          <textarea
            id="oracle-question"
            rows={2}
            maxLength={250}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="FORMULA TU CONSULTA EXISTENCIAL O TÉCNICA..."
            className="w-full bg-[#06020c]/90 border border-[#f5c518]/45 focus:border-[#fde047] px-3 py-2 font-cyber text-xs text-[#f3e8ff] placeholder-[#6b4c8c] outline-none resize-none transition-colors"
          />
        </div>

        {/* 03 // NIVEL DE CRUELDAD */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between font-cyber text-[10px] tracking-wider">
            <span className="text-[#fde047] font-semibold">
              03 // NIVEL DE CRUELDAD
            </span>
            <span className="text-[#38bdf8]">
              RIGOR_LOG: {rigorPercentage}
            </span>
          </div>

          <div className="grid grid-cols-3 border border-[#f5c518]/50 bg-[#06020c]/90 p-0.5">
            {(['LEVE', 'MORDAZ', 'DEVASTADOR'] as CrueltyLevel[]).map((lvl) => {
              const active = cruelty === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setCruelty(lvl)}
                  className={`py-1.5 sm:py-2 font-cyber text-[11px] sm:text-xs tracking-wider transition-all cursor-pointer truncate px-1 ${
                    active
                      ? 'btn-gold-oracle font-bold'
                      : 'text-[#d8b4fe]/75 hover:text-[#fde047]'
                  }`}
                >
                  {lvl}
                </button>
              );
            })}
          </div>
        </div>

        {/* 04 // CORTAFUEGOS ANTI-VIRUS (PRUEBA BIO-HUMANA EN EL SERVIDOR) */}
        <div className="space-y-1.5 border border-[#f43f5e]/40 bg-[#0b0312]/90 p-2.5 sm:p-3">
          <div className="flex items-center justify-between gap-2 font-cyber text-[9px] sm:text-[10px] tracking-wider">
            <label
              htmlFor="oracle-antivirus"
              className="text-[#fda4af] font-semibold flex items-center gap-1.5 truncate"
            >
              <span className="w-1.5 h-1.5 bg-[#f43f5e] inline-block shadow-[0_0_6px_#f43f5e] shrink-0" />
              <span className="truncate">
                04 // CORTAFUEGOS: PRUEBA QUE NO ERES UN VIRUS
              </span>
            </label>
            <button
              type="button"
              onClick={onRefreshChallenge}
              disabled={isLoadingChallenge}
              className="text-[9px] text-[#38bdf8] hover:text-[#fde047] border border-[#38bdf8]/40 px-1.5 py-0.5 bg-[#082032]/60 transition-colors cursor-pointer shrink-0 uppercase"
              title="Generar nueva señal anti-virus"
            >
              {isLoadingChallenge ? '...' : '↻ NUEVO'}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {/* Distorted Cyberpunk Neural Scanner SVG Plate (safe React JSX, no raw HTML) */}
            <div className="relative flex-1 h-[42px] bg-[#040109] border border-[#a855f7]/45 overflow-hidden flex items-center justify-center px-2">
              {challenge ? (
                <svg
                  viewBox="0 0 200 44"
                  className="w-full h-full max-w-[210px]"
                  role="img"
                  aria-label="Código de verificación anti-virus"
                >
                  {/* Subtle scan grid inside verification plate */}
                  <line
                    x1="0"
                    y1="14"
                    x2="200"
                    y2="14"
                    stroke="rgba(168,85,247,0.14)"
                    strokeWidth="0.7"
                  />
                  <line
                    x1="0"
                    y1="30"
                    x2="200"
                    y2="30"
                    stroke="rgba(168,85,247,0.14)"
                    strokeWidth="0.7"
                  />

                  {/* Server-generated interference vectors */}
                  {challenge.noiseLines.map((ln, idx) => (
                    <line
                      key={idx}
                      x1={ln.x1}
                      y1={ln.y1}
                      x2={ln.x2}
                      y2={ln.y2}
                      stroke={ln.color}
                      strokeWidth="1"
                      opacity={ln.opacity}
                    />
                  ))}

                  {/* Server-generated clear glyphs with subtle chromatic edge */}
                  {challenge.glyphs.map((g, idx) => (
                    <g
                      key={idx}
                      transform={`translate(${g.x}, ${g.y}) rotate(${g.rotate})`}
                    >
                      <text
                        x="-1"
                        y="0"
                        fill="#06b6d4"
                        opacity="0.22"
                        fontSize={g.size}
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="700"
                      >
                        {g.char}
                      </text>
                      <text
                        x="0"
                        y="0"
                        fill={g.color}
                        fontSize={g.size}
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="700"
                      >
                        {g.char}
                      </text>
                    </g>
                  ))}
                </svg>
              ) : (
                <button
                  type="button"
                  onClick={onRefreshChallenge}
                  className="font-cyber text-[10px] text-[#38bdf8] hover:text-[#fde047] tracking-widest cursor-pointer"
                >
                  {isLoadingChallenge
                    ? 'CALIBRANDO SEÑAL...'
                    : '↻ CARGAR OPERACIÓN'}
                </button>
              )}
            </div>

            <input
              id="oracle-antivirus"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              value={challengeAnswer}
              onChange={(e) =>
                setChallengeAnswer(e.target.value.replace(/[^0-9]/g, ''))
              }
              placeholder="EJ: 12"
              aria-label="Resultado numérico de la operación anti-virus"
              className="sm:w-[132px] h-[42px] bg-[#06020c] border border-[#f43f5e]/60 focus:border-[#fde047] px-3 font-cyber text-xs sm:text-sm font-bold text-center tracking-widest text-[#fde047] placeholder-[#88587a] outline-none transition-colors"
            />
          </div>

          {challenge && (
            <div className="font-cyber text-[8.5px] sm:text-[9px] tracking-widest text-[#c4b5fd]/70 uppercase flex items-center justify-between gap-2">
              <span className="truncate">{challenge.promptHint}</span>
              <span className="text-[#38bdf8]/80 shrink-0">SOLO NÚMERO</span>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="p-2.5 border border-[#ef4444] bg-[#450a0a]/60 font-cyber text-[11px] text-[#fca5a5]">
            ERROR // {errorMsg}
          </div>
        )}

        {/* Primary Action CTA Button with Live Cooldown / Quota Guard */}
        <button
          type="submit"
          disabled={isSubmitDisabled}
          className="w-full py-3 sm:py-3.5 btn-gold-oracle disabled:opacity-55 font-cyber font-bold text-xs sm:text-sm tracking-widest uppercase cursor-pointer flex items-center justify-center gap-2"
        >
          {isQuerying ? (
            <>
              <span className="inline-block w-3 h-3 border-2 border-[#08040f] border-t-transparent rounded-full animate-spin shrink-0" />
              <span className="truncate">VERIFICANDO &amp; SENTENCIANDO...</span>
            </>
          ) : !quota.globalAvailable ? (
            <span className="truncate">LÍMITE GLOBAL DIARIO ALCANZADO</span>
          ) : quota.remainingToday <= 0 ? (
            <span className="truncate">
              CUOTA DIARIA AGOTADA (0/{quota.dailyLimit})
            </span>
          ) : isCoolingDown ? (
            <span className="truncate">
              ENFRIANDO NÚCLEO ({quota.cooldownRemainingSec}s)...
            </span>
          ) : (
            <>
              <span>VERIFICAR Y CONSULTAR AL ORÁCULO</span>
              <span className="text-base leading-none">→</span>
            </>
          )}
        </button>

        {/* Card Footer Status Line */}
        <div className="pt-0.5 flex flex-wrap items-center justify-between gap-2 font-cyber text-[9px] sm:text-[10px] tracking-widest">
          <div className="flex items-center gap-1.5 text-[#d8b4fe]/80">
            <span
              className={`w-2 h-2 inline-block shrink-0 ${
                isExhausted
                  ? 'bg-[#f43f5e]'
                  : isCoolingDown
                  ? 'bg-[#fde047]'
                  : 'bg-[#38bdf8]'
              }`}
            />
            <span>
              {isExhausted
                ? 'REINICIO: MEDIANOCHE UTC'
                : `COOLDOWN: ${quota.cooldownSeconds}S // ANTI-VIRUS ON`}
            </span>
          </div>
          <div className="text-[#38bdf8]">
            RED: {quota.globalRemaining}/{quota.globalLimit} // V_{versionSub}
          </div>
        </div>
      </form>
    </OracleCard3D>
  );
};
