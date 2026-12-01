import React, { useEffect, useState } from 'react';
import {
  ConsultationRecord,
  CrueltyLevel,
  isValidSessionId,
  normalizeSessionId,
} from '../firebase';
import { OracleCard3D } from './OracleCard3D';

interface HistorialViewProps {
  sessionId: string;
  onSessionChange: (newSessionId: string) => void;
  records: ConsultationRecord[];
  isLoading: boolean;
  onSelectRecord: (rec: ConsultationRecord) => void;
  onNewQuery: () => void;
  onClearHistory: () => Promise<void>;
}

const ITEMS_PER_PAGE = 3;

export const HistorialView: React.FC<HistorialViewProps> = ({
  sessionId,
  onSessionChange,
  records,
  isLoading,
  onSelectRecord,
  onNewQuery,
  onClearHistory,
}) => {
  const [page, setPage] = useState(1);
  const [codeInput, setCodeInput] = useState(sessionId);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setCodeInput(sessionId);
  }, [sessionId]);

  const totalPages = Math.max(1, Math.ceil(records.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const paginatedRecords = records.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleSyncSessionCode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeSessionId(codeInput);
    if (!isValidSessionId(clean)) {
      setCodeError('Usa un código válido de 8 a 40 caracteres (letras, números o guiones).');
      return;
    }
    setCodeError(null);
    setPage(1);
    onSessionChange(clean);
  };

  const handleCopySessionCode = async () => {
    try {
      await navigator.clipboard.writeText(sessionId);
    } catch {
      // Clipboard fallback ignored cleanly
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleResetClick = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    setIsClearing(true);
    await onClearHistory();
    setIsClearing(false);
    setConfirmReset(false);
    setPage(1);
  };

  const getCrueltyBadge = (cruelty: CrueltyLevel) => {
    if (cruelty === 'DEVASTADOR') {
      return {
        label: 'CRUELDAD: ALTA',
        classes: 'border-[#ef4444]/80 text-[#f87171] bg-[#3b0a14]/80',
      };
    }
    if (cruelty === 'MORDAZ') {
      return {
        label: 'CRUELDAD: MEDIA',
        classes: 'border-[#fde047]/80 text-[#fde047] bg-[#2e2008]/80',
      };
    }
    return {
      label: 'CRUELDAD: LEVE',
      classes: 'border-[#a855f7]/80 text-[#d8b4fe] bg-[#24103d]/80',
    };
  };

  return (
    <OracleCard3D className="w-full max-w-[540px] rounded-lg p-4 sm:p-8 select-none">
      <div className="space-y-4 sm:space-y-5">
        {/* Header Section */}
        <div className="space-y-1.5 sm:space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 border border-[#fde047]/70 bg-amber-500/10 px-2.5 py-1 font-cyber text-[9px] sm:text-[10px] tracking-widest text-[#fde047]">
              <span className="w-2 h-2 bg-[#fde047]" />
              <span>LOG_SESSION: ANÓNIMO</span>
            </div>

            <button
              type="button"
              onClick={handleCopySessionCode}
              className="px-2.5 py-1 border border-[#38bdf8]/50 bg-[#082032]/75 hover:bg-[#38bdf8] text-[#7dd3fc] hover:text-[#08040f] font-cyber text-[9px] sm:text-[10px] tracking-widest uppercase transition-colors cursor-pointer"
              title="Copia tu código anónimo para abrir este historial en otro dispositivo"
            >
              {copiedCode ? '✓ CÓDIGO COPIADO' : 'COPIAR MI CÓDIGO'}
            </button>
          </div>

          <h1
            data-text="HISTORIAL DE CONSULTAS"
            className="glitch-text font-oracle text-xl sm:text-[26px] font-bold text-[#fde047] oracle-glow-gold tracking-wide uppercase pt-1"
          >
            HISTORIAL DE CONSULTAS
          </h1>
          <p className="font-cyber text-[10px] sm:text-[11px] tracking-widest text-[#c4b5fd]/85 uppercase">
            — MEMORIA ANÓNIMA SIN CORREO NI DATOS PERSONALES
          </p>
        </div>

        {/* Anonymous Session Code Sync Bar */}
        <div className="space-y-1">
          <form
            onSubmit={handleSyncSessionCode}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 sm:gap-2 bg-[#06020c]/90 border border-[#a855f7]/40 p-1.5"
          >
            <input
              type="text"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value.toUpperCase());
                setCodeError(null);
              }}
              maxLength={40}
              placeholder="CÓDIGO DE SESIÓN (EJ. ORAC-XXXX-XXXX)..."
              className="flex-1 bg-transparent px-2.5 py-1.5 sm:py-1 font-cyber text-xs text-[#f3e8ff] placeholder-[#6b4c8c] outline-none min-w-0 tracking-wider"
            />
            <button
              type="submit"
              className="px-3 py-1.5 sm:py-1 bg-[#24103d] hover:bg-[#fde047] text-[#fde047] hover:text-[#08040f] border border-[#fde047]/40 font-cyber text-[10px] font-bold tracking-widest transition-colors cursor-pointer uppercase shrink-0"
            >
              SINCRONIZAR
            </button>
          </form>
          {codeError && (
            <p className="font-cyber text-[10px] text-[#fca5a5] px-1">
              {codeError}
            </p>
          )}
        </div>

        {/* Records List */}
        <div className="space-y-2.5 sm:space-y-3 min-h-[220px] sm:min-h-[255px]">
          {isLoading ? (
            <div className="h-[220px] sm:h-[255px] border border-[#a855f7]/25 bg-[#090413]/60 flex flex-col items-center justify-center gap-3 font-cyber text-xs text-[#fde047] p-4 text-center">
              <span className="w-5 h-5 border-2 border-[#fde047] border-t-transparent rounded-full animate-spin" />
              <span>EXTRAYENDO ARCHIVOS DE FIRESTORE...</span>
            </div>
          ) : paginatedRecords.length === 0 ? (
            <div className="h-[220px] sm:h-[255px] border border-[#a855f7]/25 bg-[#090413]/60 flex flex-col items-center justify-center p-4 sm:p-6 text-center space-y-2">
              <div className="font-cyber text-xs text-[#fde047] tracking-widest uppercase break-all">
                SESIÓN: {sessionId}
              </div>
              <p className="font-cyber text-[11px] text-[#a78bfa]/75 max-w-xs">
                Aún no hay sentencias en esta terminal anónima. Haz tu primera
                consulta y se guardará automáticamente bajo tu código.
              </p>
            </div>
          ) : (
            paginatedRecords.map((item) => {
              const badge = getCrueltyBadge(item.cruelty);
              return (
                <div
                  key={item.id}
                  onClick={() => onSelectRecord(item)}
                  className="border border-[#a855f7]/35 hover:border-[#fde047] bg-black/50 transition-all cursor-pointer group"
                >
                  <div className="px-3 py-1.5 border-b border-[#a855f7]/20 flex flex-wrap items-center justify-between gap-1.5 font-cyber text-[9px] sm:text-[10px] tracking-wider">
                    <div className="text-[#c4b5fd]/80 truncate">
                      REG //{' '}
                      <span className="text-[#f3e8ff]">{item.regCode}</span>{' '}
                      <span className="text-[#a855f7]">
                        [{item.timestampDisplay}]
                      </span>
                    </div>
                    <span
                      className={`border px-2 py-0.2 text-[9px] font-bold tracking-widest shrink-0 ${badge.classes}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="p-3 space-y-1.5">
                    <div className="font-cyber text-xs text-[#f3e8ff] font-medium break-words">
                      <span className="text-[#fde047] font-bold mr-1.5">
                        Q:
                      </span>
                      “{item.question}”
                    </div>
                    <div className="pl-3 border-l-2 border-[#fde047] text-xs italic text-[#d8b4fe]/90 group-hover:text-[#f3e8ff] transition-colors break-words">
                      “{item.shortSummary || item.verdict}”
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Controls */}
        <div className="pt-1 space-y-2.5">
          <div className="flex items-center justify-between font-cyber text-[10px] tracking-widest border-t border-[#a855f7]/25 pt-2.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="text-[#a78bfa] hover:text-[#fde047] disabled:opacity-35 transition-colors cursor-pointer uppercase"
            >
              &lt; ANTERIOR
            </button>

            <span className="text-[#fde047] font-bold">
              PÁGINA {currentPage} DE {totalPages}
            </span>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="border border-[#fde047]/60 px-2 py-0.5 text-[#fde047] hover:bg-[#fde047] hover:text-[#08040f] disabled:opacity-35 transition-colors cursor-pointer uppercase"
            >
              SIGUIENTE &gt;
            </button>
          </div>

          <button
            type="button"
            onClick={onNewQuery}
            className="w-full py-3 rounded font-bold text-xs sm:text-sm tracking-widest uppercase btn-gold-oracle cursor-pointer flex items-center justify-center gap-2"
          >
            <span>NUEVA CONSULTA</span>
            <span className="font-cyber">-&gt;</span>
          </button>

          <button
            type="button"
            disabled={records.length === 0 || isClearing}
            onClick={handleResetClick}
            className="w-full py-2.5 px-2 border border-dashed border-[#a855f7]/45 hover:border-[#ef4444] text-[#c4b5fd]/75 hover:text-[#f87171] disabled:opacity-35 font-cyber text-[9px] sm:text-[10px] tracking-widest uppercase transition-colors cursor-pointer text-center"
          >
            {isClearing
              ? 'PURGANDO REGISTROS EN FIRESTORE...'
              : confirmReset
              ? '¿CONFIRMAR PURGA TOTAL? (CLIC DE NUEVO)'
              : 'BORRAR HISTORIAL / RESET'}
          </button>
        </div>
      </div>
    </OracleCard3D>
  );
};
