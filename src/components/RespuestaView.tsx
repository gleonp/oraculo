import React, { useState } from 'react';
import { ConsultationRecord } from '../firebase';
import { OracleCard3D } from './OracleCard3D';

interface RespuestaViewProps {
  record: ConsultationRecord;
  onAskAnother: () => void;
  onSaveManual: () => Promise<void>;
  isSavedInDb: boolean;
}

export const RespuestaView: React.FC<RespuestaViewProps> = ({
  record,
  onAskAnother,
  onSaveManual,
  isSavedInDb,
}) => {
  const [copiedToast, setCopiedToast] = useState(false);
  const [savingToast, setSavingToast] = useState(false);

  const handleShare = async () => {
    const shareText = `ORÁCULO // SENTENCIA PARA ${record.name.toUpperCase()} [NIVEL: ${record.cruelty}]\nConsulta: "${record.question}"\nVeredicto: ${record.headline}\n${record.verdict}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2500);
    } catch {
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2500);
    }
  };

  const handleSaveClick = async () => {
    setSavingToast(true);
    await onSaveManual();
    setTimeout(() => setSavingToast(false), 2000);
  };

  return (
    <div className="relative w-full max-w-[560px] space-y-3 select-none">
      {/* Top Meta Bar: SENTENCIA PARA: [NOMBRE] | NIVEL: [CRUELDAD] */}
      <div className="flex flex-wrap items-center justify-between gap-2 font-cyber text-[11px] sm:text-xs tracking-widest">
        <div className="flex items-center gap-2 text-[#f3e8ff] font-bold uppercase min-w-0">
          <span className="w-2.5 h-2.5 bg-[#fde047] inline-block shadow-[0_0_8px_#fde047] shrink-0" />
          <span className="truncate">SENTENCIA PARA: {record.name}</span>
        </div>

        <div className="border border-[#fde047] bg-[#160c28]/90 text-[#fde047] px-2.5 py-0.5 text-[10px] font-bold tracking-widest uppercase shrink-0">
          NIVEL: {record.cruelty}
        </div>
      </div>

      {/* Box 1: CONSULTA */}
      <div className="w-full bg-[#0d0719]/92 backdrop-blur-xl border border-[#38bdf8]/40 px-4 sm:px-6 py-3.5 sm:py-4 text-center space-y-1.5 oracle-box-dark">
        <div className="font-cyber text-[10px] sm:text-[11px] font-bold tracking-widest text-[#fde047] uppercase">
          CONSULTA
        </div>
        <p className="text-xs sm:text-base italic text-[#f3e8ff]/95 font-normal break-words">
          “{record.question}”
        </p>
      </div>

      {/* Box 2: VEREDICTO INAPELABLE with 3D Card Tilt & Glare */}
      <OracleCard3D className="w-full rounded-sm px-4 sm:px-10 py-7 sm:py-10 text-center">
        <div className="space-y-4 sm:space-y-6">
          <div className="font-cyber text-[10px] tracking-[0.25em] text-[#fde047] uppercase">
            VEREDICTO INAPELABLE
          </div>

          <h2
            data-text={record.headline}
            className="glitch-text font-oracle text-xl sm:text-3xl md:text-[32px] leading-snug font-bold text-[#fde047] oracle-glow-gold uppercase mx-auto max-w-md break-words"
            style={{ textWrap: 'balance' }}
          >
            {record.headline}
          </h2>

          {/* Subtle Glowing Gold Horizontal Divider */}
          <div className="w-24 sm:w-28 h-[1px] mx-auto bg-gradient-to-r from-transparent via-[#fde047] to-transparent opacity-80" />

          <p className="text-xs sm:text-[15px] leading-relaxed text-[#e2d4f0]/95 max-w-md mx-auto font-normal break-words">
            {record.verdict}
          </p>
        </div>
      </OracleCard3D>

      {/* Bottom Actions Area: HACER OTRA PREGUNTA ↺ + Links */}
      <div className="pt-2 sm:pt-3 flex flex-col items-center space-y-3">
        <button
          type="button"
          onClick={onAskAnother}
          className="w-full sm:w-auto justify-center px-8 py-3 btn-gold-oracle font-cyber font-bold text-xs tracking-widest uppercase cursor-pointer flex items-center gap-2.5"
        >
          <span>HACER OTRA PREGUNTA</span>
          <span className="text-base leading-none">↺</span>
        </button>

        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 font-cyber text-[10px] tracking-widest text-[#d8b4fe]/85">
          <button
            type="button"
            onClick={handleShare}
            className="hover:text-[#fde047] transition-colors cursor-pointer uppercase"
          >
            {copiedToast ? '✓ SENTENCIA COPIADA' : 'COMPARTIR SENTENCIA'}
          </button>

          <span className="text-[#a855f7]/40">|</span>

          <button
            type="button"
            onClick={handleSaveClick}
            className="hover:text-[#fde047] transition-colors cursor-pointer uppercase"
          >
            {savingToast
              ? '✓ SINCRONIZADO EN FIRESTORE'
              : isSavedInDb
              ? '✓ GUARDADO EN HISTORIAL'
              : 'GUARDAR EN HISTORIAL'}
          </button>
        </div>
      </div>
    </div>
  );
};
