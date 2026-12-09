import React from 'react';
import { ScreenTab } from './TopHudNavbar';
import { CrueltyLevel } from '../firebase';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: ScreenTab) => void;
  onOpenInstructions: () => void;
  onSetCruelty: (lvl: CrueltyLevel) => void;
  onFillSampleQuestion: (q: string) => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onOpenInstructions,
  onSetCruelty,
  onFillSampleQuestion,
}) => {
  if (!isOpen) return null;

  const sampleQuestions = [
    '¿Debería renunciar a mi trabajo para dedicarme a la música?',
    '¿Le gusto a mi crush o solo soy su entretenimiento?',
    '¿Seré millonario pronto con mis ideas actuales?',
    '¿Debería salir de fiesta hoy aunque tenga responsabilidades mañana?',
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#05020a]/84 backdrop-blur-[5px] flex items-center justify-center p-4 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#0f061e] border-2 border-[#f5c518] oracle-box-gold p-5 space-y-4 font-cyber"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#a855f7]/30 pb-2.5">
          <div className="text-xs font-bold text-[#f5c518] tracking-widest uppercase">
            TERMINAL // COMANDOS RÁPIDOS [CMD+K]
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[10px] text-[#d8b4fe] hover:text-[#f5c518] border border-[#a855f7]/40 px-2 py-0.5 cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Navigation Commands */}
        <div className="space-y-1.5">
          <div className="text-[10px] text-[#38bdf8] tracking-widest uppercase">
            01 // CAMBIAR PANTALLA
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(['CONSULTA', 'RESPUESTA', 'HISTORIAL'] as ScreenTab[]).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    onNavigate(tab);
                    onClose();
                  }}
                  className="text-left px-3 py-2 border border-[#a855f7]/30 hover:border-[#f5c518] bg-[#080311] text-xs text-[#f3e8ff] hover:text-[#f5c518] transition-colors cursor-pointer"
                >
                  &gt; IR A {tab}
                </button>
              )
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInstructions();
              }}
              className="text-left px-3 py-2 border border-[#a855f7]/30 hover:border-[#f5c518] bg-[#080311] text-xs text-[#fde047] hover:text-[#f5c518] transition-colors cursor-pointer"
            >
              &gt; VER INSTRUCCIONES
            </button>
          </div>
        </div>

        {/* Cruelty Level Quick Switch */}
        <div className="space-y-1.5">
          <div className="text-[10px] text-[#38bdf8] tracking-widest uppercase">
            02 // CALIBRAR CRUELDAD
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(['LEVE', 'MORDAZ', 'DEVASTADOR'] as CrueltyLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  onSetCruelty(lvl);
                  onClose();
                }}
                className="px-2 py-1.5 border border-[#f5c518]/40 hover:bg-[#f5c518] text-[11px] text-[#f5c518] hover:text-[#08040f] font-bold transition-colors cursor-pointer"
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Sample Existential Queries */}
        <div className="space-y-1.5">
          <div className="text-[10px] text-[#38bdf8] tracking-widest uppercase">
            03 // CARGAR PREGUNTA DE PRUEBA
          </div>
          <div className="space-y-1">
            {sampleQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  onFillSampleQuestion(q);
                  onNavigate('CONSULTA');
                  onClose();
                }}
                className="w-full text-left px-3 py-1.5 border border-[#a855f7]/20 hover:border-[#f5c518] bg-[#080311] text-[11px] text-[#d8b4fe] hover:text-[#f5c518] truncate transition-colors cursor-pointer"
              >
                “{q}”
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
