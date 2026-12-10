import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCheck,
  MapPin,
  TriangleAlert,
} from "lucide-react";
import {
  formatDate,
  stageLabels,
  stages,
  urlFilters,
  type Filters,
  type Plant,
  type ProjectList,
  type Search,
  type Stage,
} from "@/lib/domain";
import type { Dashboard } from "@/lib/project-queries";
import { V3ProgressListMobile } from "@/components/cobaadmin3/progress-list-mobile";
import { V3CapsuleChart } from "@/components/cobaadmin3/capsule-chart";
import { V3AnimatedArc, V3AnimatedBar, V3NumberCounter } from "@/components/cobaadmin3/motion-kit";
import {
  formatPct,
  fullRupiah,
  plantTag,
  stageMeasure,
} from "@/components/cobaadmin2/format";

const STAGE_BAR_COLORS: Record<Stage, string> = {
  berjalan: "#0E7C6B",
  bap: "#D97706",
  invoicing: "#2563EB",
  terbayar: "#059669",
};

export function V3ProgressMobileContent({
  basePath,
  raw,
  filters,
  dashboard,
  list,
  plants,
  years,
  showFinance,
  idPrefix = "m-",
}: {
  basePath: string;
  raw: Search;
  filters: Filters;
  dashboard: Dashboard;
  list: ProjectList;
  plants: Plant[];
  years: number[];
  showFinance: boolean;
  idPrefix?: string;
}) {
  const running = stageMeasure(dashboard, "berjalan");
  const paid = stageMeasure(dashboard, "terbayar");
  const alarmCount = dashboard.critical.count + dashboard.warning.count;
  const spotlight = list.rows.slice(0, 3);
  const progress = dashboard.runningAverage;
  const circumference = 2 * Math.PI * 73;

  const projectsAnchor = `${idPrefix}proyek`;
  const link = (patch: Record<string, string | null>) =>
    `${basePath}${urlFilters(raw, { ...patch, page: null })}#${projectsAnchor}`;
  const scopeLink = (patch: Record<string, string | null>) =>
    `${basePath}${urlFilters(raw, { ...patch, page: null })}`;
  const plantName = plants.find((p) => p.id === filters.plant)?.name ?? "Semua Lokasi";

  return (
    <>
      {/* #m-ringkasan — Curved Canopy + Connected Story Card */}
      <div id={`${idPrefix}ringkasan`} className="scroll-mt-16">
        <section className="v3-curved-header px-4 pt-2 pb-12">
          <h1
            className="text-[24px] leading-[1.14] font-bold tracking-[-0.03em]"
            style={{ color: "var(--v3-header-ink)" }}
          >
            Dari lapangan, terlihat jelas.
          </h1>
          <p
            className="mt-1 text-[12.5px] leading-relaxed"
            style={{ color: "var(--v3-header-muted)" }}
          >
            Perkembangan pekerjaan, target &amp; dokumen proyek.
          </p>
          <div className="mt-3">
            <span className="v3-header-chip v2-num inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium">
              {filters.year ? `Tahun ${filters.year}` : "Semua Tahun"} · {plantName} ({plants.length} Plant)
            </span>
          </div>
        </section>

        <div className="px-4">
          <section className="v3-hero-surface relative z-10 -mt-8 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-[0.1em] uppercase"
                  style={{
                    backgroundColor: "var(--v2-accent-soft)",
                    color: "var(--v2-accent-soft-txt)",
                  }}
                >
                  Progres Lapangan
                </span>
                <h2
                  className="mt-2 text-[17.5px] leading-[1.2] font-bold tracking-[-0.025em]"
                  style={{ color: "var(--v3-hero-ink)" }}
                >
                  Setiap pekerjaan punya progres.
                </h2>
                <p
                  className="mt-1 text-[11.5px] leading-relaxed"
                  style={{ color: "var(--v3-hero-muted)" }}
                >
                  {running.count
                    ? `Rata-rata dari ${running.count.toLocaleString("id-ID")} PO aktif pada cakupan ini.`
                    : `Belum ada PO berjalan di ${plantName}.`}
                </p>
              </div>

              <div
                className="relative grid size-26 shrink-0 place-items-center"
                style={{ color: "var(--v2-accent)" }}
              >
                <svg viewBox="0 0 180 180" className="size-26" fill="none" aria-hidden="true">
                  <circle cx="90" cy="90" r="73" stroke="currentColor" strokeOpacity="0.16" strokeWidth="10" />
                  <V3AnimatedArc
                    cx={90}
                    cy={90}
                    r={73}
                    circumference={circumference}
                    percent={progress ?? 0}
                    stroke="currentColor"
                    strokeWidth={10}
                    transform="rotate(-90 90 90)"
                  />
                </svg>
                <div className="absolute text-center">
                  <strong
                    className="v2-num block text-[22px] leading-none font-bold tracking-[-0.03em]"
                    style={{ color: "var(--v3-hero-ink)" }}
                  >
                    {progress === null ? "—" : <V3NumberCounter value={progress} initialText={`${progress}%`} suffix="%" />}
                  </strong>
                  <span
                    className="mt-1 block text-[8.5px] font-bold tracking-[0.1em] uppercase"
                    style={{ color: "var(--v3-hero-muted)" }}
                  >
                    Rata-rata
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-3 gap-2">
              <Link
                href={link({ status: null, alarm: null })}
                className="v3-hero-inner block px-2.5 py-2 text-center transition-transform active:scale-95"
              >
                <strong className="v2-num block text-[14px] leading-tight font-bold" style={{ color: "var(--v3-hero-ink)" }}>
                  {dashboard.total.count.toLocaleString("id-ID")} PO
                </strong>
                <span className="mt-0.5 block text-[10.5px] font-medium" style={{ color: "var(--v3-hero-muted)" }}>
                  Dipantau
                </span>
              </Link>
              <Link
                href={link({ status: null, alarm: "1" })}
                className="block rounded-[16px] px-2.5 py-2 text-center transition-transform active:scale-95"
                style={{ backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }}
              >
                <strong className="v2-num block text-[14px] leading-tight font-bold">
                  {alarmCount.toLocaleString("id-ID")} PO
                </strong>
                <span className="mt-0.5 block text-[10.5px] font-medium opacity-90">
                  Perhatian
                </span>
              </Link>
              <Link
                href={link({ status: "terbayar", alarm: null })}
                className="block rounded-[16px] px-2.5 py-2 text-center transition-transform active:scale-95"
                style={{ backgroundColor: "var(--v2-success-bg)", color: "var(--v2-success-txt)" }}
              >
                <strong className="v2-num block text-[14px] leading-tight font-bold">
                  {paid.count.toLocaleString("id-ID")} PO
                </strong>
                <span className="mt-0.5 block text-[10.5px] font-medium opacity-90">
                  Terbayar
                </span>
              </Link>
            </div>
          </section>
        </div>
      </div>

      {/* Main Mobile Stack */}
      <div className="mx-auto max-w-[1380px] space-y-5 px-4 pt-4 sm:px-6">
        {/* Compact Horizontal Scope Pills + Attention Banner */}
        <div className="space-y-3">
          <div className="v3-scroll-chips -mx-4 px-4">
            <Link
              href={scopeLink({ year: "all" })}
              className={
                !filters.year
                  ? "v2-dark-btn shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-semibold whitespace-nowrap"
                  : "v2-pill shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-medium whitespace-nowrap"
              }
              style={filters.year ? { color: "var(--v2-ink2)" } : undefined}
            >
              Semua Thn
            </Link>
            {years.slice(0, 3).map((yr) => {
              const activeYear = filters.year === yr;
              return (
                <Link
                  key={yr}
                  href={scopeLink({ year: activeYear ? "all" : String(yr) })}
                  className={
                    activeYear
                      ? "v2-dark-btn v2-num shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-semibold whitespace-nowrap"
                      : "v2-pill v2-num shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-medium whitespace-nowrap"
                  }
                  style={activeYear ? undefined : { color: "var(--v2-ink2)" }}
                >
                  {yr}
                </Link>
              );
            })}

            <span className="h-4 w-px shrink-0" style={{ backgroundColor: "var(--v2-divider)" }} aria-hidden="true" />

            <Link
              href={scopeLink({ plant: null })}
              className="shrink-0 rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold whitespace-nowrap transition-transform active:scale-95"
              style={
                !filters.plant
                  ? { backgroundColor: "var(--v2-accent)", color: "#FFFFFF" }
                  : { backgroundColor: "var(--v2-surface)", color: "var(--v2-ink2)", border: "1px solid var(--v2-border)" }
              }
            >
              Semua
            </Link>
            {plants.map((pl, idx) => {
              const activePlant = filters.plant === pl.id;
              return (
                <Link
                  key={pl.id}
                  href={scopeLink({ plant: activePlant ? null : pl.id })}
                  title={pl.name}
                  className="shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-semibold whitespace-nowrap transition-transform active:scale-95"
                  style={
                    activePlant
                      ? { backgroundColor: "var(--v2-accent)", color: "#FFFFFF" }
                      : { backgroundColor: "var(--v2-surface)", color: "var(--v2-ink2)", border: "1px solid var(--v2-border)" }
                  }
                >
                  {plantTag(pl.name, idx)}
                </Link>
              );
            })}
          </div>

          {showFinance && (
            <div className="v2-card flex items-center justify-between gap-2 px-4 py-2.5">
              <span className="text-[11.5px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                Total Nilai Cakupan
              </span>
              <strong className="v2-money v2-num text-[13.5px] font-bold" style={{ color: "var(--v2-ink)" }}>
                {fullRupiah(dashboard.total.value)}
              </strong>
            </div>
          )}

          <Link
            href={link({ alarm: dashboard.critical.count > 0 ? "critical" : "1", status: null })}
            className="flex items-center justify-between gap-3 rounded-[18px] border px-3.5 py-3 transition-transform active:scale-[0.99]"
            style={
              dashboard.critical.count > 0
                ? {
                    backgroundColor: "var(--v2-danger-bg)",
                    borderColor: "rgba(220, 38, 38, 0.25)",
                    color: "var(--v2-danger-txt)",
                  }
                : alarmCount > 0
                  ? {
                      backgroundColor: "var(--v2-warn-bg)",
                      borderColor: "rgba(217, 119, 6, 0.25)",
                      color: "var(--v2-warn-txt)",
                    }
                  : {
                      backgroundColor: "var(--v2-success-bg)",
                      borderColor: "rgba(5, 150, 105, 0.22)",
                      color: "var(--v2-success-txt)",
                    }
            }
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <strong className="block truncate text-[12.5px] font-bold">
                  {dashboard.critical.count > 0
                    ? `${dashboard.critical.count} PO melewati target BAP`
                    : alarmCount > 0
                      ? `${alarmCount} PO mendekati target BAP`
                      : "Semua jadwal sesuai target BAP"}
                </strong>
                <span className="block truncate text-[11px] opacity-90">
                  {alarmCount > 0
                    ? "Ketuk untuk melihat pekerjaan yang perlu ditindaklanjuti"
                    : "Progres lapangan terpantau dalam kondisi aman"}
                </span>
              </div>
            </div>
            <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>

        {/* Sebaran Tahap Proyek (2x2 Grid) */}
        <section aria-label="Sebaran tahap proyek ponsel" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-bold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
              Sebaran Tahap Proyek
            </h2>
            <span
              className="rounded-full px-2.5 py-1 text-[10.5px] font-semibold whitespace-nowrap"
              style={{ backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }}
            >
              {showFinance ? "Nilai Transparan" : "Nominal Rp Disembunyikan"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {stages.map((stage, index) => {
              const count = stageMeasure(dashboard, stage).count;
              const ratio = dashboard.total.count ? count / dashboard.total.count : 0;
              const barColor = STAGE_BAR_COLORS[stage];
              return (
                <Link
                  key={stage}
                  href={link({ status: stage, alarm: null })}
                  className="v2-card flex flex-col justify-between p-3.5 transition-transform active:scale-[0.98]"
                >
                  <span className="flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: "var(--v2-ink2)" }}>
                    <span className="v2-num text-[11px] font-bold" style={{ color: barColor }}>
                      0{index + 1}
                    </span>
                    <span className="truncate">{stageLabels[stage]}</span>
                  </span>
                  <strong className="v2-num mt-2 text-[22px] leading-none font-bold" style={{ color: "var(--v2-ink)" }}>
                    {count.toLocaleString("id-ID")}{" "}
                    <small className="text-xs font-semibold" style={{ color: "var(--v2-ink3)" }}>
                      PO
                    </small>
                  </strong>
                  <V3AnimatedBar
                    percent={Math.max(ratio > 0 ? 8 : 0, Math.round(ratio * 100))}
                    minVisiblePercent={ratio > 0 ? 8 : 0}
                    trackClassName="mt-2.5 h-1.5"
                    trackStyle={{ backgroundColor: "var(--v2-tile-deep)" }}
                    barStyle={{ backgroundColor: barColor }}
                  />
                </Link>
              );
            })}
          </div>
        </section>

        {/* Sorotan Proyek */}
        {spotlight.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-end justify-between gap-2">
              <h2 className="text-[16px] font-bold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
                Sorotan proyek
              </h2>
              <a
                href={`#${projectsAnchor}`}
                className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                style={{ color: "var(--v2-accent)" }}
              >
                Semua pekerjaan
                <ArrowRight className="size-3.5" />
              </a>
            </div>

            <div className="space-y-2">
              {spotlight.map((p, idx) => {
                const detail = `${basePath}/projects/${p.id}${urlFilters(raw)}`;
                return (
                  <Link
                    key={p.id}
                    href={detail}
                    className="v2-card flex items-center justify-between gap-3 p-3.5 transition-transform active:scale-[0.99]"
                  >
                    <span
                      className="grid size-9 shrink-0 place-items-center rounded-xl text-[11px] font-bold"
                      style={{
                        backgroundColor: "var(--v2-accent-soft)",
                        color: "var(--v2-accent-soft-txt)",
                      }}
                    >
                      {plantTag(p.plant_name, idx)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold" style={{ color: "var(--v2-ink)" }}>
                        {p.po_number} · {p.description}
                      </p>
                      <p className="v2-num mt-0.5 truncate text-[11.5px]" style={{ color: "var(--v2-ink3)" }}>
                        Progres {p.progress}% · Target BAP {formatDate(p.deadline_date)}
                      </p>
                    </div>
                    <ArrowUpRight className="size-4 shrink-0" style={{ color: "var(--v2-accent)" }} aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* #m-proyek — Daftar Pekerjaan Publik */}
        <section id={projectsAnchor} className="space-y-4 scroll-mt-20">
          <V3ProgressListMobile
            key={`mob-${filters.q}-${filters.plant}-${filters.year}-${filters.status}-${filters.alarm}`}
            list={list}
            dashboard={dashboard}
            base={basePath}
            raw={raw}
            filters={filters}
            showFinance={showFinance}
            anchorId={projectsAnchor}
          />
        </section>

        {/* #m-plant — Jangkauan Proyek (2x2 Plant Grid) + Optional Finance Trend */}
        <div className="space-y-5">
          <section id={`${idPrefix}plant`} className="space-y-3 scroll-mt-20">
            <h2 className="text-[16px] font-bold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
              Jangkauan Proyek ({dashboard.plants.length} Plant)
            </h2>

            <div className="grid grid-cols-2 gap-2.5">
              {dashboard.plants.map((plant) => (
                <Link
                  key={plant.id}
                  href={link({ plant: plant.id })}
                  className="v2-card flex items-center gap-2.5 p-3 transition-transform active:scale-[0.98]"
                >
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-xl"
                    style={{ backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }}
                  >
                    <MapPin className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-[12.5px] font-bold" style={{ color: "var(--v2-ink)" }}>
                      {plant.name}
                    </h3>
                    <span className="v2-num block truncate text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                      {plant.count.toLocaleString("id-ID")} PO
                      {showFinance ? ` · ${formatPct(plant.paid, plant.value, 0)}` : ""}
                    </span>
                  </div>
                </Link>
              ))}
              {!dashboard.plants.length && (
                <p className="v2-card col-span-2 py-8 text-center text-xs" style={{ color: "var(--v2-ink3)" }}>
                  Belum ada data lokasi pada cakupan ini.
                </p>
              )}
            </div>
          </section>

          {showFinance && (
            <section className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <div>
                  <span className="text-[10.5px] font-semibold tracking-[0.12em] uppercase" style={{ color: "var(--v2-accent)" }}>
                    Rekap Realisasi
                  </span>
                  <h2 className="mt-0.5 text-[18px] font-bold tracking-[-0.025em]" style={{ color: "var(--v2-ink)" }}>
                    Nilai yang terealisasi
                  </h2>
                </div>
                <CheckCheck className="size-5" style={{ color: "var(--v2-accent)" }} />
              </div>
              <V3CapsuleChart
                title="Invoice & pembayaran"
                subtitle={
                  filters.year
                    ? `Per bulan, tahun ${filters.year}. Nominal Rupiah penuh.`
                    : "Realisasi bulanan. Nominal Rupiah penuh."
                }
                legendTop="Invoice"
                legendBottom="Terbayar"
                months={dashboard.months}
              />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
