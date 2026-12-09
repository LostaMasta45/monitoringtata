"use client";

import { useEffect, useState, type ComponentType } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowLeft,
  Check,
  LayoutDashboard,
  Maximize2,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/appearance";
import {
  DashboardKineticBlueprint,
  DashboardOrbitalCore,
  DashboardTelemetryMatrix,
  type LoaderStageProps,
} from "./dashboard-loaders";
import {
  ProgressKineticRibbon,
  ProgressLiquidGauge,
  ProgressMilestonePipeline,
} from "./progress-loaders";
import { useLoadingProgress, type LoadingPhase } from "./use-loading-progress";

type Category = "dashboard" | "progress";

interface LoaderIdea {
  id: string;
  category: Category;
  indexLabel: string;
  title: string;
  engine: "GSAP" | "Motion";
  installedLabel?: string;
  description: string;
  accentGradient: string;
  durationSec: number;
  phases: readonly LoadingPhase[];
  Component: ComponentType<LoaderStageProps>;
}

const DASHBOARD_PHASES: readonly LoadingPhase[] = [
  { until: 28, label: "Menghubungkan sesi & workspace..." },
  { until: 62, label: "Menyinkronkan data PO & keuangan..." },
  { until: 95, label: "Menyusun ringkasan eksekutif..." },
  { until: 100, label: "Dashboard siap ditampilkan" },
];

const PROGRESS_PHASES: readonly LoadingPhase[] = [
  { until: 28, label: "Memuat daftar proyek aktif..." },
  { until: 62, label: "Menghitung progres lapangan real-time..." },
  { until: 95, label: "Memverifikasi tahapan BAP & multi-plant..." },
  { until: 100, label: "Portal Progres siap ditampilkan" },
];

const LOADER_IDEAS: readonly LoaderIdea[] = [
  // === 3 Ide Page Dashboard ===
  {
    id: "dashboard-telemetry-matrix",
    category: "dashboard",
    indexLabel: "Ide 01",
    title: "Telemetry Pulse Matrix",
    engine: "GSAP",
    description:
      "Cincin radar terkalibrasi dengan 4 pilar status kerja (Berjalan, BAP, Invoice, Terbayar) yang terkunci halus di 100%.",
    accentGradient: "from-[#C8102E] via-blue-500 to-emerald-500",
    durationSec: 2.0,
    phases: DASHBOARD_PHASES,
    Component: DashboardTelemetryMatrix,
  },
  {
    id: "dashboard-kinetic-blueprint",
    category: "dashboard",
    indexLabel: "Ide 02",
    title: "Kinetic KPI Blueprint",
    engine: "Motion",
    installedLabel: "Aktif • 2 dtk",
    description:
      "Miniatur kartu KPI dashboard merakit diri dengan fisika pegas sambil menggambar kurva tren secara real-time.",
    accentGradient: "from-blue-600 via-[#C8102E] to-emerald-500",
    durationSec: 2.0,
    phases: DASHBOARD_PHASES,
    Component: DashboardKineticBlueprint,
  },
  {
    id: "dashboard-orbital-core",
    category: "dashboard",
    indexLabel: "Ide 03",
    title: "Orbital Command Core",
    engine: "GSAP",
    description:
      "Cincin giroskop konsentris berputar harmonis mengelilingi inti AJM, melambangkan sinkronisasi multi-plant.",
    accentGradient: "from-rose-500 via-sky-400 to-emerald-400",
    durationSec: 2.0,
    phases: DASHBOARD_PHASES,
    Component: DashboardOrbitalCore,
  },
  // === 3 Ide Page Progress ===
  {
    id: "progress-milestone-pipeline",
    category: "progress",
    indexLabel: "Ide 01",
    title: "Milestone Pipeline Flow",
    engine: "GSAP",
    installedLabel: "Aktif • 2 dtk",
    description:
      "Aliran energi menyusuri 4 tahapan proyek (PO → Progres → BAP → Selesai) dan menyalakan setiap simpul secara berurutan.",
    accentGradient: "from-blue-500 via-amber-500 to-emerald-500",
    durationSec: 2.0,
    phases: PROGRESS_PHASES,
    Component: ProgressMilestonePipeline,
  },
  {
    id: "progress-liquid-gauge",
    category: "progress",
    indexLabel: "Ide 02",
    title: "Liquid Precision Gauge",
    engine: "Motion",
    description:
      "Gelombang fluida ganda naik mulus di dalam lensa kaca buram mengikuti persentase progres hingga terisi penuh.",
    accentGradient: "from-sky-400 via-blue-600 to-emerald-500",
    durationSec: 2.0,
    phases: PROGRESS_PHASES,
    Component: ProgressLiquidGauge,
  },
  {
    id: "progress-kinetic-ribbon",
    category: "progress",
    indexLabel: "Ide 03",
    title: "Kinetic Ribbon & Plant Signal",
    engine: "GSAP",
    description:
      "Pita gelombang berlapis yang mengalir lembut disertai sinyal beacon multi-plant yang aktif bertahap.",
    accentGradient: "from-rose-400 via-sky-400 to-emerald-400",
    durationSec: 2.0,
    phases: PROGRESS_PHASES,
    Component: ProgressKineticRibbon,
  },
];

function LoaderCard({
  idea,
  globalSeed,
  onExpand,
}: {
  idea: LoaderIdea;
  globalSeed: number;
  onExpand: (idea: LoaderIdea) => void;
}) {
  const { percent, ratio, phaseLabel, isComplete, runId, replay } =
    useLoadingProgress(idea.phases, globalSeed, idea.durationSec);
  const StageComponent = idea.Component;

  return (
    <article
      className={`card-surface flex flex-col overflow-hidden p-4 sm:p-5 ${
        idea.installedLabel ? "ring-1 ring-paid/45" : ""
      }`}
    >
      {/* Card Header */}
      <div className="mb-3.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <Badge
              variant="outline"
              className="rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
            >
              {idea.indexLabel}
            </Badge>
            <Badge
              variant="secondary"
              className="rounded-md px-2 py-0.5 text-[10px] font-semibold text-foreground/80"
            >
              {idea.engine}
            </Badge>
            {idea.installedLabel && (
              <Badge
                variant="secondary"
                className="gap-1 rounded-md bg-paid-surface px-2 py-0.5 text-[10px] font-semibold text-paid"
              >
                <Check className="size-3" aria-hidden="true" />
                {idea.installedLabel}
              </Badge>
            )}
          </div>
          <h3 className="text-[15px] font-semibold tracking-tight text-foreground">
            {idea.title}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {idea.description}
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
          onClick={() => onExpand(idea)}
          aria-label={`Preview layar penuh ${idea.title}`}
          title="Preview Layar Penuh"
        >
          <Maximize2 className="size-4" />
        </Button>
      </div>

      {/* Motion Stage */}
      <div className="relative h-[236px] w-full overflow-hidden rounded-xl border border-border/70">
        <StageComponent
          percent={percent}
          ratio={ratio}
          isComplete={isComplete}
          runId={runId}
        />
      </div>

      {/* Loading 1-100% indicator below the motion */}
      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="truncate font-medium text-muted-foreground">
            {phaseLabel}
          </span>
          <span
            className={`numeric shrink-0 text-sm font-bold tracking-tight transition-colors ${
              isComplete ? "text-paid" : "text-foreground"
            }`}
          >
            {percent}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-label={`Progres memuat ${idea.title}`}
          aria-valuemin={1}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="relative h-2 w-full overflow-hidden rounded-full bg-secondary"
        >
          <div
            className={`h-full rounded-full bg-gradient-to-r ${idea.accentGradient} transition-[filter] duration-200`}
            style={{
              width: `${Math.max(1, ratio * 100)}%`,
              filter: isComplete ? "brightness(1.08)" : undefined,
            }}
          />
        </div>
      </div>

      {/* Button "Ulangi" directly below loading 1-100% */}
      <div className="mt-4">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={replay}
          className="h-9 w-full rounded-lg font-medium"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Ulangi
        </Button>
      </div>
    </article>
  );
}

function FullscreenPreviewModal({
  idea,
  onClose,
}: {
  idea: LoaderIdea;
  onClose: () => void;
}) {
  const { percent, ratio, phaseLabel, isComplete, runId, replay } =
    useLoadingProgress(idea.phases, 0, idea.durationSec);
  const StageComponent = idea.Component;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/95 p-4 backdrop-blur-xl sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview layar penuh ${idea.title}`}
    >
      <div className="absolute top-4 right-4 left-4 mx-auto flex max-w-4xl items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="rounded-md text-[11px]">
            {idea.category === "dashboard" ? "Page Dashboard" : "Page Progress"}
          </Badge>
          <Badge variant="secondary" className="rounded-md text-[11px]">
            {idea.engine}
          </Badge>
          <span className="hidden text-sm font-semibold text-foreground sm:inline">
            {idea.title}
          </span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClose}
          className="h-9 rounded-lg"
        >
          <X className="size-4" aria-hidden="true" />
          Tutup
        </Button>
      </div>

      <motion.div
        initial={{ scale: 0.94, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: 8 }}
        transition={{ type: "spring", stiffness: 280, damping: 24 }}
        className="flex w-full max-w-md flex-col items-center"
      >
        <div className="h-[290px] w-full overflow-hidden rounded-2xl border border-border/80 shadow-2xl">
          <StageComponent
            percent={percent}
            ratio={ratio}
            isComplete={isComplete}
            runId={runId}
          />
        </div>

        {/* Loading 1-100% below */}
        <div className="mt-6 w-full space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-medium text-muted-foreground">
              {phaseLabel}
            </span>
            <span
              className={`numeric text-2xl font-bold tracking-tight ${
                isComplete ? "text-paid" : "text-foreground"
              }`}
            >
              {percent}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-2.5 w-full overflow-hidden rounded-full bg-secondary"
          >
            <div
              className={`h-full rounded-full bg-gradient-to-r ${idea.accentGradient}`}
              style={{ width: `${Math.max(1, ratio * 100)}%` }}
            />
          </div>
        </div>

        {/* Button Ulangi below */}
        <div className="mt-5 flex w-full justify-center">
          <Button
            type="button"
            variant="default"
            size="lg"
            onClick={replay}
            className="h-10 min-w-[160px] rounded-xl font-semibold"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Ulangi
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function LoadingGallery() {
  const [filter, setFilter] = useState<"all" | Category>("all");
  const [globalSeed, setGlobalSeed] = useState(0);
  const [expanded, setExpanded] = useState<LoaderIdea | null>(null);

  const dashboardIdeas = LOADER_IDEAS.filter((i) => i.category === "dashboard");
  const progressIdeas = LOADER_IDEAS.filter((i) => i.category === "progress");

  const showDashboard = filter === "all" || filter === "dashboard";
  const showProgress = filter === "all" || filter === "progress";

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      {/* Top Header */}
      <header className="sticky top-0 z-20 border-b border-border/80 bg-card/85 backdrop-blur-lg pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2.5 font-semibold"
            >
              <span className="grid size-9 place-items-center rounded-lg bg-primary text-xs font-bold tracking-tight text-primary-foreground shadow-xs">
                AJM
              </span>
              <div className="grid leading-tight">
                <span className="text-sm font-bold tracking-tight">
                  Loading Motion Lab
                </span>
                <span className="text-[11px] font-normal text-muted-foreground">
                  Dashboard &amp; Portal Progres
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setGlobalSeed((s) => s + 1)}
              className="h-9 rounded-lg"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Ulangi Semua</span>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="h-9 rounded-lg"
            >
              <Link href="/">
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Beranda</span>
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-4 py-8 sm:px-6 sm:py-10">
        {/* Intro & Filter Bar */}
        <section className="flex flex-col justify-between gap-4 border-b border-border/70 pb-6 md:flex-row md:items-end">
          <div className="space-y-2">
            <Badge
              variant="outline"
              className="gap-1.5 rounded-full border-primary/25 bg-primary-surface px-3 py-1 text-xs font-medium text-primary"
            >
              <Sparkles className="size-3.5" aria-hidden="true" />
              GSAP &amp; Motion Showcase
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Pilihan Loading Motion Interaktif
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              3 konsep loading untuk <strong>Page Dashboard</strong> dan 3
              konsep untuk <strong>Page Progress</strong>. Setiap ide dilengkapi
              progres halus 1–100%, tombol <strong>Ulangi</strong>, serta mode
              preview layar penuh.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter kategori halaman"
            className="inline-flex w-fit items-center gap-1 rounded-xl border border-border/80 bg-card p-1 shadow-xs"
          >
            {(
              [
                { key: "all", label: "Semua (6)" },
                { key: "dashboard", label: "Dashboard (3)" },
                { key: "progress", label: "Progress (3)" },
              ] as const
            ).map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setFilter(tab.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 1: Page Dashboard (3 Ide) */}
        {showDashboard && (
          <section aria-labelledby="heading-dashboard" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-lg bg-primary-surface text-primary">
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="heading-dashboard" className="text-base font-bold">
                    Page Dashboard — 3 Ide Loading Motion
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Nuansa kontrol eksekutif PO, KPI keuangan, dan sinkronisasi
                    multi-plant.
                  </p>
                </div>
              </div>
              <Link
                href="/login"
                className="text-xs font-medium text-primary hover:underline"
              >
                Lihat Login Admin →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              {dashboardIdeas.map((idea) => (
                <LoaderCard
                  key={idea.id}
                  idea={idea}
                  globalSeed={globalSeed}
                  onExpand={setExpanded}
                />
              ))}
            </div>
          </section>
        )}

        {/* Section 2: Page Progress (3 Ide) */}
        {showProgress && (
          <section aria-labelledby="heading-progress" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-lg bg-running-surface text-running">
                  <Activity className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="heading-progress" className="text-base font-bold">
                    Page Progress — 3 Ide Loading Motion
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Nuansa pemantauan progres proyek publik secara real-time,
                    tahapan BAP, dan multi-plant.
                  </p>
                </div>
              </div>
              <Link
                href="/progress"
                className="text-xs font-medium text-running hover:underline"
              >
                Buka Portal Progres →
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              {progressIdeas.map((idea) => (
                <LoaderCard
                  key={idea.id}
                  idea={idea}
                  globalSeed={globalSeed}
                  onExpand={setExpanded}
                />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Fullscreen Preview Overlay */}
      <AnimatePresence>
        {expanded && (
          <FullscreenPreviewModal
            key={expanded.id}
            idea={expanded}
            onClose={() => setExpanded(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
