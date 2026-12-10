import { WorkspaceLink as Link } from "@/components/workspace-link";
import { CheckCircle2, FileCheck2, FileText, ReceiptText, Target, TriangleAlert } from "lucide-react";
import { pageMember } from "@/lib/access";
import { formatDate, readFilters, urlFilters, type Search } from "@/lib/domain";
import { getDashboard, getWorkspaceFilters, listProjects } from "@/lib/project-queries";
import { QuickProgress } from "@/components/quick-progress";
import { V2ScopePills } from "@/components/cobaadmin2/scope-pills";
import { V3AnimatedArc, V3AnimatedBar, V3NumberCounter } from "@/components/cobaadmin3/motion-kit";
import {
  formatPct,
  plantTag,
  projectStatusMeta,
  ratioNumber,
  stageMeasure,
} from "@/components/cobaadmin2/format";

export const metadata = { title: "Progres & Alarm" };

export default async function CobaAdmin3Operations({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const base = `/w/${workspace}`;
  const m = await pageMember(workspace, `${base}/operations${urlFilters(raw)}`);
  const f = readFilters(raw);
  const scope = {
    ...f,
    status: null,
    q: "",
    alarm: null,
    archived: false,
    view: "table",
    sort: "alarm",
    size: 50,
    page: 1,
  } as const;

  const [data, running, alarms, wsFilters] = await Promise.all([
    getDashboard(m, f),
    listProjects(m, { ...scope, status: "berjalan", alarm: f.alarm, page: f.page }),
    listProjects(m, { ...scope, alarm: "active" }),
    getWorkspaceFilters(m),
  ]);

  const qStr = urlFilters(raw);
  const runningTotal = stageMeasure(data, "berjalan").count;
  const doneTotal = Math.max(0, data.total.count - runningTotal);
  const safeCount = Math.max(0, runningTotal - data.critical.count - data.warning.count);
  const slaPct = runningTotal > 0 ? formatPct(safeCount, runningTotal) : "100%";
  const slaNum = runningTotal > 0 ? ratioNumber(safeCount, runningTotal) : 100;

  const docCount = (k: "po" | "bap" | "invoice" | "faktur") =>
    data.documents.find((d) => d.kind === k)?.uploaded ?? 0;
  const poDocs = docCount("po");
  const bapDocs = docCount("bap");
  const invDocs = docCount("invoice");
  const totalPo = Math.max(data.total.count, 1);

  const runningByPlant = new Map<string, { count: number; sum: number; crit: number; warn: number }>();
  for (const p of running.rows) {
    const cur = runningByPlant.get(p.plant_id) ?? { count: 0, sum: 0, crit: 0, warn: 0 };
    cur.count += 1;
    cur.sum += p.progress;
    if (p.alarm === "CRITICAL") cur.crit += 1;
    if (p.alarm === "WARNING") cur.warn += 1;
    runningByPlant.set(p.plant_id, cur);
  }

  const plantBars = [...data.plants]
    .map((pl) => {
      const r = runningByPlant.get(pl.id);
      const nonRunning = Math.max(0, pl.count - (r?.count ?? 0));
      const avg = pl.count > 0 ? Math.round(((r?.sum ?? 0) + nonRunning * 100) / pl.count) : 0;
      const color =
        (r?.crit ?? 0) > 0
          ? "var(--v2-danger)"
          : (r?.warn ?? 0) > 0
            ? "var(--v2-warn)"
            : "var(--v2-accent)";
      const meta =
        (r?.crit ?? 0) > 0
          ? `${pl.count} PO · ${r!.crit} terlambat SLA`
          : (r?.warn ?? 0) > 0
            ? `${pl.count} PO · ${r!.warn} mendekati H-7`
            : `${pl.count} PO · Sesuai jadwal`;
      return { id: pl.id, name: pl.name, pct: avg, meta, color };
    })
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 4);

  const monitorRows = running.rows.slice(0, 8);
  const arcCircumference = Math.PI * 52;

  return (
    <div className="lg:space-y-5">
      {/* MOBILE CURVED CANOPY SLA HEADER (< lg) — connects seamlessly to overlapping SLA card below */}
      <section className="v3-curved-header px-4 pt-1 pb-11 sm:px-5 lg:hidden">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1
              className="truncate text-[20px] leading-tight font-bold tracking-[-0.025em]"
              style={{ color: "var(--v3-header-ink)" }}
            >
              Progres &amp; Alarm SLA
            </h1>
            <p className="mt-0.5 truncate text-[12px]" style={{ color: "var(--v3-header-muted)" }}>
              {runningTotal} PO berjalan · {doneTotal} selesai
            </p>
          </div>
          <span
            className="v3-header-chip inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold"
          >
            <span
              className="size-1.5 rounded-full"
              style={{
                backgroundColor: data.critical.count > 0 ? "#FBBF24" : "#34D399",
              }}
            />
            {data.critical.count > 0 ? "Perlu Aksi" : "Sehat"}
          </span>
        </div>
      </section>

      {/* BODY WRAPPER */}
      <div className="space-y-4 px-4 sm:px-5 lg:space-y-5 lg:px-0">
        {/* MOBILE CONNECTED OVERLAPPING SLA CARD (< lg) */}
        <section className="v3-hero-surface relative z-10 -mt-7 p-4 sm:p-5 lg:hidden">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <span className="text-xs font-medium" style={{ color: "var(--v3-hero-muted)" }}>
                Kepatuhan Target SLA
              </span>
              <p className="v2-num mt-1 text-[30px] leading-none font-bold tracking-[-0.03em]" style={{ color: "var(--v3-hero-ink)" }}>
                <V3NumberCounter value={slaNum} initialText={slaPct} suffix="%" decimals={slaPct.includes(",") ? 1 : 0} />
              </p>
              <p className="mt-1 text-xs" style={{ color: "var(--v3-hero-muted)" }}>
                {safeCount} dari {runningTotal} PO tepat waktu
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Link
                  href={`${base}/operations${urlFilters(raw, { alarm: f.alarm === "CRITICAL" ? null : "critical" })}`}
                  className="v2-num rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                  style={{
                    backgroundColor: f.alarm === "CRITICAL" ? "var(--v2-danger)" : "var(--v2-danger-bg)",
                    color: f.alarm === "CRITICAL" ? "#FFFFFF" : "var(--v2-danger-txt)",
                  }}
                >
                  {data.critical.count} Lewat
                </Link>
                <Link
                  href={`${base}/operations${urlFilters(raw, { alarm: f.alarm === "WARNING" ? null : "warning" })}`}
                  className="v2-num rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                  style={{
                    backgroundColor: f.alarm === "WARNING" ? "var(--v2-warn)" : "var(--v2-warn-bg)",
                    color: f.alarm === "WARNING" ? "#FFFFFF" : "var(--v2-warn-txt)",
                  }}
                >
                  {data.warning.count} H-7
                </Link>
                <Link
                  href={`${base}/operations${urlFilters(raw, { alarm: null })}`}
                  className="v2-num rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                  style={{ backgroundColor: "var(--v2-success-bg)", color: "var(--v2-success-txt)" }}
                >
                  {safeCount} Aman
                </Link>
              </div>
            </div>

            <div className="relative flex size-24 shrink-0 items-center justify-center">
              <svg viewBox="0 0 120 74" className="h-[68px] w-[112px]" aria-hidden="true">
                <path
                  d="M 8 64 A 52 52 0 0 1 112 64"
                  fill="none"
                  stroke="var(--v2-tile-deep)"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <V3AnimatedArc
                  d="M 8 64 A 52 52 0 0 1 112 64"
                  circumference={arcCircumference}
                  percent={slaNum}
                  stroke="var(--v2-accent)"
                  strokeWidth={10}
                />
              </svg>
              <span className="v2-num absolute bottom-1 text-[13px] font-bold" style={{ color: "var(--v2-accent-soft-txt)" }}>
                <V3NumberCounter value={data.runningAverage ?? 0} initialText={`${data.runningAverage ?? 0}%`} suffix="%" delay={0.1} />
              </span>
            </div>
          </div>
        </section>

        <div className="space-y-3.5 lg:hidden">
          <V2ScopePills
            basePath={`${base}/operations`}
            raw={raw}
            filters={f}
            plants={wsFilters.plants}
            years={wsFilters.years}
            showStatus
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="v3-bento-emerald flex min-h-[112px] flex-col justify-between p-3.5">
              <div className="flex items-center justify-between">
                <span className="v3-bento-sub text-[11.5px] font-semibold">Dokumen PO</span>
                <span className="v3-bento-icon grid size-7 place-items-center rounded-full">
                  <FileText className="size-3.5" />
                </span>
              </div>
              <div>
                <p className="v2-num text-[22px] leading-none font-bold">
                  {poDocs}/{data.total.count}
                </p>
                <p className="v3-bento-sub v2-num mt-1 text-[10.5px] font-medium">
                  BAP {bapDocs} · INV {invDocs}
                </p>
              </div>
            </div>

            <Link
              href={`${base}/projects${urlFilters(raw, { alarm: "1" })}`}
              className="v3-bento-amber flex min-h-[112px] flex-col justify-between p-3.5 active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className="v3-bento-sub text-[11.5px] font-semibold">Alarm Aktif</span>
                <span className="v3-bento-icon grid size-7 place-items-center rounded-full">
                  <TriangleAlert className="size-3.5" />
                </span>
              </div>
              <div>
                <p className="v2-num text-[22px] leading-none font-bold">
                  <V3NumberCounter value={alarms.totalCount} initialText={`${alarms.totalCount} PO`} suffix=" PO" delay={0.08} />
                </p>
                <p className="v3-bento-sub mt-1 text-[10.5px] font-medium">Lihat semua →</p>
              </div>
            </Link>
          </div>
        </div>

        {/* DESKTOP HEADER ROW (>= lg) */}
        <div className="hidden flex-wrap items-end justify-between gap-4 lg:flex">
          <div className="min-w-0">
            <h1
              className="text-[25px] leading-tight font-semibold tracking-[-0.03em] sm:text-[28px]"
              style={{ color: "var(--v2-ink)" }}
            >
              Progres &amp; Alarm SLA
            </h1>
            <p className="mt-1 text-[13px] leading-relaxed" style={{ color: "var(--v2-ink3)" }}>
              Pantau antrean PO mendekati deadline, progres lapangan, dan kelengkapan dokumen.
            </p>
          </div>

          <V2ScopePills
            basePath={`${base}/operations`}
            raw={raw}
            filters={f}
            plants={wsFilters.plants}
            years={wsFilters.years}
            showStatus
          />
        </div>

        {/* Row 1: Shared 12-Column Grid */}
        <div className="grid min-w-0 gap-5 xl:grid-cols-12">
          <section className="v2-card hidden flex-col justify-between p-5 sm:p-6 lg:flex xl:col-span-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium whitespace-nowrap" style={{ color: "var(--v2-ink3)" }}>
                  Kepatuhan Target SLA
                </span>
                <span
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: data.critical.count > 0 ? "var(--v2-warn-bg)" : "var(--v2-success-bg)",
                    color: data.critical.count > 0 ? "var(--v2-warn-txt)" : "var(--v2-success-txt)",
                  }}
                >
                  <span
                    className="size-1.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: data.critical.count > 0 ? "var(--v2-warn)" : "var(--v2-success)",
                    }}
                  />
                  {data.critical.count > 0 ? "Perlu Aksi" : "Sehat"}
                </span>
              </div>

              <p
                className="v2-num mt-2 text-[32px] leading-tight font-bold tracking-[-0.03em] whitespace-nowrap"
                style={{ color: "var(--v2-ink)" }}
              >
                <V3NumberCounter value={slaNum} initialText={slaPct} suffix="%" decimals={slaPct.includes(",") ? 1 : 0} />
              </p>
              <p className="mt-1 text-xs" style={{ color: "var(--v2-ink3)" }}>
                {safeCount} dari {runningTotal} PO berjalan tepat waktu
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <a
                  href="#monitoring-progres"
                  className="v2-dark-btn inline-flex h-[40px] items-center justify-center whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-opacity hover:opacity-90"
                >
                  Update Progres
                </a>
                <Link
                  href={`${base}/projects${urlFilters(raw, { alarm: "1" })}`}
                  className="inline-flex h-[40px] items-center justify-center whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-opacity hover:opacity-85"
                  style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink)" }}
                >
                  Lihat Alarm
                </Link>
              </div>
            </div>

            <div className="v2-tile mt-5 p-3">
              <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
                <span className="text-xs font-semibold whitespace-nowrap" style={{ color: "var(--v2-ink)" }}>
                  Status Tenggat
                </span>
                <span className="v2-num text-[11px] whitespace-nowrap" style={{ color: "var(--v2-ink3)" }}>
                  {runningTotal} berjalan
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    lbl: "Terlambat",
                    num: `${data.critical.count} PO`,
                    sub: "Lewat target",
                    dot: "var(--v2-danger)",
                    txt: "var(--v2-danger-txt)",
                    href: `${base}/projects${urlFilters(raw, { alarm: "critical" })}`,
                  },
                  {
                    lbl: "H-7",
                    num: `${data.warning.count} PO`,
                    sub: "Pantau ketat",
                    dot: "var(--v2-warn)",
                    txt: "var(--v2-warn-txt)",
                    href: `${base}/projects${urlFilters(raw, { alarm: "warning" })}`,
                  },
                  {
                    lbl: "Aman",
                    num: `${safeCount} PO`,
                    sub: "Sesuai jadwal",
                    dot: "var(--v2-success)",
                    txt: "var(--v2-success-txt)",
                    href: `${base}/projects${urlFilters(raw, { status: "berjalan" })}`,
                  },
                ].map((st) => (
                  <Link
                    key={st.lbl}
                    href={st.href}
                    className="min-w-0 rounded-[12px] p-2.5 transition-transform hover:-translate-y-0.5"
                    style={{ backgroundColor: "var(--v2-surface)" }}
                  >
                    <div className="flex items-center gap-1.5 text-[10.5px] font-semibold" style={{ color: "var(--v2-ink2)" }}>
                      <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: st.dot }} />
                      <span className="truncate">{st.lbl}</span>
                    </div>
                    <p className="v2-num mt-1.5 text-[14.5px] font-bold whitespace-nowrap" style={{ color: "var(--v2-ink)" }}>
                      {st.num}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] font-medium" style={{ color: st.txt }}>
                      {st.sub}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <div className="hidden min-w-0 grid-cols-2 gap-4 lg:grid xl:col-span-4">
            <div className="v2-hero-card flex min-h-[164px] min-w-0 flex-col justify-between p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[12.5px] font-medium text-white/90">Rata-rata Progres</span>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/15">
                  <Target className="size-4 text-white" />
                </span>
              </div>
              <p className="v2-num my-2 text-[28px] leading-none font-bold whitespace-nowrap text-white sm:text-[30px]">
                {data.runningAverage === null ? "—" : (
                  <V3NumberCounter value={data.runningAverage} initialText={`${data.runningAverage}%`} suffix="%" delay={0.05} />
                )}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="v2-num shrink-0 whitespace-nowrap rounded-full bg-white/20 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                  {runningTotal} Aktif
                </span>
                <span className="v2-num whitespace-nowrap text-[10.5px] text-white/85">{doneTotal} Selesai</span>
              </div>
            </div>

            <div className="v2-card flex min-h-[164px] min-w-0 flex-col justify-between p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[12.5px] font-medium" style={{ color: "var(--v2-ink2)" }}>
                  Dokumen PO
                </span>
                <span className="grid size-8 shrink-0 place-items-center rounded-full" style={{ backgroundColor: "var(--v2-tile)" }}>
                  <CheckCircle2 className="size-4" style={{ color: "var(--v2-success)" }} />
                </span>
              </div>
              <p className="v2-num my-2 text-[25px] leading-none font-bold whitespace-nowrap sm:text-[27px]" style={{ color: "var(--v2-ink)" }}>
                {poDocs} / {data.total.count}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="v2-num shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                  style={{ backgroundColor: "var(--v2-success-bg)", color: "var(--v2-success-txt)" }}
                >
                  {formatPct(poDocs, totalPo, 0)}
                </span>
                <span className="whitespace-nowrap text-[10.5px]" style={{ color: "var(--v2-ink3)" }}>
                  Terunggah
                </span>
              </div>
            </div>

            <div className="v2-card flex min-h-[164px] min-w-0 flex-col justify-between p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[12.5px] font-medium" style={{ color: "var(--v2-ink2)" }}>
                  Dokumen BAP
                </span>
                <span className="grid size-8 shrink-0 place-items-center rounded-full" style={{ backgroundColor: "var(--v2-tile)" }}>
                  <FileText className="size-4" style={{ color: "var(--v2-accent)" }} />
                </span>
              </div>
              <p className="v2-num my-2 text-[25px] leading-none font-bold whitespace-nowrap sm:text-[27px]" style={{ color: "var(--v2-ink)" }}>
                {bapDocs} / {data.total.count}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="v2-num shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                  style={{ backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }}
                >
                  {formatPct(bapDocs, totalPo, 0)}
                </span>
                <span className="v2-num whitespace-nowrap text-[10.5px]" style={{ color: "var(--v2-ink3)" }}>
                  {Math.max(0, data.total.count - bapDocs)} antre
                </span>
              </div>
            </div>

            <div className="v2-card flex min-h-[164px] min-w-0 flex-col justify-between p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[12.5px] font-medium" style={{ color: "var(--v2-ink2)" }}>
                  Dokumen Invoice
                </span>
                <span className="grid size-8 shrink-0 place-items-center rounded-full" style={{ backgroundColor: "var(--v2-tile)" }}>
                  <ReceiptText className="size-4" style={{ color: "var(--v2-warn)" }} />
                </span>
              </div>
              <p className="v2-num my-2 text-[25px] leading-none font-bold whitespace-nowrap sm:text-[27px]" style={{ color: "var(--v2-ink)" }}>
                {invDocs} / {data.total.count}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="v2-num shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                  style={{ backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }}
                >
                  {formatPct(invDocs, totalPo, 0)}
                </span>
                <span className="v2-num whitespace-nowrap text-[10.5px]" style={{ color: "var(--v2-ink3)" }}>
                  {Math.max(0, data.total.count - invDocs)} tertunda
                </span>
              </div>
            </div>
          </div>

          <section className="v2-card flex flex-col p-5 sm:p-6 xl:col-span-4">
            <div>
              <h2 className="text-[16px] leading-snug font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
                Progres Lapangan per Plant
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
                Rata-rata capaian fisik lintas {data.plants.length} lokasi
              </p>
            </div>

            <div className="mt-5 flex flex-1 flex-col justify-between gap-4">
              {plantBars.map((pl, idx) => (
                <Link
                  key={pl.id}
                  href={`${base}/projects${urlFilters(raw, { plant: pl.id })}`}
                  className="group block min-w-0"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className="truncate text-[13px] font-semibold group-hover:underline"
                      style={{ color: "var(--v2-ink)" }}
                    >
                      {pl.name}
                    </span>
                    <span className="v2-num shrink-0 text-[13.5px] font-bold whitespace-nowrap" style={{ color: "var(--v2-ink)" }}>
                      <V3NumberCounter value={pl.pct} initialText={`${pl.pct}%`} suffix="%" delay={idx * 0.06} />
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                    {pl.meta}
                  </p>
                  <V3AnimatedBar
                    percent={pl.pct}
                    delay={idx * 0.07}
                    trackClassName="mt-2 h-2"
                    trackStyle={{ backgroundColor: "var(--v2-tile-deep)" }}
                    barStyle={{ backgroundColor: pl.color }}
                  />
                </Link>
              ))}
              {plantBars.length === 0 && (
                <p className="py-8 text-center text-xs" style={{ color: "var(--v2-ink3)" }}>
                  Belum ada data plant aktif.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Row 2: Shared 12-Column Grid (4 + 8) */}
        <div className="grid min-w-0 gap-5 xl:grid-cols-12">
          <section className="v2-card flex flex-col p-5 sm:p-6 xl:col-span-4">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="truncate text-[16px] font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
                Antrean Alarm Prioritas
              </h2>
              <span
                className="v2-num shrink-0 whitespace-nowrap rounded-full px-3 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: alarms.totalCount > 0 ? "var(--v2-danger-bg)" : "var(--v2-success-bg)",
                  color: alarms.totalCount > 0 ? "var(--v2-danger-txt)" : "var(--v2-success-txt)",
                }}
              >
                {alarms.totalCount} PO
              </span>
            </div>

            {alarms.rows.length === 0 ? (
              <div
                className="v2-tile flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center"
                style={{ color: "var(--v2-success-txt)" }}
              >
                <FileCheck2 className="size-6" />
                <p className="text-xs font-semibold">Semua jadwal aman, tidak ada alarm aktif.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {alarms.rows.slice(0, 4).map((p) => {
                  const st = projectStatusMeta(p);
                  return (
                    <Link
                      key={p.id}
                      href={`${base}/projects/${p.id}${qStr}`}
                      className="v2-tile v2-card-hover block p-4 transition-transform active:scale-[0.99]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold" style={{ color: "var(--v2-ink)" }}>
                          <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: st.dotColor }} />
                          <span className="truncate">{p.po_number}</span>
                        </span>
                        <span
                          className="v2-num shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                          style={{ backgroundColor: st.bgColor, color: st.textColor }}
                        >
                          {st.deadlineText ?? formatDate(p.deadline_date)}
                        </span>
                      </div>
                      <p className="mt-1.5 truncate text-[13px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                        {p.description}
                      </p>
                      <p className="mt-0.5 truncate text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                        {p.plant_name} · Progres {p.progress}%
                      </p>
                      <div className="mt-3 flex items-center gap-3">
                        <V3AnimatedBar
                          percent={ratioNumber(p.progress, 100)}
                          minVisiblePercent={2}
                          trackClassName="h-1.5 flex-1"
                          trackStyle={{ backgroundColor: "var(--v2-tile-deep)" }}
                          barStyle={{ backgroundColor: st.barColor }}
                        />
                        <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold" style={{ color: "var(--v2-accent)" }}>
                          Tindak lanjuti
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section id="monitoring-progres" className="v2-card overflow-hidden p-5 sm:p-6 xl:col-span-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[16px] font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
                  Monitoring Progres &amp; Dokumen
                </h2>
                <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
                  Perbarui progres fisik langsung dari daftar PO berjalan ({running.totalCount} PO)
                </p>
              </div>
              <Link
                href={`${base}/projects${urlFilters(raw, { status: "berjalan" })}`}
                className="shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-85"
                style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink)" }}
              >
                Lihat Semua →
              </Link>
            </div>

            <div className="space-y-3 md:hidden">
              {monitorRows.length === 0 ? (
                <div className="v2-tile py-10 text-center text-xs" style={{ color: "var(--v2-ink3)" }}>
                  Tidak ada proyek berjalan pada cakupan ini.
                </div>
              ) : (
                monitorRows.map((p, idx) => {
                  const st = projectStatusMeta(p);
                  const detailHref = `${base}/projects/${p.id}${qStr}`;
                  return (
                    <div key={p.id} className="v2-tile p-3.5">
                      <Link href={detailHref} className="block transition-transform active:scale-[0.99]">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="inline-flex h-6 min-w-7 shrink-0 items-center justify-center whitespace-nowrap rounded-[7px] px-1.5 text-[10.5px] font-semibold"
                              style={{
                                backgroundColor: "var(--v2-accent-soft)",
                                color: "var(--v2-accent-soft-txt)",
                              }}
                            >
                              {plantTag(p.plant_name, idx)}
                            </span>
                            <span className="truncate text-[12.5px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                              {p.po_number}
                            </span>
                          </div>
                          <span
                            className="v2-num shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                            style={{
                              backgroundColor: st.isDangerDate ? "var(--v2-danger-bg)" : "var(--v2-surface)",
                              color: st.isDangerDate ? "var(--v2-danger-txt)" : "var(--v2-ink3)",
                            }}
                          >
                            {st.deadlineText ?? formatDate(p.deadline_date)}
                          </span>
                        </div>

                        <p className="mt-2 line-clamp-2 text-[13px] leading-snug font-semibold" style={{ color: "var(--v2-ink)" }}>
                          {p.description}
                        </p>

                        <div className="mt-2.5 flex items-center gap-2.5">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: "var(--v2-tile-deep)" }}>
                            <div className="h-full rounded-full" style={{ width: `${p.progress}%`, backgroundColor: st.barColor }} />
                          </div>
                          <span className="v2-num text-[11.5px] font-bold whitespace-nowrap" style={{ color: "var(--v2-ink)" }}>
                            {p.progress}%
                          </span>
                          <span className="v2-num text-[11px] whitespace-nowrap" style={{ color: "var(--v2-ink3)" }}>
                            · {p.documents.length}/4 berkas
                          </span>
                        </div>
                      </Link>

                      <div
                        className="mt-3 flex items-center justify-between gap-2 border-t pt-2.5"
                        style={{ borderColor: "var(--v2-divider)" }}
                      >
                        <span className="truncate text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                          {p.plant_name}
                        </span>
                        {m.admin ? (
                          <QuickProgress slug={workspace} project={p} />
                        ) : (
                          <Link
                            href={detailHref}
                            className="whitespace-nowrap text-xs font-semibold"
                            style={{ color: "var(--v2-accent)" }}
                          >
                            Detail →
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <div className="min-w-[760px]">
                <div
                  className="grid grid-cols-[120px_minmax(0,1.4fr)_136px_94px_104px_164px] items-center gap-4 rounded-[12px] px-3.5 py-2.5 text-[11.5px] font-medium whitespace-nowrap"
                  style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink3)" }}
                >
                  <span>Nomor PO</span>
                  <span>Pekerjaan</span>
                  <span>Progres</span>
                  <span>Dokumen</span>
                  <span>Target</span>
                  <span className="text-right">Aksi Cepat</span>
                </div>

                {monitorRows.length === 0 ? (
                  <div className="py-10 text-center text-xs" style={{ color: "var(--v2-ink3)" }}>
                    Tidak ada proyek berjalan pada cakupan ini.
                  </div>
                ) : (
                  <div className="mt-1.5 divide-y" style={{ borderColor: "var(--v2-divider)" }}>
                    {monitorRows.map((p, idx) => {
                      const st = projectStatusMeta(p);
                      const detailHref = `${base}/projects/${p.id}${qStr}`;
                      return (
                        <div
                          key={p.id}
                          className="grid grid-cols-[120px_minmax(0,1.4fr)_136px_94px_104px_164px] items-center gap-4 px-3.5 py-3.5"
                        >
                          <Link
                            href={detailHref}
                            className="truncate whitespace-nowrap text-[12.5px] font-semibold hover:underline"
                            style={{ color: "var(--v2-ink)" }}
                          >
                            {p.po_number}
                          </Link>

                          <Link href={detailHref} className="flex min-w-0 items-center gap-2">
                            <span
                              className="inline-flex h-6 min-w-7 shrink-0 items-center justify-center whitespace-nowrap rounded-[7px] px-1.5 text-[10.5px] font-semibold"
                              style={{
                                backgroundColor: "var(--v2-accent-soft)",
                                color: "var(--v2-accent-soft-txt)",
                              }}
                            >
                              {plantTag(p.plant_name, idx)}
                            </span>
                            <span className="truncate text-[12.5px] font-medium" style={{ color: "var(--v2-ink)" }}>
                              {p.description}
                            </span>
                          </Link>

                          <div className="flex items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: "var(--v2-tile-deep)" }}>
                              <div className="h-full rounded-full" style={{ width: `${p.progress}%`, backgroundColor: st.barColor }} />
                            </div>
                            <span className="v2-num w-9 text-right text-[11.5px] font-semibold whitespace-nowrap" style={{ color: "var(--v2-ink2)" }}>
                              {p.progress}%
                            </span>
                          </div>

                          <span className="v2-num whitespace-nowrap text-[11.5px] font-medium" style={{ color: "var(--v2-ink2)" }}>
                            {p.documents.length}/4 berkas
                          </span>

                          <span
                            className="v2-num whitespace-nowrap text-xs"
                            style={{
                              color: st.isDangerDate ? "var(--v2-danger-txt)" : "var(--v2-ink3)",
                              fontWeight: st.isDangerDate ? 600 : 400,
                            }}
                          >
                            {st.deadlineText ?? formatDate(p.deadline_date)}
                          </span>

                          <div className="flex justify-end">
                            {m.admin ? (
                              <QuickProgress slug={workspace} project={p} />
                            ) : (
                              <Link
                                href={detailHref}
                                className="whitespace-nowrap text-xs font-semibold hover:underline"
                                style={{ color: "var(--v2-accent)" }}
                              >
                                Detail →
                              </Link>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
