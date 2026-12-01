import React from 'react';

export type ScreenTab = 'CONSULTA' | 'RESPUESTA' | 'HISTORIAL';

interface TopHudNavbarProps {
  activeTab: ScreenTab;
  onSelectTab: (tab: ScreenTab) => void;
  historyCount: number;
  onTriggerPulse: () => void;
  uiVisible: boolean;
  onToggleUiVisible: () => void;
  onOpenInstructions: () => void;
}

export const TopHudNavbar: React.FC<TopHudNavbarProps> = ({
  activeTab,
  onSelectTab,
  historyCount,
  onTriggerPulse,
  uiVisible,
  onToggleUiVisible,
  onOpenInstructions,
}) => {
  const tabs: { id: ScreenTab; label: string }[] = [
    { id: 'CONSULTA', label: 'CONSULTA' },
    { id: 'RESPUESTA', label: 'RESPUESTA' },
    { id: 'HISTORIAL', label: 'HISTORIAL' },
  ];

  return (
    <header className="relative z-30 w-full bg-[#030207]/92 backdrop-blur-md border-b border-[#f5c518]/30 px-3 sm:px-6 py-2 md:py-0 md:h-12 flex flex-col md:flex-row md:items-center md:justify-between gap-2 select-none shrink-0">
      {/* Top Row on Mobile / Left+Right on Desktop */}
      <div className="flex items-center justify-between w-full md:w-auto gap-3">
        {/* Brand Title */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('CONSULTA')}
            data-text="ORÁCULO"
            className="glitch-text font-oracle text-base sm:text-xl font-bold tracking-wider text-[#fde047] oracle-glow-gold cursor-pointer whitespace-nowrap"
          >
            ORÁCULO
          </button>
          <span className="font-cyber text-[9px] sm:text-[10px] tracking-widest text-[#38bdf8] border border-[#38bdf8]/40 bg-[#0c192c]/60 px-1.5 py-0.5 whitespace-nowrap">
            CYBER_SYS
          </span>
        </div>

        {/* Action controls visible on mobile top-right */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenInstructions}
            className="inline-flex items-center gap-1 px-2 py-1 bg-[#1e0b36]/80 border border-[#fde047]/55 text-[#fde047] font-cyber text-[10px] tracking-wider uppercase font-semibold cursor-pointer whitespace-nowrap"
          >
            <span>GUÍA</span>
          </button>

          <button
            type="button"
            onClick={onTriggerPulse}
            className="inline-flex items-center gap-1 px-2 py-1 bg-[#2e073b]/75 border border-[#e879f9]/50 text-[#f0abfc] font-cyber text-[10px] tracking-wider uppercase font-semibold cursor-pointer whitespace-nowrap"
          >
            <span>⚡</span>
          </button>

          <button
            type="button"
            onClick={onToggleUiVisible}
            className="inline-flex items-center gap-1 px-2 py-1 bg-[#f59e0b]/15 border border-[#fbbf24]/55 text-[#fde047] font-cyber text-[10px] tracking-wider uppercase font-semibold cursor-pointer whitespace-nowrap"
          >
            <span>{uiVisible ? '👁️ FONDO' : '👁️ UI'}</span>
          </button>
        </div>

        <span className="hidden md:inline-block h-4 w-[1px] bg-[#f5c518]/25 shrink-0 mx-2" />

        {/* Desktop Nav Tabs */}
        <nav className="hidden md:flex items-center gap-1.5 shrink-0">
          {tabs.map((tab, idx) => {
            const isActive = activeTab === tab.id;
            return (
              <React.Fragment key={tab.id}>
                <button
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`font-cyber text-xs tracking-wider px-3 py-1 transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-[#f5c518] text-[#08040f] font-bold shadow-[0_0_16px_rgba(250,204,21,0.7)]'
                      : 'text-[#d8b4fe]/80 hover:text-[#fde047]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.id === 'HISTORIAL' && historyCount > 0 && (
                    <span
                      className={`text-[10px] px-1 ${
                        isActive
                          ? 'bg-[#08040f] text-[#fde047]'
                          : 'bg-[#a855f7]/25 text-[#fde047]'
                      }`}
                    >
                      {historyCount}
                    </span>
                  )}
                </button>
                {idx < tabs.length - 1 && (
                  <span className="h-3.5 w-[1px] bg-[#a855f7]/20" />
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      {/* Second Row on Mobile: Full-width 3-column Navigation Tabs */}
      <nav className="grid grid-cols-3 md:hidden w-full border border-[#f5c518]/35 bg-[#0a0414]/90 p-0.5 gap-0.5">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`font-cyber text-[11px] tracking-wider py-1.5 transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
                isActive
                  ? 'bg-[#f5c518] text-[#08040f] font-bold shadow-[0_0_12px_rgba(250,204,21,0.6)]'
                  : 'text-[#d8b4fe]/85 hover:text-[#fde047]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.id === 'HISTORIAL' && historyCount > 0 && (
                <span
                  className={`text-[9px] px-1 ${
                    isActive
                      ? 'bg-[#08040f] text-[#fde047]'
                      : 'bg-[#a855f7]/30 text-[#fde047]'
                  }`}
                >
                  {historyCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Desktop Right Zone: Interactive Game Controls */}
      <div className="hidden md:flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenInstructions}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#1e0b36]/80 hover:bg-[#fde047] border border-[#fde047]/55 text-[#fde047] hover:text-[#08040f] font-cyber text-[10px] tracking-wider uppercase font-semibold transition cursor-pointer whitespace-nowrap"
          title="Abrir modal de instrucciones y guía de supervivencia"
        >
          <span>GUÍA</span>
        </button>

        <button
          type="button"
          onClick={onTriggerPulse}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#2e073b]/75 hover:bg-[#4a0e5c] border border-[#e879f9]/50 text-[#f0abfc] font-cyber text-[10px] tracking-wider uppercase font-semibold shadow-[0_0_12px_rgba(217,70,239,0.25)] transition cursor-pointer whitespace-nowrap"
          title="Desatar descarga eléctrica y pulso de chispas"
        >
          <span>⚡ PULSO</span>
        </button>

        <button
          type="button"
          onClick={onToggleUiVisible}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#f59e0b]/15 hover:bg-[#f59e0b]/30 border border-[#fbbf24]/55 text-[#fde047] font-cyber text-[10px] tracking-wider uppercase font-semibold shadow-[0_0_12px_rgba(245,158,11,0.2)] transition cursor-pointer whitespace-nowrap"
          title="Ocultar o mostrar el panel derecho para apreciar el fondo interactivo"
        >
          <span>{uiVisible ? '👁️ SOLO FONDO' : '👁️ MOSTRAR UI'}</span>
        </button>

        <div className="hidden xl:flex font-cyber text-[10px] tracking-widest text-[#fde047] border border-[#f5c518]/35 bg-[#120921]/80 px-2.5 py-1 items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#38bdf8]" />
          <span>SYS_VER: 1.0.4</span>
        </div>
      </div>
    </header>
  );
};
