import React, { useEffect, useRef, useState } from 'react';
import { CrueltyLevel } from '../firebase';

interface CyberCursorProps {
  cruelty: CrueltyLevel;
  isQuerying: boolean;
}

const CURSOR_PALETTES: Record<
  CrueltyLevel,
  { core: string; ring: string; glow: string }
> = {
  LEVE: {
    core: '#fde047',
    ring: '#c026d3',
    glow: 'rgba(192, 38, 211, 0.55)',
  },
  MORDAZ: {
    core: '#38bdf8',
    ring: '#f43f5e',
    glow: 'rgba(6, 182, 212, 0.55)',
  },
  DEVASTADOR: {
    core: '#fde047',
    ring: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.65)',
  },
};

type CursorMode = 'default' | 'pointer' | 'text';

export const CyberCursor: React.FC<CyberCursorProps> = ({
  cruelty,
  isQuerying,
}) => {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState<CursorMode>('default');
  const [isDown, setIsDown] = useState(false);

  const coreRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const clickRippleRef = useRef<HTMLDivElement | null>(null);

  const modeRef = useRef<CursorMode>('default');
  const visibleRef = useRef<boolean>(false);
  const isQueryingRef = useRef<boolean>(isQuerying);
  isQueryingRef.current = isQuerying;

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)');
    const updateEnabled = () => {
      const fine = mq.matches;
      setEnabled(fine);
      if (fine) {
        document.documentElement.classList.add('cyber-cursor-active');
      } else {
        document.documentElement.classList.remove('cyber-cursor-active');
      }
    };

    updateEnabled();
    mq.addEventListener('change', updateEnabled);

    return () => {
      mq.removeEventListener('change', updateEnabled);
      document.documentElement.classList.remove('cyber-cursor-active');
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const pos = { x: -100, y: -100 };
    const ringPos = { x: -100, y: -100 };
    let ringAngle = 0;
    let rafId = 0;
    let prevTime = 0;
    let wasGlitching = false;
    let lastTarget: EventTarget | null = null;

    const detectMode = (target: EventTarget | null): CursorMode => {
      const el = target as HTMLElement | null;
      if (!el) return 'default';
      if (
        el.closest(
          'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]'
        )
      ) {
        return 'text';
      }
      if (
        el.closest(
          'button, a, [role="button"], select, label, summary, [tabindex]:not([tabindex="-1"])'
        )
      ) {
        return 'pointer';
      }
      return 'default';
    };

    const handleMouseMove = (e: MouseEvent) => {
      pos.x = e.clientX;
      pos.y = e.clientY;

      if (!visibleRef.current) {
        ringPos.x = pos.x;
        ringPos.y = pos.y;
        visibleRef.current = true;
        setVisible(true);
      }

      if (coreRef.current) {
        coreRef.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      }

      if (e.target !== lastTarget) {
        lastTarget = e.target;
        const nextMode = detectMode(e.target);
        if (nextMode !== modeRef.current) {
          modeRef.current = nextMode;
          setMode(nextMode);
        }
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      setIsDown(true);
      if (clickRippleRef.current) {
        const el = clickRippleRef.current;
        el.style.left = `${e.clientX}px`;
        el.style.top = `${e.clientY}px`;
        el.classList.remove('cyber-cursor-ripple-active');
        // Force reflow to restart keyframe cleanly
        void el.offsetWidth;
        el.classList.add('cyber-cursor-ripple-active');
      }
    };

    const handleMouseUp = () => {
      setIsDown(false);
    };

    const handleMouseLeave = () => {
      visibleRef.current = false;
      setVisible(false);
      setIsDown(false);
    };

    const animate = (time: number) => {
      const rawDt = prevTime ? (time - prevTime) / (1000 / 60) : 1;
      prevTime = time;
      const dt = Math.min(Math.max(rawDt, 0.1), 3);

      // Responsive optical ring tracking with subtle mechanical weight (FPS-independent)
      const followAlpha = 1 - Math.pow(1 - 0.24, dt);
      ringPos.x += (pos.x - ringPos.x) * followAlpha;
      ringPos.y += (pos.y - ringPos.y) * followAlpha;

      const spinSpeed = isQueryingRef.current
        ? 4.2
        : modeRef.current === 'pointer'
        ? 1.4
        : 0.45;
      ringAngle = (ringAngle + spinSpeed * dt) % 360;

      // Occasional 1-frame analog-horror RGB chromatic glitch on the targeting reticle
      const glitching =
        Math.random() < (isQueryingRef.current ? 0.06 : 0.008);
      const gx = glitching ? (Math.random() - 0.5) * 6 : 0;
      const gy = glitching ? (Math.random() - 0.5) * 4 : 0;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${(
          ringPos.x + gx
        ).toFixed(1)}px, ${(ringPos.y + gy).toFixed(1)}px, 0)`;

        if (glitching !== wasGlitching) {
          wasGlitching = glitching;
          ringRef.current.style.filter = glitching
            ? 'drop-shadow(-2px 0 0 #06b6d4) drop-shadow(2px 0 0 #f43f5e)'
            : '';
        }

        const spinner = ringRef.current.firstElementChild as HTMLElement | null;
        if (spinner && modeRef.current !== 'pointer') {
          spinner.style.transform = `rotate(${ringAngle.toFixed(1)}deg)`;
        }
      }

      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    window.addEventListener('mouseup', handleMouseUp, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('blur', handleMouseLeave);
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('blur', handleMouseLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  const pal = CURSOR_PALETTES[cruelty];
  const opacityClass = visible ? 'opacity-100' : 'opacity-0';

  return (
    <div
      className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Expanding optical target pulse on click */}
      <div
        ref={clickRippleRef}
        className="cyber-cursor-ripple fixed -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full border pointer-events-none opacity-0"
        style={{
          borderColor: pal.core,
          boxShadow: `0 0 14px ${pal.glow}`,
        }}
      />

      {/* Outer lagging cybernetic optical targeting bracket / ring */}
      <div
        ref={ringRef}
        className={`fixed top-0 left-0 -ml-[22px] -mt-[22px] w-[44px] h-[44px] flex items-center justify-center transition-opacity duration-150 will-change-transform ${opacityClass}`}
      >
        <div
          className="w-full h-full flex items-center justify-center transition-transform duration-150 ease-out"
          style={{
            transform:
              mode === 'pointer'
                ? `rotate(45deg) scale(${isDown ? 0.72 : 1.08})`
                : mode === 'text'
                ? `scale(${isDown ? 0.65 : 0.72})`
                : `scale(${isDown ? 0.72 : 1})`,
          }}
        >
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: `radial-gradient(circle, ${pal.glow} 0%, transparent 68%)`,
              opacity: 0.45,
            }}
          />
          <svg
            viewBox="0 0 44 44"
            className="w-full h-full overflow-visible"
          >
            {mode === 'text' ? (
              /* Subtle side scan brackets when hovering text inputs */
              <g
                fill="none"
                stroke={pal.ring}
                strokeWidth="1.4"
                strokeLinecap="square"
                opacity="0.72"
              >
                <path d="M 14 11 L 10 11 L 10 33 L 14 33" />
                <path d="M 30 11 L 34 11 L 34 33 L 30 33" />
              </g>
            ) : (
              <>
                {/* Segmented outer optical reticle arc */}
                <circle
                  cx="22"
                  cy="22"
                  r={mode === 'pointer' ? '15.5' : '17'}
                  fill="none"
                  stroke={pal.ring}
                  strokeWidth={mode === 'pointer' ? '1.3' : '1'}
                  strokeDasharray={
                    mode === 'pointer' ? '8 7 8 7' : '12 10 4 10'
                  }
                  opacity={mode === 'pointer' ? '0.92' : '0.68'}
                />
                {/* 4 sharp tactical corner lock brackets */}
                <g
                  fill="none"
                  stroke={mode === 'pointer' ? pal.core : pal.ring}
                  strokeWidth={mode === 'pointer' ? '1.7' : '1.25'}
                  strokeLinecap="square"
                >
                  <path d="M 7 13 L 7 7 L 13 7" />
                  <path d="M 31 7 L 37 7 L 37 13" />
                  <path d="M 37 31 L 37 37 L 31 37" />
                  <path d="M 13 37 L 7 37 L 7 31" />
                </g>
              </>
            )}
          </svg>
        </div>
      </div>

      {/* Zero-latency central precision crosshair / I-beam */}
      <div
        ref={coreRef}
        className={`fixed top-0 left-0 -ml-[12px] -mt-[12px] w-[24px] h-[24px] flex items-center justify-center transition-opacity duration-100 will-change-transform ${opacityClass}`}
      >
        {mode === 'text' ? (
          <svg
            viewBox="0 0 24 24"
            className="w-full h-full"
          >
            <g stroke="#040108" strokeWidth="3.2" strokeLinecap="square">
              <line x1="12" y1="4" x2="12" y2="20" />
              <line x1="9" y1="4" x2="15" y2="4" />
              <line x1="9" y1="20" x2="15" y2="20" />
            </g>
            <g stroke={pal.core} strokeWidth="1.6" strokeLinecap="square">
              <line x1="12" y1="4" x2="12" y2="20" />
              <line x1="9" y1="4" x2="15" y2="4" />
              <line x1="9" y1="20" x2="15" y2="20" />
            </g>
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            className="w-full h-full transition-transform duration-100"
            style={{
              transform: isDown ? 'scale(0.8)' : 'scale(1)',
            }}
          >
            {/* Dark crisp backing crosshair so pointer stays sharp over gold buttons */}
            <g stroke="#040108" strokeWidth="3" strokeLinecap="square">
              <line x1="12" y1="2" x2="12" y2="8" />
              <line x1="12" y1="16" x2="12" y2="22" />
              <line x1="2" y1="12" x2="8" y2="12" />
              <line x1="16" y1="12" x2="22" y2="12" />
            </g>
            {/* Razor-thin glowing optical crosshair ticks */}
            <g stroke={pal.core} strokeWidth="1.35" strokeLinecap="square">
              <line x1="12" y1="2.5" x2="12" y2="8" />
              <line x1="12" y1="16" x2="12" y2="21.5" />
              <line x1="2.5" y1="12" x2="8" y2="12" />
              <line x1="16" y1="12" x2="21.5" y2="12" />
            </g>
            {/* Exact center pinpoint dot */}
            <circle
              cx="12"
              cy="12"
              r={mode === 'pointer' ? '2.2' : '1.7'}
              fill="#ffffff"
              stroke={pal.ring}
              strokeWidth="0.9"
            />
          </svg>
        )}
      </div>
    </div>
  );
};
