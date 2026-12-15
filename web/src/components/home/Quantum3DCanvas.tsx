'use client';

import { useEffect, useRef } from 'react';

interface Quantum3DCanvasProps {
  isDark: boolean;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  hue: 'emerald' | 'cyan' | 'indigo';
}

export function Quantum3DCanvas({ isDark }: Quantum3DCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;

    let pointerX = 0;
    let pointerY = 0;
    let targetRotX = 0;
    let targetRotY = 0;
    let rotX = 0;
    let rotY = 0;

    const isMobile = window.innerWidth < 768;
    const nodeCount = isMobile ? 42 : 78;
    const points: Point3D[] = [];

    function initPoints() {
      points.length = 0;
      const radius = isMobile ? 190 : 320;
      for (let i = 0; i < nodeCount; i++) {
        // Fibonacci sphere + organic depth shell
        const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const r = radius * (0.65 + (i % 5) * 0.14);
        const hue: Point3D['hue'] =
          i % 3 === 0 ? 'emerald' : i % 3 === 1 ? 'cyan' : 'indigo';
        points.push({
          x: r * Math.sin(phi) * Math.cos(theta),
          y: r * Math.sin(phi) * Math.sin(theta),
          z: r * Math.cos(phi),
          vx: (Math.random() - 0.5) * 0.14,
          vy: (Math.random() - 0.5) * 0.14,
          vz: (Math.random() - 0.5) * 0.14,
          size: 1.4 + (i % 4) * 0.65,
          hue,
        });
      }
    }

    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
    }

    function handlePointerMove(e: PointerEvent) {
      if (!width || !height) return;
      pointerX = (e.clientX / width - 0.5) * 2;
      pointerY = (e.clientY / height - 0.5) * 2;
      targetRotY = pointerX * 0.45;
      targetRotX = -pointerY * 0.35;
    }

    resize();
    initPoints();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let time = 0;

    function drawFrame() {
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      time += reducedMotion ? 0.001 : 0.0055;
      rotY += (targetRotY - rotY) * 0.04;
      rotX += (targetRotX - rotX) * 0.04;

      const angleY = time * 0.55 + rotY;
      const angleX = Math.sin(time * 0.35) * 0.18 + rotX;
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);

      const cx = width * 0.5;
      const cy = height * 0.48;
      const fov = isMobile ? 420 : 620;

      const projected: Array<{
        x: number;
        y: number;
        z: number;
        scale: number;
        hue: Point3D['hue'];
        size: number;
      }> = [];

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (!reducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          p.z += p.vz;
          const dist = Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z);
          const maxR = isMobile ? 250 : 410;
          if (dist > maxR || dist < 110) {
            p.vx *= -1;
            p.vy *= -1;
            p.vz *= -1;
          }
        }

        // Rotate around Y then X
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.z * cosY + p.x * sinY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + p.y * sinX;

        const scale = fov / (fov + z2 + 280);
        projected.push({
          x: cx + x1 * scale,
          y: cy + y2 * scale,
          z: z2,
          scale,
          hue: p.hue,
          size: p.size,
        });
      }

      // Draw 3D constellation edges
      const maxLinkDist = isMobile ? 95 : 135;
      ctx.lineWidth = 0.85;

      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < maxLinkDist * maxLinkDist) {
            const dist = Math.sqrt(distSq);
            const alpha = (1 - dist / maxLinkDist) * Math.min(a.scale, b.scale) * (isDark ? 0.34 : 0.22);
            ctx.strokeStyle = isDark
              ? `rgba(16, 185, 129, ${alpha.toFixed(3)})`
              : `rgba(5, 150, 105, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Draw glowing 3D nodes (back to front)
      projected.sort((a, b) => b.z - a.z);
      for (let i = 0; i < projected.length; i++) {
        const p = projected[i];
        const radius = Math.max(0.9, p.size * p.scale * 1.45);
        const alpha = Math.min(0.95, Math.max(0.18, p.scale * (isDark ? 0.9 : 0.72)));

        let colorRgb = '16, 185, 129';
        if (p.hue === 'cyan') colorRgb = '6, 182, 212';
        if (p.hue === 'indigo') colorRgb = '99, 102, 241';

        // Soft outer glow
        ctx.fillStyle = `rgba(${colorRgb}, ${(alpha * 0.22).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius * 2.8, 0, Math.PI * 2);
        ctx.fill();

        // Core dot
        ctx.fillStyle = `rgba(${colorRgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    }

    drawFrame();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, [isDark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
    />
  );
}
