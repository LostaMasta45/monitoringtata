"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { motion } from "motion/react";
import { Check } from "lucide-react";

export interface LoaderStageProps {
  percent: number;
  ratio: number;
  isComplete: boolean;
  runId: number;
}

const TELEMETRY_BARS = [
  { label: "PO", color: "#3B82F6", targetScale: 0.72 },
  { label: "BAP", color: "#F59E0B", targetScale: 0.56 },
  { label: "INV", color: "#8B5CF6", targetScale: 0.84 },
  { label: "PAID", color: "#10B981", targetScale: 0.94 },
] as const;

/**
 * Dashboard Ide 1: Telemetry Pulse Matrix (GSAP Timeline)
 * Precision executive radar ring + 4 synchronized workflow telemetry pillars.
 */
export function DashboardTelemetryMatrix({
  ratio,
  isComplete,
  runId,
}: LoaderStageProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".tm-scan",
        { yPercent: -120, opacity: 0 },
        {
          yPercent: 220,
          opacity: 0.85,
          duration: 1.9,
          ease: "sine.inOut",
          repeat: -1,
        }
      );

      gsap.to(".tm-ring-spin", {
        rotation: 360,
        transformOrigin: "50% 50%",
        duration: 7.5,
        ease: "none",
        repeat: -1,
      });

      gsap.fromTo(
        ".tm-bar-fill",
        { scaleY: 0.22 },
        {
          scaleY: 0.95,
          duration: 0.65,
          ease: "sine.inOut",
          stagger: { each: 0.12, repeat: -1, yoyo: true },
        }
      );

      gsap.fromTo(
        ".tm-core",
        { scale: 0.88, opacity: 0.4 },
        { scale: 1, opacity: 1, duration: 0.55, ease: "back.out(1.8)" }
      );
    }, rootRef);

    return () => ctx.revert();
  }, [runId]);

  useEffect(() => {
    if (!isComplete || !rootRef.current) return;
    const ctx = gsap.context(() => {
      gsap.killTweensOf(".tm-bar-fill");
      TELEMETRY_BARS.forEach((bar, i) => {
        gsap.to(`.tm-bar-fill-${i}`, {
          scaleY: bar.targetScale,
          duration: 0.55,
          ease: "expo.out",
        });
      });
      gsap.fromTo(
        ".tm-burst",
        { scale: 0.82, opacity: 0.9 },
        { scale: 1.55, opacity: 0, duration: 0.85, ease: "power2.out" }
      );
    }, rootRef);

    return () => ctx.revert();
  }, [isComplete]);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div
      ref={rootRef}
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-xl bg-slate-950 px-5 py-6 text-white select-none"
    >
      {/* Ambient executive micro-grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(148,163,184,0.35) 1px, transparent 0)",
          backgroundSize: "18px 18px",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(200,16,46,0.22),transparent_62%)]"
      />

      {/* Smooth GSAP radar scan beam */}
      <div
        aria-hidden="true"
        className="tm-scan pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-rose-500/15 to-transparent"
      />

      <div className="relative flex items-center gap-7">
        {/* Calibrated radial core */}
        <div className="relative grid size-32 place-items-center">
          <div
            aria-hidden="true"
            className="tm-burst pointer-events-none absolute inset-3 rounded-full border border-emerald-400/70 opacity-0"
          />

          <svg viewBox="0 0 140 140" className="size-32">
            <defs>
              <linearGradient id={`tm-grad-${runId}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="55%" stopColor="#C8102E" />
                <stop offset="100%" stopColor="#3B82F6" />
              </linearGradient>
            </defs>
            {/* Outer dotted compass ring */}
            <circle
              cx="70"
              cy="70"
              r="64"
              fill="none"
              stroke="rgba(148,163,184,0.22)"
              strokeWidth="1.25"
              strokeDasharray="2 6"
              className="tm-ring-spin"
            />
            {/* Base track */}
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="5"
            />
            {/* Active sweep arc */}
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={isComplete ? "#10B981" : `url(#tm-grad-${runId})`}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 70 70)"
              style={{ transition: "stroke 280ms ease" }}
            />
          </svg>

          <div className="tm-core absolute flex flex-col items-center justify-center rounded-full bg-slate-900/90 p-3 shadow-[0_0_24px_rgba(200,16,46,0.32)] ring-1 ring-white/10">
            {isComplete ? (
              <Check className="size-5 text-emerald-400" strokeWidth={2.6} />
            ) : (
              <span className="text-xs font-bold tracking-[0.18em] text-white">AJM</span>
            )}
            <span className="mt-0.5 text-[9px] font-medium tracking-wider text-slate-400 uppercase">
              {isComplete ? "SYNC" : "CTRL"}
            </span>
          </div>
        </div>

        {/* 4 Telemetry Bars */}
        <div className="flex flex-col gap-2">
          <div className="flex items-end gap-2.5 h-20 px-2.5 pt-2 pb-1 rounded-lg bg-white/[0.03] ring-1 ring-white/10">
            {TELEMETRY_BARS.map((bar, i) => (
              <div key={bar.label} className="flex h-full flex-col items-center justify-end gap-1.5">
                <div className="relative h-14 w-3.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`tm-bar-fill tm-bar-fill-${i} absolute inset-x-0 bottom-0 h-full origin-bottom rounded-full`}
                    style={{
                      background: `linear-gradient(180deg, ${bar.color}, ${bar.color}88)`,
                      boxShadow: `0 0 12px ${bar.color}66`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1 text-center text-[9px] font-semibold tracking-wide text-slate-400">
            {TELEMETRY_BARS.map((b) => (
              <span key={b.label}>{b.label}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Dashboard Ide 2: Kinetic KPI Blueprint (Motion / Framer)
 * Self-assembling executive miniature dashboard with spring tiles & live SVG spline.
 */
export function DashboardKineticBlueprint({
  ratio,
  isComplete,
  runId,
}: LoaderStageProps) {
  const kpiCards = [
    { label: "PO Aktif", value: "48", accent: "#2563EB" },
    { label: "BAP Siap", value: "12", accent: "#D97706" },
    { label: "Terbayar", value: "92%", accent: "#059669" },
  ];

  return (
    <div
      key={runId}
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-slate-50 via-white to-slate-100 p-5 text-slate-900 dark:from-slate-950 dark:via-[#0F172A] dark:to-slate-900 dark:text-slate-100 select-none"
    >
      {/* Soft top-right ambient glow */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-12 size-44 rounded-full bg-rose-500/12 blur-2xl"
        animate={{ scale: [0.92, 1.12, 0.96], opacity: [0.45, 0.75, 0.5] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
      />

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 24 }}
        className="relative w-full max-w-[300px] rounded-xl border border-slate-200/80 bg-white/85 p-3.5 shadow-[0_12px_32px_rgba(15,23,42,0.08)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-[0_12px_32px_rgba(0,0,0,0.4)]"
      >
        {/* Mini topbar */}
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <motion.span
              className="grid size-6 place-items-center rounded-md bg-[#C8102E] text-[9px] font-bold text-white"
              animate={isComplete ? { scale: [1, 1.15, 1] } : { opacity: [0.85, 1, 0.85] }}
              transition={{ duration: isComplete ? 0.45 : 1.4, repeat: isComplete ? 0 : Infinity }}
            >
              AJM
            </motion.span>
            <div className="space-y-1">
              <div className="h-2 w-20 rounded-full bg-slate-800/80 dark:bg-slate-200/80" />
              <div className="h-1.5 w-12 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>
          </div>

          <motion.span
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{
              scale: isComplete ? 1 : 0.92,
              opacity: 1,
            }}
            transition={{ type: "spring", stiffness: 360, damping: 20 }}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              isComplete
                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                : "bg-blue-500/12 text-blue-600 dark:text-blue-400"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                isComplete ? "bg-emerald-500" : "bg-blue-500 animate-pulse"
              }`}
            />
            {isComplete ? "Siap" : "Sinkron"}
          </motion.span>
        </div>

        {/* 3 Spring-assembled KPI tiles */}
        <div className="mb-3 grid grid-cols-3 gap-2">
          {kpiCards.map((kpi, idx) => (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 14, scale: 0.88 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                type: "spring",
                stiffness: 280,
                damping: 22,
                delay: idx * 0.14,
              }}
              className="relative overflow-hidden rounded-lg border border-slate-200/80 bg-slate-50/90 p-2 dark:border-slate-800 dark:bg-slate-800/60"
            >
              <span
                className="mb-1 block h-1 w-6 rounded-full"
                style={{ backgroundColor: kpi.accent }}
              />
              <span className="block text-[9px] text-slate-500 dark:text-slate-400">
                {kpi.label}
              </span>
              <span className="numeric text-xs font-bold text-slate-900 dark:text-white">
                {ratio > (idx + 1) * 0.25 ? kpi.value : "—"}
              </span>
            </motion.div>
          ))}
        </div>

        {/* Live SVG Spline Chart */}
        <div className="relative h-16 w-full overflow-hidden rounded-lg border border-slate-200/70 bg-slate-50/70 px-2 pt-2 dark:border-slate-800 dark:bg-slate-950/60">
          <svg viewBox="0 0 240 56" className="h-full w-full overflow-visible">
            <defs>
              <linearGradient id={`kb-line-${runId}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="55%" stopColor="#C8102E" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
              <linearGradient id={`kb-area-${runId}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#C8102E" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#C8102E" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* Subtle horizontal guides */}
            <line x1="0" y1="16" x2="240" y2="16" stroke="currentColor" strokeOpacity="0.07" strokeDasharray="3 3" />
            <line x1="0" y1="36" x2="240" y2="36" stroke="currentColor" strokeOpacity="0.07" strokeDasharray="3 3" />

            <motion.path
              d="M 4 44 C 34 42, 46 22, 74 28 C 102 34, 118 14, 148 20 C 178 26, 200 10, 236 8 L 236 54 L 4 54 Z"
              fill={`url(#kb-area-${runId})`}
              initial={{ opacity: 0 }}
              animate={{ opacity: Math.min(1, ratio * 1.15) }}
              transition={{ duration: 0.2 }}
            />
            <motion.path
              d="M 4 44 C 34 42, 46 22, 74 28 C 102 34, 118 14, 148 20 C 178 26, 200 10, 236 8"
              fill="none"
              stroke={`url(#kb-line-${runId})`}
              strokeWidth="2.5"
              strokeLinecap="round"
              initial={{ pathLength: 0.02 }}
              animate={{ pathLength: ratio }}
              transition={{ duration: 0.12, ease: "linear" }}
            />
          </svg>
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Dashboard Ide 3: Orbital Command Core (GSAP)
 * Concentric gyroscopic multi-plant rings converging smoothly on completion.
 */
export function DashboardOrbitalCore({
  ratio,
  isComplete,
  runId,
}: LoaderStageProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(".oc-ring-1", {
        rotation: 360,
        transformOrigin: "50% 50%",
        duration: 4.2,
        ease: "none",
        repeat: -1,
      });
      gsap.to(".oc-ring-2", {
        rotation: -360,
        transformOrigin: "50% 50%",
        duration: 6.4,
        ease: "none",
        repeat: -1,
      });
      gsap.to(".oc-ring-3", {
        rotation: 360,
        transformOrigin: "50% 50%",
        duration: 9.2,
        ease: "none",
        repeat: -1,
      });
      gsap.fromTo(
        ".oc-aura",
        { scale: 0.85, opacity: 0.4 },
        {
          scale: 1.16,
          opacity: 0.85,
          duration: 1.4,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        }
      );
    }, rootRef);

    return () => ctx.revert();
  }, [runId]);

  useEffect(() => {
    if (!isComplete || !rootRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".oc-lock",
        { scale: 0.72, opacity: 0.9 },
        { scale: 1.48, opacity: 0, duration: 0.9, ease: "power3.out" }
      );
    }, rootRef);
    return () => ctx.revert();
  }, [isComplete]);

  const r = 68;
  const c = 2 * Math.PI * r;

  return (
    <div
      ref={rootRef}
      className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-[#090F1E] p-4 text-white select-none"
    >
      <div
        aria-hidden="true"
        className="oc-aura pointer-events-none absolute size-44 rounded-full bg-[radial-gradient(circle,rgba(200,16,46,0.34)_0%,rgba(37,99,235,0.16)_48%,transparent_72%)] blur-md"
      />
      <div
        aria-hidden="true"
        className="oc-lock pointer-events-none absolute size-36 rounded-full border-2 border-emerald-400/80 opacity-0"
      />

      <svg viewBox="0 0 180 180" className="relative size-44 overflow-visible">
        <defs>
          <linearGradient id={`oc-arc-${runId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F43F5E" />
            <stop offset="50%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>
        </defs>

        {/* Outer progress sweep */}
        <circle
          cx="90"
          cy="90"
          r={r}
          fill="none"
          stroke="rgba(148,163,184,0.16)"
          strokeWidth="2.5"
        />
        <circle
          cx="90"
          cy="90"
          r={r}
          fill="none"
          stroke={isComplete ? "#34D399" : `url(#oc-arc-${runId})`}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
          transform="rotate(-90 90 90)"
        />

        {/* Ring 3 — Plant satellite orbit */}
        <g className="oc-ring-3">
          <circle
            cx="90"
            cy="90"
            r="56"
            fill="none"
            stroke="rgba(96,165,250,0.3)"
            strokeWidth="1.2"
            strokeDasharray="10 8"
          />
          <circle cx="90" cy="34" r="3.6" fill="#60A5FA" />
          <circle cx="90" cy="146" r="3.2" fill="#34D399" />
        </g>

        {/* Ring 2 — Counter-rotating finance orbit */}
        <g className="oc-ring-2">
          <circle
            cx="90"
            cy="90"
            r="44"
            fill="none"
            stroke="rgba(251,113,133,0.45)"
            strokeWidth="1.6"
            strokeDasharray="24 14"
          />
          <circle cx="134" cy="90" r="3.5" fill="#FBBF24" />
        </g>

        {/* Ring 1 — Inner fast core */}
        <g className="oc-ring-1">
          <circle
            cx="90"
            cy="90"
            r="32"
            fill="none"
            stroke="rgba(167,139,250,0.55)"
            strokeWidth="1.5"
            strokeDasharray="16 12"
          />
          <circle cx="58" cy="90" r="2.8" fill="#A78BFA" />
        </g>

        {/* Central hexagonal monogram core */}
        <polygon
          points="90,66 111,78 111,102 90,114 69,102 69,78"
          fill="#111C33"
          stroke={isComplete ? "#34D399" : "#FB7185"}
          strokeWidth="1.8"
        />
        <text
          x="90"
          y="93"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="12"
          fontWeight="700"
          letterSpacing="1.6"
        >
          {isComplete ? "OK" : "AJM"}
        </text>
      </svg>
    </div>
  );
}
