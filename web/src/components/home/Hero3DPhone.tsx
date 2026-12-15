'use client';

import { useEffect, useRef, useState } from 'react';
import { BrandLogo } from '@/components/Icons';

const LIVE_OTPS = [
  { channel: 'WhatsApp OTP', code: '849 201', latency: '0.8s', badge: 'FREE • E2E', color: 'emerald' },
  { channel: 'SIM SMS OTP', code: '517 904', latency: '1.1s', badge: 'MASKED / SIM', color: 'cyan' },
  { channel: 'WhatsApp 2FA', code: '304 682', latency: '0.9s', badge: 'SHA-256', color: 'emerald' },
] as const;

export function Hero3DPhone() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 6, ry: -10 });
  const [otpIndex, setOtpIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setOtpIndex((prev) => (prev + 1) % LIVE_OTPS.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Math.max(-14, Math.min(14, -y * 22)),
      ry: Math.max(-18, Math.min(18, x * 28)),
    });
  }

  function handlePointerLeave() {
    setTilt({ rx: 6, ry: -10 });
  }

  const activeOtp = LIVE_OTPS[otpIndex];

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="perspective-1600 relative mx-auto flex h-[430px] w-full max-w-[440px] select-none items-center justify-center sm:h-[490px]"
    >
      {/* Glowing radial aura */}
      <div
        aria-hidden="true"
        className="animate-pulse-halo pointer-events-none absolute h-72 w-72 rounded-full bg-gradient-to-tr from-emerald-500/30 via-cyan-400/20 to-indigo-500/25 blur-3xl sm:h-80 sm:w-80"
      />

      {/* 3D Orbiting Quantum Rings */}
      <div
        aria-hidden="true"
        className="animate-orbit-ring pointer-events-none absolute h-[320px] w-[320px] rounded-full border border-emerald-400/35 shadow-[0_0_40px_rgba(16,185,129,0.2)] sm:h-[380px] sm:w-[380px]"
      >
        <span className="absolute -top-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-emerald-400 shadow-[0_0_16px_#34d399]" />
        <span className="absolute -bottom-1.5 left-1/3 h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_14px_#22d3ee]" />
      </div>
      <div
        aria-hidden="true"
        className="animate-orbit-ring-reverse pointer-events-none absolute h-[270px] w-[270px] rounded-full border border-dashed border-cyan-400/35 sm:h-[325px] sm:w-[325px]"
      >
        <span className="absolute right-0 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-indigo-400 shadow-[0_0_14px_#818cf8]" />
      </div>

      {/* Interactive 3D Phone Chassis */}
      <div
        className="preserve-3d relative transition-transform duration-300 ease-out"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Phone 3D Extruded Backplate */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-[2.4rem] bg-gradient-to-br from-emerald-500/30 via-slate-800 to-cyan-500/30 blur-[1px]"
          style={{ transform: 'translateZ(-14px)' }}
        />

        {/* Phone Body */}
        <div className="relative h-[360px] w-[228px] overflow-hidden rounded-[2.3rem] border-2 border-slate-700/80 bg-slate-950/95 p-3.5 text-white shadow-[0_28px_70px_-12px_rgba(2,6,23,0.75)] ring-1 ring-emerald-400/25 backdrop-blur-xl sm:h-[400px] sm:w-[252px]">
          {/* Dynamic Notch */}
          <div className="mx-auto mb-3 flex h-5 w-24 items-center justify-center gap-1.5 rounded-full bg-slate-900 ring-1 ring-slate-800">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[9px] font-semibold tracking-wider text-emerald-300">24/7 ONLINE</span>
          </div>

          {/* Phone App Header */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-800/90 bg-slate-900/85 px-3 py-2">
            <div className="flex items-center gap-2">
              <BrandLogo className="h-7 w-7 rounded-lg" />
              <div>
                <p className="text-[11px] font-bold leading-tight text-white">OTP Worker</p>
                <p className="text-[9px] text-emerald-400">Cloud Relay Active</p>
              </div>
            </div>
            <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300 ring-1 ring-emerald-500/30">
              v2.1
            </span>
          </div>

          {/* Live Incoming OTP Notification Card */}
          <div className="mt-3 rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/15 via-slate-900/90 to-cyan-500/10 p-3 shadow-inner">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-emerald-300">{activeOtp.channel}</span>
              <span className="rounded-full bg-slate-800/90 px-1.5 py-0.5 text-[8px] font-bold tracking-wide text-cyan-300">
                {activeOtp.badge}
              </span>
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold tracking-[0.22em] text-white">
              {activeOtp.code}
            </p>
            <div className="mt-2 flex items-center justify-between text-[9px] text-slate-400">
              <span>Delivered in {activeOtp.latency}</span>
              <span className="font-semibold text-emerald-400">✓ Verified</span>
            </div>
          </div>

          {/* Dual Engine Status Bars */}
          <div className="mt-3 space-y-2">
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-2.5 py-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                <span className="text-[10px] font-medium text-slate-200">WhatsApp Baileys</span>
              </div>
              <span className="text-[9px] font-semibold text-emerald-400">Connected</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 px-2.5 py-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
                <span className="text-[10px] font-medium text-slate-200">SIM SMS Gateway</span>
              </div>
              <span className="text-[9px] font-semibold text-cyan-300">Ready</span>
            </div>
          </div>

          {/* Mini Throughput Bars */}
          <div className="mt-3 rounded-xl border border-slate-800/80 bg-slate-900/60 p-2.5">
            <div className="flex items-center justify-between text-[9px] text-slate-400">
              <span>Encrypted Relay</span>
              <span className="font-mono text-emerald-400">AES-256-GCM</span>
            </div>
            <div className="mt-2 flex items-end gap-1 h-8">
              {[38, 65, 52, 85, 70, 96, 78, 92, 60, 88].map((h, idx) => (
                <span
                  key={idx}
                  className="flex-1 rounded-t bg-gradient-to-t from-emerald-600/70 to-cyan-400/90 transition-all duration-500"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Floating 3D Layer — Top Right Badge */}
        <div
          className="animate-otp-slide absolute -right-6 top-8 hidden rounded-2xl border border-emerald-400/35 bg-slate-900/90 px-3 py-2 text-white shadow-xl backdrop-blur-md sm:block"
          style={{ transform: 'translateZ(48px)' }}
        >
          <p className="text-[10px] font-semibold text-emerald-400">POST /api/v1/otp/send</p>
          <p className="mt-0.5 font-mono text-[11px] font-bold text-white">200 OK · 0.84s</p>
        </div>

        {/* Floating 3D Layer — Bottom Left Badge */}
        <div
          className="animate-float-slow absolute -left-8 bottom-10 hidden rounded-2xl border border-cyan-400/35 bg-slate-900/90 px-3 py-2 text-white shadow-xl backdrop-blur-md sm:block"
          style={{ transform: 'translateZ(56px)' }}
        >
          <p className="text-[10px] font-semibold text-cyan-300">MIT Open Source</p>
          <p className="mt-0.5 text-[11px] font-bold text-white">Cloud or Self-Host</p>
        </div>
      </div>
    </div>
  );
}
