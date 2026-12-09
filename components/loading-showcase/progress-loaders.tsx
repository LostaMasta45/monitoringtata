"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { motion } from "motion/react";
import { Check, CheckCircle2, FileText, Hammer, ShieldCheck } from "lucide-react";
import type { LoaderStageProps } from "./dashboard-loaders";

const PIPELINE_STEPS = [
  { id: "po", label: "PO", threshold: 8, color: "#3B82F6", icon: FileText },
  { id: "work", label: "Progres", threshold: 36, color: "#0EA5E9", icon: Hammer },
  { id: "bap", label: "BAP", threshold: 64, color: "#F59E0B", icon: ShieldCheck },
  { id: "paid", label: "Selesai", threshold: 90, color: "#10B981", icon: CheckCircle2 },
] as const;

/**
 * Progress Ide 1: Milestone Pipeline Flow (GSAP)
 * 4-stage live project conduit lighting up PO -> Progres -> BAP -> Selesai.
 */
export function ProgressMilestonePipeline({
  percent,
  ratio,
  isComplete,
  runId,
}: LoaderStageProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".mp-shimmer",
        { xPercent: -100 },
        {
          xPercent: 260,
          duration: 1.5,
          ease: "power1.inOut",
          repeat: -1,
        }
      );
      gsap.fromTo(
        ".mp-node",
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, stagger: 0.08, ease: "back.out(1.6)" }
      );
    }, rootRef);

    return () => ctx.revert();
  }, [runId]);

  const conduitWidth = `${Math.min(100, Math.max(2, ratio * 100))}%`;

  return (
    <div
      ref={rootRef}
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-slate-50 via-white to-blue-50/60 px-6 py-6 text-slate-900 dark:from-[#0B1220] dark:via-[#0F192D] dark:to-[#0C1729] dark:text-white select-none"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(37,99,235,0.12),transparent_65%)]"
      />

      <div className="relative mb-5 flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-xs backdrop-blur-sm dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
        <span
          className={`size-2 rounded-full ${
            isComplete ? "bg-emerald-500" : "bg-blue-500 animate-pulse"
          }`}
        />
        <span>{isComplete ? "Seluruh Tahapan Terverifikasi" : "Menyinkronkan Alur Proyek"}</span>
      </div>

      {/* Pipeline container */}
      <div className="relative w-full max-w-[310px] pt-1 pb-2">
        {/* Background rail */}
        <div className="absolute top-[22px] right-6 left-6 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          {/* Active filled conduit */}
          <div
            className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-blue-500 via-amber-500 to-emerald-500"
            style={{ width: conduitWidth }}
          >
            <div className="mp-shimmer absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
          </div>
        </div>

        {/* 4 Milestone Nodes */}
        <div className="relative grid grid-cols-4 gap-2">
          {PIPELINE_STEPS.map((step) => {
            const reached = percent >= step.threshold;
            const Icon = step.icon;
            return (
              <div key={step.id} className="mp-node flex flex-col items-center gap-2">
                <div
                  className="relative grid size-10 place-items-center overflow-hidden rounded-xl border bg-white transition-all duration-200 dark:bg-slate-900"
                  style={{
                    borderColor: reached ? step.color : "rgba(148,163,184,0.35)",
                    boxShadow: reached ? `0 8px 20px ${step.color}44` : "none",
                    transform: reached ? "scale(1.06)" : "scale(0.96)",
                  }}
                >
                  <span
                    className="absolute inset-0 transition-opacity duration-200"
                    style={{
                      backgroundColor: step.color,
                      opacity: reached ? 1 : 0,
                    }}
                  />
                  <span className="relative z-10">
                    {reached && isComplete ? (
                      <Check className="size-4 text-white" strokeWidth={2.7} />
                    ) : (
                      <Icon
                        className={`size-4 transition-colors duration-200 ${
                          reached ? "text-white" : "text-slate-400 dark:text-slate-500"
                        }`}
                      />
                    )}
                  </span>
                </div>
                <span
                  className={`text-[11px] font-semibold tracking-tight transition-colors ${
                    reached
                      ? "text-slate-900 dark:text-white"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/**
 * Progress Ide 2: Liquid Precision Gauge (Motion / Framer)
 * Frosted circular fluid tank rising smoothly from 1% to 100% with orbital arc.
 */
export function ProgressLiquidGauge({
  percent,
  ratio,
  isComplete,
  runId,
}: LoaderStageProps) {
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const liquidTopPercent = 104 - ratio * 108;

  return (
    <div
      key={runId}
      className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-b from-[#0C1426] to-[#111D35] p-5 text-white select-none"
    >
      {/* Ambient glow */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute size-44 rounded-full bg-blue-500/20 blur-2xl"
        animate={{
          scale: isComplete ? [1, 1.25, 1.05] : [0.92, 1.08, 0.92],
          backgroundColor: isComplete
            ? "rgba(16, 185, 129, 0.28)"
            : "rgba(59, 130, 246, 0.22)",
        }}
        transition={{ duration: 2.2, repeat: isComplete ? 0 : Infinity, ease: "easeInOut" }}
      />

      <div className="relative grid size-40 place-items-center">
        {/* Precision outer SVG gauge */}
        <svg viewBox="0 0 150 150" className="absolute inset-0 size-full">
          <defs>
            <linearGradient id={`lg-arc-${runId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="55%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
          </defs>
          <motion.circle
            cx="75"
            cy="75"
            r="71"
            fill="none"
            stroke="rgba(148,163,184,0.22)"
            strokeWidth="1"
            strokeDasharray="3 7"
            animate={{ rotate: 360 }}
            transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
            style={{ originX: "75px", originY: "75px" }}
          />
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="4"
          />
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke={isComplete ? "#34D399" : `url(#lg-arc-${runId})`}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - ratio)}
            transform="rotate(-90 75 75)"
            style={{ transition: "stroke 250ms ease" }}
          />
        </svg>

        {/* Circular frosted liquid sphere */}
        <div className="relative size-[110px] overflow-hidden rounded-full border border-white/15 bg-slate-900/75 shadow-[inset_0_4px_20px_rgba(0,0,0,0.5)] backdrop-blur-md">
          {/* Back wave */}
          <motion.div
            className="absolute left-0 h-[130px] w-[220px]"
            style={{ top: `${liquidTopPercent}%` }}
            animate={{ x: [0, -110] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "linear" }}
          >
            <svg viewBox="0 0 220 130" className="h-full w-full" preserveAspectRatio="none">
              <path
                d="M0 14 Q 27.5 2, 55 14 T 110 14 T 165 14 T 220 14 L 220 130 L 0 130 Z"
                fill={isComplete ? "rgba(16,185,129,0.45)" : "rgba(56,189,248,0.38)"}
              />
            </svg>
          </motion.div>

          {/* Front wave */}
          <motion.div
            className="absolute left-0 h-[130px] w-[220px]"
            style={{ top: `${liquidTopPercent + 2}%` }}
            animate={{ x: [-110, 0] }}
            transition={{ duration: 1.95, repeat: Infinity, ease: "linear" }}
          >
            <svg viewBox="0 0 220 130" className="h-full w-full" preserveAspectRatio="none">
              <path
                d="M0 12 Q 27.5 22, 55 12 T 110 12 T 165 12 T 220 12 L 220 130 L 0 130 Z"
                fill={isComplete ? "rgba(5,150,105,0.82)" : "rgba(37,99,235,0.8)"}
              />
            </svg>
          </motion.div>

          {/* Floating center badge */}
          <div className="relative z-10 flex h-full flex-col items-center justify-center text-center">
            <motion.span
              key={isComplete ? "done" : "run"}
              initial={{ scale: 0.85, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 20 }}
              className="numeric text-xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
            >
              {percent}%
            </motion.span>
            <span className="text-[9px] font-semibold tracking-[0.14em] text-white/80 uppercase">
              {isComplete ? "Tersinkron" : "Progres"}
            </span>
          </div>

          {/* Specular glass reflection */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 top-1.5 h-6 rounded-full bg-gradient-to-b from-white/25 to-transparent"
          />
        </div>
      </div>
    </div>
  );
}

const PLANT_BEACONS = [
  { name: "Karawang", threshold: 22, color: "#38BDF8" },
  { name: "Mojokerto", threshold: 56, color: "#A78BFA" },
  { name: "All Plant", threshold: 88, color: "#34D399" },
] as const;

/**
 * Progress Ide 3: Kinetic Ribbon & Plant Signal (GSAP)
 * Layered silky kinetic wave ribbons + live multi-plant status beacons.
 */
export function ProgressKineticRibbon({
  percent,
  ratio,
  isComplete,
  runId,
}: LoaderStageProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(".kr-wave-1", {
        xPercent: -50,
        duration: 3.4,
        ease: "none",
        repeat: -1,
      });
      gsap.to(".kr-wave-2", {
        xPercent: -50,
        duration: 4.8,
        ease: "none",
        repeat: -1,
      });
      gsap.to(".kr-wave-3", {
        xPercent: -50,
        duration: 6.2,
        ease: "none",
        repeat: -1,
      });
      gsap.to(".kr-pulse-ring", {
        scale: 2.1,
        opacity: 0,
        duration: 1.5,
        stagger: 0.35,
        ease: "power2.out",
        repeat: -1,
      });
    }, rootRef);

    return () => ctx.revert();
  }, [runId]);

  return (
    <div
      ref={rootRef}
      className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-xl bg-[#0D1322] p-5 text-white select-none"
    >
      {/* Top plant telemetry beacons */}
      <div className="relative z-10 flex w-full items-center justify-center gap-1.5 pt-1">
        {PLANT_BEACONS.map((plant) => {
          const active = percent >= plant.threshold;
          return (
            <div
              key={plant.name}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-medium transition-all duration-300"
              style={{
                borderColor: active ? `${plant.color}66` : "rgba(255,255,255,0.1)",
                backgroundColor: active ? `${plant.color}18` : "rgba(255,255,255,0.03)",
                color: active ? "#FFFFFF" : "rgba(148,163,184,0.8)",
              }}
            >
              <span className="relative flex size-2 shrink-0 items-center justify-center">
                {active && !isComplete && (
                  <span
                    className="kr-pulse-ring absolute inset-0 rounded-full"
                    style={{ backgroundColor: plant.color }}
                  />
                )}
                <span
                  className="relative size-1.5 rounded-full"
                  style={{ backgroundColor: active ? plant.color : "#475569" }}
                />
              </span>
              {plant.name}
            </div>
          );
        })}
      </div>

      {/* Layered silk kinetic wave ribbons */}
      <div className="relative my-auto h-28 w-full overflow-hidden">
        <div className="kr-wave-3 absolute inset-y-0 left-0 flex w-[200%] opacity-35">
          {[0, 1].map((copy) => (
            <svg
              key={copy}
              viewBox="0 0 360 110"
              className="h-full w-1/2"
              preserveAspectRatio="none"
            >
              <path
                d="M0 58 C 60 22, 120 94, 180 58 C 240 22, 300 94, 360 58"
                fill="none"
                stroke="#A78BFA"
                strokeWidth="2.5"
              />
            </svg>
          ))}
        </div>

        <div className="kr-wave-2 absolute inset-y-0 left-0 flex w-[200%] opacity-60">
          {[0, 1].map((copy) => (
            <svg
              key={copy}
              viewBox="0 0 360 110"
              className="h-full w-1/2"
              preserveAspectRatio="none"
            >
              <path
                d="M0 54 C 60 88, 120 18, 180 54 C 240 88, 300 18, 360 54"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="3"
              />
            </svg>
          ))}
        </div>

        <div className="kr-wave-1 absolute inset-y-0 left-0 flex w-[200%]">
          {[0, 1].map((copy) => (
            <svg
              key={copy}
              viewBox="0 0 360 110"
              className="h-full w-1/2"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id={`kr-main-${runId}-${copy}`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FB7185" />
                  <stop offset="50%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#34D399" />
                </linearGradient>
              </defs>
              <path
                d="M0 56 C 45 26, 90 26, 135 56 C 180 86, 225 86, 270 56 C 315 26, 338 41, 360 56"
                fill="none"
                stroke={isComplete ? "#34D399" : `url(#kr-main-${runId}-${copy})`}
                strokeWidth="4"
                strokeLinecap="round"
                style={{
                  filter: isComplete
                    ? "drop-shadow(0 0 8px rgba(52,211,153,0.65))"
                    : "drop-shadow(0 0 8px rgba(56,189,248,0.55))",
                }}
              />
            </svg>
          ))}
        </div>

        {/* Center glowing progress pill over ribbons */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="rounded-full border border-white/15 bg-slate-950/75 px-3.5 py-1 text-[11px] font-semibold tracking-wide text-white shadow-lg backdrop-blur-md">
            {isComplete ? "Portal Progres Aktif" : `Live Stream • ${Math.round(ratio * 100)}%`}
          </div>
        </div>
      </div>

      {/* Bottom ambient reflection */}
      <div className="relative z-10 flex w-full items-center justify-between text-[10px] text-slate-400">
        <span>Real-Time Feed</span>
        <span className="font-mono text-slate-300">
          {isComplete ? "READY 200 OK" : "SYNCING..."}
        </span>
      </div>
    </div>
  );
}
