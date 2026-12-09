import React, { useRef } from 'react';

interface OracleCard3DProps {
  children: React.ReactNode;
  className?: string;
}

export const OracleCard3D: React.FC<OracleCard3DProps> = ({
  children,
  className = '',
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only apply 3D tilt on desktop / fine pointer devices so touch scrolling & tapping on mobile stays rock-solid
    if (window.innerWidth < 768) return;
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    const normX = relX / rect.width - 0.5;
    const normY = relY / rect.height - 0.5;

    const angleDeg = Math.hypot(normX, normY) * 14;
    const rx = -normY;
    const ry = normX;

    card.style.transition = 'none';
    card.style.transform = `rotate3d(${rx.toFixed(3)}, ${ry.toFixed(
      3
    )}, 0, ${angleDeg.toFixed(2)}deg) translateZ(6px)`;

    if (glareRef.current) {
      glareRef.current.style.opacity = '1';
      glareRef.current.style.setProperty(
        '--glare-x',
        `${((relX / rect.width) * 100).toFixed(1)}%`
      );
      glareRef.current.style.setProperty(
        '--glare-y',
        `${((relY / rect.height) * 100).toFixed(1)}%`
      );
    }
  };

  const handleMouseLeave = () => {
    if (cardRef.current) {
      cardRef.current.style.transition = 'transform 0.22s ease-out';
      cardRef.current.style.transform = 'rotate3d(0, 0, 0, 0deg) translateZ(0px)';
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
  };

  return (
    <div className="oracle-card-wrapper w-full flex justify-center">
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ transform: 'rotate3d(0, 0, 0, 0deg) translateZ(0px)' }}
        className={`oracle-card-3d relative overflow-hidden w-full ${className}`}
      >
        <div
          ref={glareRef}
          className="card-glare absolute inset-0 transition-opacity duration-300 z-20"
          style={
            {
              opacity: 0,
              '--glare-x': '50%',
              '--glare-y': '50%',
            } as React.CSSProperties
          }
        />
        <div className="relative z-10">{children}</div>
      </div>
    </div>
  );
};
