import React from 'react';
import { OracleCard3D } from './OracleCard3D';

interface InstruccionesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InstruccionesView: React.FC<InstruccionesModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#05020a]/88 backdrop-blur-[5px] flex items-center justify-center p-3 sm:p-4 overflow-y-auto select-none animate-[fadeIn_200ms_ease-out]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <OracleCard3D className="w-full rounded-lg p-4 sm:p-8 select-none">
          {/* Header Row: ? GUÍA DE SUPERVIVENCIA | DOC_ID: MAN-03-REV.0 + Close X */}
          <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] tracking-widest mb-2.5 sm:mb-3">
            <span className="px-2 sm:px-2.5 py-1 border border-amber-400/60 rounded text-amber-300 bg-amber-500/10 font-semibold truncate">
              GUÍA DE SUPERVIVENCIA
            </span>
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <span className="text-purple-300/70 font-cyber hidden sm:inline">
                DOC_ID: MAN-03-REV.0
              </span>
              <button
                type="button"
                onClick={onClose}
                className="font-cyber text-[10px] text-[#d8b4fe] hover:text-[#08040f] hover:bg-[#fde047] border border-[#a855f7]/50 hover:border-[#fde047] px-2 py-0.5 transition-colors cursor-pointer"
                title="Cerrar instrucciones (ESC)"
              >
                ✕ ESC
              </button>
            </div>
          </div>

          <h2
            data-text="CÓMO FUNCIONA EL ORÁCULO"
            className="glitch-text font-oracle text-xl sm:text-2xl text-amber-300 oracle-glow-gold tracking-wide mb-1 uppercase"
          >
            CÓMO FUNCIONA EL ORÁCULO
          </h2>
          <p className="text-[10px] sm:text-[11px] tracking-[0.15em] sm:tracking-[0.18em] text-purple-200/70 uppercase mb-4 sm:mb-6">
            PROCEDIMIENTO OBLIGATORIO // SECUENCIA 01 - 03
          </p>

          {/* 3 Step Procedure Table */}
          <div className="border border-amber-500/25 rounded bg-black/45 divide-y divide-amber-500/20 mb-4 sm:mb-6">
            <div className="p-3 sm:p-4 hover:bg-purple-950/25 transition">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] sm:text-xs font-bold tracking-wider text-amber-300">
                  01. IDENTIFÍCATE &amp; PREGUNTA
                </span>
                <span className="px-2 py-0.5 text-[9px] sm:text-[10px] font-bold bg-amber-400 text-black rounded shrink-0">
                  INPUT
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300/90 leading-relaxed">
                Ingresa tu nombre o alias (no pedimos correo) y formula una
                pregunta directa cuya verdad no estés preparado para escuchar.
              </p>
            </div>

            <div className="p-3 sm:p-4 hover:bg-purple-950/25 transition">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] sm:text-xs font-bold tracking-wider text-amber-300">
                  02. DEFINE LA CRUELDAD
                </span>
                <span className="px-2 py-0.5 text-[9px] sm:text-[10px] font-bold border border-fuchsia-400/60 text-fuchsia-300 bg-fuchsia-950/50 rounded shrink-0">
                  CONFIG
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300/90 leading-relaxed">
                Selecciona entre sarcasmo sutil, cinismo ácido o destrucción
                total de tu autoestima con Gemini IA.
              </p>
            </div>

            <div className="p-3 sm:p-4 hover:bg-purple-950/25 transition">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] sm:text-xs font-bold tracking-wider text-amber-300">
                  03. ACEPTA LA CONDENA
                </span>
                <span className="px-2 py-0.5 text-[9px] sm:text-[10px] font-bold border border-cyan-400/60 text-cyan-300 bg-cyan-950/50 rounded shrink-0">
                  OUTPUT
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300/90 leading-relaxed">
                El oráculo emitirá una carta de sentencia y la guardará bajo tu
                código anónimo de sesión. Sin contemplaciones ni consuelo.
              </p>
            </div>
          </div>

          {/* Warning Banner */}
          <div className="border border-dashed border-purple-400/35 rounded py-2 px-2.5 sm:px-3 text-center mb-4 sm:mb-5 bg-purple-950/20">
            <span className="text-[9px] sm:text-[10px] tracking-[0.12em] sm:tracking-[0.14em] text-purple-200/80 uppercase">
              LÍMITE: 5 CONSULTAS DIARIAS POR CONEXIÓN // SIN FILTRO EMPÁTICO.
              PROCEDER BAJO PROPIO RIESGO.
            </span>
          </div>

          {/* CTA Button to close modal and proceed to ask */}
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 sm:py-3.5 rounded font-bold text-xs sm:text-base tracking-wider uppercase btn-gold-oracle cursor-pointer"
          >
            ENTENDIDO, AVANZAR AL ORÁCULO -&gt;
          </button>
        </OracleCard3D>
      </div>
    </div>
  );
};
