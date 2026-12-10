"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { AnimatePresence, motion } from "motion/react";
import { DashboardKineticBlueprint } from "@/components/loading-showcase/dashboard-loaders";
import { ProgressMilestonePipeline } from "@/components/loading-showcase/progress-loaders";
import type { LoadingPhase } from "@/components/loading-showcase/use-loading-progress";

export const DASHBOARD_INTRO_COOKIE = "ajm_dashboard_intro";
const PROGRESS_SEEN_KEY = "ajm:progress-intro:v2";

// Module-level one-shot guard: once the post-login intro has started in this JS session,
// it NEVER replays on menu transitions, soft refreshes, or remounts.
let dashboardIntroConsumed = false;

/**
 * Deletes the one-shot `ajm_dashboard_intro` cookie across host-only and all parent
 * domain scopes (e.g. `app.tatabersama.web.id` AND `tatabersama.web.id` with/without Secure),
 * matching `sessionCookieScope()` from `lib/supabase/cookie-options.ts`.
 */
export function clearDashboardIntroCookie() {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  const expired = "Thu, 01 Jan 1970 00:00:00 GMT";
  const baseVariants = [
    `${DASHBOARD_INTRO_COOKIE}=; path=/; max-age=0; expires=${expired}; SameSite=Lax`,
    `${DASHBOARD_INTRO_COOKIE}=; path=/; max-age=0; expires=${expired}; SameSite=Lax; Secure`,
  ];
  for (const cookieStr of baseVariants) {
    document.cookie = cookieStr;
  }

  const hostname = window.location.hostname.toLowerCase();
  if (!hostname || hostname === "localhost" || /^\d+\.\d+\.\d+\.\d+$/.test(hostname)) {
    return;
  }

  const parts = hostname.split(".");
  const domains = new Set<string>([hostname, `.${hostname}`]);
  for (let i = 1; i < parts.length - 1; i++) {
    const parent = parts.slice(i).join(".");
    domains.add(parent);
    domains.add(`.${parent}`);
  }
  // Explicitly include shared apex domain if hosted under tatabersama.web.id
  if (hostname === "tatabersama.web.id" || hostname.endsWith(".tatabersama.web.id")) {
    domains.add("tatabersama.web.id");
    domains.add(".tatabersama.web.id");
  }

  for (const domain of domains) {
    document.cookie = `${DASHBOARD_INTRO_COOKIE}=; path=/; domain=${domain}; max-age=0; expires=${expired}; SameSite=Lax`;
    document.cookie = `${DASHBOARD_INTRO_COOKIE}=; path=/; domain=${domain}; max-age=0; expires=${expired}; SameSite=Lax; Secure`;
  }
}

const DASHBOARD_PHASES: readonly LoadingPhase[] = [
  { until: 32, label: "Menghubungkan sesi admin..." },
  { until: 70, label: "Menyinkronkan data PO & KPI..." },
  { until: 99, label: "Menyiapkan ringkasan eksekutif..." },
  { until: 100, label: "Dashboard siap" },
];

const PROGRESS_PHASES: readonly LoadingPhase[] = [
  { until: 32, label: "Memuat daftar proyek aktif..." },
  { until: 70, label: "Menyinkronkan progres lapangan..." },
  { until: 99, label: "Memverifikasi status BAP & plant..." },
  { until: 100, label: "Portal Progres siap" },
];

// --- Progress first-visit one-shot store (plays once per browser tab session; skips on F5 / refresh) ---
let progressIntroEvaluated = false;
let progressIntroVisible = false;
const progressListeners = new Set<() => void>();

function notifyProgressListeners() {
  progressListeners.forEach((fn) => fn());
}

function subscribeProgressIntro(listener: () => void) {
  progressListeners.add(listener);
  return () => {
    progressListeners.delete(listener);
  };
}

function getProgressIntroSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  if (!progressIntroEvaluated) {
    progressIntroEvaluated = true;
    try {
      const alreadySeen = window.sessionStorage.getItem(PROGRESS_SEEN_KEY) === "1";
      if (!alreadySeen) {
        window.sessionStorage.setItem(PROGRESS_SEEN_KEY, "1");
        progressIntroVisible = true;
      } else {
        progressIntroVisible = false;
      }
    } catch {
      progressIntroVisible = false;
    }
  }
  return progressIntroVisible;
}

function getProgressServerSnapshot(): boolean {
  return false;
}

function dismissProgressIntro() {
  if (!progressIntroVisible) return;
  progressIntroVisible = false;
  notifyProgressListeners();
}

function IntroOverlayShell({
  variant,
  workspaceName,
  onDone,
}: {
  variant: "dashboard" | "progress";
  workspaceName?: string;
  onDone: () => void;
}) {
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  const [progress, setProgress] = useState<{ percent: number; ratio: number }>({
    percent: 1,
    ratio: 0.01,
  });

  useEffect(() => {
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const totalFillSec = calm ? 0.65 : 1.62;
    const holdMs = calm ? 80 : 90;
    const proxy = { value: 1 };
    let closeTimer: number | undefined;

    const tl = gsap.timeline({
      onUpdate: () => {
        const clamped = Math.min(100, Math.max(1, proxy.value));
        setProgress({
          percent: Math.round(clamped),
          ratio: clamped / 100,
        });
      },
      onComplete: () => {
        setProgress({ percent: 100, ratio: 1 });
        closeTimer = window.setTimeout(() => {
          onDoneRef.current();
        }, holdMs);
      },
    });

    tl.to(proxy, {
      value: 38,
      duration: totalFillSec * 0.27,
      ease: "power2.out",
    })
      .to(proxy, {
        value: 79,
        duration: totalFillSec * 0.39,
        ease: "sine.inOut",
      })
      .to(proxy, {
        value: 100,
        duration: totalFillSec * 0.34,
        ease: "power3.out",
      });

    return () => {
      tl.kill();
      if (closeTimer !== undefined) window.clearTimeout(closeTimer);
      document.documentElement.style.overflow = prevOverflow;
    };
  }, []);

  const phases = variant === "dashboard" ? DASHBOARD_PHASES : PROGRESS_PHASES;
  const phaseLabel =
    phases.find((p) => progress.percent <= p.until)?.label ??
    phases[phases.length - 1].label;
  const isComplete = progress.percent >= 100;

  const accentGradient =
    variant === "dashboard"
      ? "from-blue-600 via-[#C8102E] to-emerald-500"
      : "from-blue-500 via-amber-500 to-emerald-500";

  return (
    <motion.div
      key={variant}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.29, ease: [0.22, 1, 0.36, 1] }}
      role="status"
      aria-live="polite"
      aria-label={
        variant === "dashboard"
          ? "Memuat Dashboard Admin AJM"
          : "Memuat Portal Progres AJM"
      }
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background/98 px-4 py-8 backdrop-blur-xl"
    >
      <div className="flex w-full max-w-[380px] flex-col items-center">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-[11px] font-bold tracking-tight text-primary-foreground shadow-xs">
            AJM
          </span>
          <div className="grid leading-tight">
            <span className="text-sm font-bold tracking-tight text-foreground">
              {workspaceName || "AJM Monitoring"}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {variant === "dashboard" ? "Dashboard Admin" : "Portal Progres Publik"}
            </span>
          </div>
        </div>

        <div className="h-[248px] w-full overflow-hidden rounded-2xl border border-border/80 shadow-[0_18px_48px_rgba(15,23,42,0.12)] dark:shadow-[0_18px_48px_rgba(0,0,0,0.45)]">
          {variant === "dashboard" ? (
            <DashboardKineticBlueprint
              percent={progress.percent}
              ratio={progress.ratio}
              isComplete={isComplete}
              runId={1}
            />
          ) : (
            <ProgressMilestonePipeline
              percent={progress.percent}
              ratio={progress.ratio}
              isComplete={isComplete}
              runId={1}
            />
          )}
        </div>

        {/* Loading 1-100% progress below */}
        <div className="mt-5 w-full space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-xs font-medium text-muted-foreground">
              {phaseLabel}
            </span>
            <span
              className={`numeric text-lg font-bold tracking-tight transition-colors ${
                isComplete ? "text-paid" : "text-foreground"
              }`}
            >
              {progress.percent}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={100}
            aria-valuenow={progress.percent}
            className="h-2 w-full overflow-hidden rounded-full bg-secondary"
          >
            <div
              className={`h-full rounded-full bg-gradient-to-r ${accentGradient}`}
              style={{ width: `${Math.max(1, progress.ratio * 100)}%` }}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Post-login 2-second Dashboard Admin loading screen (Ide 2: Kinetic KPI Blueprint).
 * Only shown right after login; cookie is cleared across all domain scopes immediately
 * so menu transitions and refreshes never replay it.
 */
export function DashboardPostLoginIntro({
  initialShow,
  workspaceName,
  onComplete,
}: {
  initialShow: boolean;
  workspaceName?: string;
  onComplete?: () => void;
}) {
  const [visible, setVisible] = useState(() => {
    if (!initialShow || dashboardIntroConsumed) return false;
    dashboardIntroConsumed = true;
    clearDashboardIntroCookie();
    return true;
  });

  const handleDone = useCallback(() => {
    setVisible(false);
    clearDashboardIntroCookie();
    onComplete?.();
  }, [onComplete]);

  useEffect(() => {
    if (!initialShow) return;
    // Always ensure the one-shot post-login cookie is cleared across every domain scope
    clearDashboardIntroCookie();
  }, [initialShow]);

  return (
    <AnimatePresence>
      {visible && (
        <IntroOverlayShell
          variant="dashboard"
          workspaceName={workspaceName}
          onDone={handleDone}
        />
      )}
    </AnimatePresence>
  );
}

/**
 * First-open 2-second Progress Portal loading screen (Ide 1: Milestone Pipeline Flow).
 * Plays once per browser tab session; refreshing (F5) in the same tab never replays it.
 */
export function ProgressFirstVisitIntro({
  workspaceName,
}: {
  workspaceName?: string;
}) {
  const visible = useSyncExternalStore(
    subscribeProgressIntro,
    getProgressIntroSnapshot,
    getProgressServerSnapshot
  );

  return (
    <AnimatePresence>
      {visible && (
        <IntroOverlayShell
          variant="progress"
          workspaceName={workspaceName}
          onDone={dismissProgressIntro}
        />
      )}
    </AnimatePresence>
  );
}
