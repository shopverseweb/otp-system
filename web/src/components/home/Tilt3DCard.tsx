'use client';

import { ReactNode, useRef, useState } from 'react';

interface Tilt3DCardProps {
  children: ReactNode;
  className?: string;
}

export function Tilt3DCard({ children, className = '' }: Tilt3DCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [style, setStyle] = useState({
    transform: 'perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0px)',
    glowX: 50,
    glowY: 50,
    hovered: false,
  });

  function handleMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'touch') return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 12;
    const rx = -(py - 0.5) * 12;
    setStyle({
      transform: `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(8px)`,
      glowX: Math.round(px * 100),
      glowY: Math.round(py * 100),
      hovered: true,
    });
  }

  function handleLeave() {
    setStyle({
      transform: 'perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0px)',
      glowX: 50,
      glowY: 50,
      hovered: false,
    });
  }

  return (
    <div
      ref={cardRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{ transform: style.transform }}
      className={`relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/80 backdrop-blur-md transition-transform duration-200 ease-out will-change-transform dark:border-slate-800/90 dark:bg-slate-900/75 ${className}`}
    >
      {/* Specular spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: style.hovered ? 1 : 0,
          background: `radial-gradient(360px circle at ${style.glowX}% ${style.glowY}%, rgba(16, 185, 129, 0.16), transparent 65%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
