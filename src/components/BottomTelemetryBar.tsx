import React, { useEffect, useState } from 'react';

interface BottomTelemetryBarProps {
  isQuerying: boolean;
  onCancelOrReset: () => void;
  onOpenCommands: () => void;
  onExecutePrimary: () => void;
}

export const BottomTelemetryBar: React.FC<BottomTelemetryBarProps> = ({
  isQuerying,
  onCancelOrReset,
  onOpenCommands,
  onExecutePrimary,
}) => {
  const [latency, setLatency] = useState(14);
  const [bufferCode, setBufferCode] = useState('READY');
  const [signalGlitch, setSignalGlitch] = useState<string | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setLatency(Math.floor(11 + Math.random() * 8));
      if (isQuerying) {
        const codes = ['SYNC_09', 'STREAM_88', 'CALC_99', 'LOCK_04'];
        setBufferCode(codes[Math.floor(Math.random() * codes.length)]);
      } else {
        setBufferCode('READY');
      }
    }, 900);
    return () => clearInterval(interval);
  }, [isQuerying]);

  // Brief intermittent analog-horror signal corruption glitch
  useEffect(() => {
    const glitchInterval = setInterval(() => {
      if (Math.random() < 0.35) {
        const corrupted = ['0N_L!N3', 'ERR_0xF4', 'S!GNAL_L0SS', 'W4TCHING'];
        setSignalGlitch(
          corrupted[Math.floor(Math.random() * corrupted.length)]
        );
        setTimeout(() => setSignalGlitch(null), 240);
      }
    }, 3400);
    return () => clearInterval(glitchInterval);
  }, []);

  return (
    <footer className="relative z-30 w-full min-h-9 py-1.5 bg-[#030206]/96 border-t border-[#f5c518]/30 px-3 sm:px-6 flex items-center justify-between gap-2 font-cyber text-[9px] sm:text-[11px] tracking-wider sm:tracking-widest select-none shrink-0">
      {/* Left Telemetry Metrics */}
      <div className="flex items-center gap-2 sm:gap-5 min-w-0">
        <div
          className={`flex items-center gap-1.5 shrink-0 transition-colors ${
            signalGlitch ? 'text-[#f43f5e]' : 'text-[#f5c518]'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 sm:w-2 sm:h-2 inline-block ${
              signalGlitch
                ? 'bg-[#f43f5e] shadow-[0_0_8px_#f43f5e]'
                : 'bg-[#f5c518]'
            }`}
          />
          <span>
            STATUS: {signalGlitch ?? (isQuerying ? 'PROC' : 'ONLINE')}
          </span>
        </div>

        <span className="text-[#a855f7]/40">|</span>

        <div className="text-[#38bdf8] shrink-0">
          LATENCY:{' '}
          <span className="font-bold">
            {signalGlitch ? '999' : latency}MS
          </span>
        </div>

        <span className="hidden md:inline text-[#a855f7]/40">|</span>

        <div className="hidden md:block text-[#d8b4fe]/80 truncate">
          BUFFER:{' '}
          <span
            className={
              signalGlitch ? 'text-[#f43f5e] font-bold' : 'text-[#f3e8ff]'
            }
          >
            {signalGlitch ? 'CORRUPT' : bufferCode}
          </span>
        </div>
      </div>

      {/* Right Interactive Keyboard Shortcut Triggers */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        <button
          type="button"
          onClick={onCancelOrReset}
          className="flex items-center gap-1 text-[#d8b4fe]/75 hover:text-[#f5c518] transition-colors cursor-pointer"
          title="Limpiar o Cancelar (ESC)"
        >
          <span className="border border-[#f5c518]/50 text-[#f5c518] px-1.5 py-0.2 text-[9px]">
            ESC
          </span>
          <span className="hidden lg:inline">CANCELAR</span>
        </button>

        <button
          type="button"
          onClick={onOpenCommands}
          className="flex items-center gap-1 text-[#d8b4fe]/75 hover:text-[#f5c518] transition-colors cursor-pointer"
          title="Abrir Comandos Rápidos (CMD+K)"
        >
          <span className="border border-[#f5c518]/50 text-[#f5c518] px-1.5 py-0.2 text-[9px]">
            CMD+K
          </span>
          <span className="hidden lg:inline">COMANDOS</span>
        </button>

        <button
          type="button"
          onClick={onExecutePrimary}
          className="flex items-center gap-1 text-[#f5c518] hover:text-[#fde047] transition-colors cursor-pointer"
          title="Ejecutar Acción Principal (ENTER)"
        >
          <span className="border border-[#f5c518]/60 text-[#f5c518] px-1.5 py-0.2 text-[9px]">
            ↵
          </span>
          <span className="hidden sm:inline">EJECUTAR</span>
        </button>
      </div>
    </footer>
  );
};
