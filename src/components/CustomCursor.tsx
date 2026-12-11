import React, { useEffect, useRef, useState } from 'react';

export const CustomCursor: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [isHoveringClickable, setIsHoveringClickable] = useState(false);
  const [isHoveringDanger, setIsHoveringDanger] = useState(false);
  const [isHoveringMap, setIsHoveringMap] = useState(false);
  const [clickRipples, setClickRipples] = useState<{ id: number; x: number; y: number }[]>([]);

  // Coordinate references
  const mousePos = useRef({ x: -100, y: -100 });
  const ringPos = useRef({ x: -100, y: -100 });
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const animFrameId = useRef<number | null>(null);

  useEffect(() => {
    // Check if device supports fine hover cursor (disable on touchscreens)
    const mediaQuery = window.matchMedia('(pointer: coarse)');
    if (mediaQuery.matches) return;

    const handleMouseMove = (e: MouseEvent) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
      if (!isVisible) setIsVisible(true);

      // Inspect target element for specialized cursor modes
      const target = e.target as HTMLElement | null;
      if (target) {
        const isButtonOrLink = Boolean(
          target.closest('button') ||
          target.closest('a') ||
          target.closest('select') ||
          target.closest('input') ||
          target.closest('[role="button"]') ||
          target.classList.contains('cursor-pointer')
        );
        setIsHoveringClickable(isButtonOrLink);

        const isDanger = Boolean(
          target.closest('.text-rose-400') ||
          target.closest('.text-rose-500') ||
          target.closest('.bg-rose-500') ||
          target.closest('.border-rose-500') ||
          target.closest('[data-threat="CRITICAL"]')
        );
        setIsHoveringDanger(isDanger);

        const isMapOr3D = Boolean(
          target.closest('svg') ||
          target.closest('canvas') ||
          target.closest('.gis-map-canvas') ||
          target.closest('[data-radar-canvas]')
        );
        setIsHoveringMap(isMapOr3D);
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      const newRipple = { id: Date.now(), x: e.clientX, y: e.clientY };
      setClickRipples((prev) => [...prev.slice(-4), newRipple]);
      setTimeout(() => {
        setClickRipples((prev) => prev.filter((r) => r.id !== newRipple.id));
      }, 700);
    };

    const handleMouseLeave = () => {
      setIsVisible(false);
    };

    const handleMouseEnter = () => {
      setIsVisible(true);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    // Smooth lerp loop for outer ring
    const render = () => {
      const lerpFactor = 0.24;
      ringPos.current.x += (mousePos.current.x - ringPos.current.x) * lerpFactor;
      ringPos.current.y += (mousePos.current.y - ringPos.current.y) * lerpFactor;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mousePos.current.x}px, ${mousePos.current.y}px, 0)`;
      }

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringPos.current.x}px, ${ringPos.current.y}px, 0)`;
      }

      animFrameId.current = requestAnimationFrame(render);
    };

    animFrameId.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
      if (animFrameId.current) cancelAnimationFrame(animFrameId.current);
    };
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      {/* 1. Precise Fast Center Dot */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 -ml-1 -mt-1 w-2 h-2 rounded-full will-change-transform transition-colors duration-150"
        style={{
          backgroundColor: isHoveringDanger ? '#f43f5e' : isHoveringClickable ? '#38bdf8' : '#10b981',
          boxShadow: isHoveringDanger
            ? '0 0 10px #f43f5e'
            : isHoveringClickable
            ? '0 0 8px #38bdf8'
            : '0 0 6px #10b981',
        }}
      />

      {/* 2. Fluid Lagging Reticle Ring */}
      <div
        ref={ringRef}
        className={`fixed top-0 left-0 will-change-transform transition-[width,height,margin,border-color,background-color] duration-200 flex items-center justify-center rounded-full border ${
          isHoveringDanger
            ? 'w-10 h-10 -ml-5 -mt-5 border-rose-500/80 bg-rose-500/10 shadow-[0_0_15px_rgba(244,63,94,0.4)] animate-pulse'
            : isHoveringClickable
            ? 'w-9 h-9 -ml-[18px] -mt-[18px] border-cyan-400/80 bg-cyan-500/10 shadow-[0_0_12px_rgba(56,189,248,0.3)]'
            : isHoveringMap
            ? 'w-11 h-11 -ml-[22px] -mt-[22px] border-emerald-400/90 border-dashed bg-emerald-500/5'
            : 'w-6 h-6 -ml-3 -mt-3 border-emerald-500/60 bg-transparent'
        }`}
      >
        {/* Tactical Crosshair Notch Marks on Map Hover */}
        {isHoveringMap && (
          <>
            <div className="absolute top-0 w-0.5 h-1.5 bg-emerald-400" />
            <div className="absolute bottom-0 w-0.5 h-1.5 bg-emerald-400" />
            <div className="absolute left-0 h-0.5 w-1.5 bg-emerald-400" />
            <div className="absolute right-0 h-0.5 w-1.5 bg-emerald-400" />
          </>
        )}

        {/* Hazard Target Brackets on Danger Hover */}
        {isHoveringDanger && (
          <span className="text-[8px] font-mono-tech font-black text-rose-400 leading-none select-none">
            !
          </span>
        )}
      </div>

      {/* 3. Shockwave Click Ripples */}
      {clickRipples.map((ripple) => (
        <div
          key={ripple.id}
          className="fixed top-0 left-0 w-8 h-8 -ml-4 -mt-4 rounded-full border border-emerald-400/80 animate-ping pointer-events-none"
          style={{
            transform: `translate3d(${ripple.x}px, ${ripple.y}px, 0)`,
          }}
        />
      ))}
    </div>
  );
};
