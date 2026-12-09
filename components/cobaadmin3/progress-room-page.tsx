import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCheck,
  MapPin,
  TriangleAlert,
} from "lucide-react";
import { publicWorkspace } from "@/lib/access";
import { readFilters, stageLabels, stages, urlFilters, formatDate, type Search } from "@/lib/domain";
import {
  getPublicDashboard,
  getPublicPlants,
  getPublicYears,
  listPublicProjects,
} from "@/lib/project-queries";
import { PublicProgressState } from "@/components/public-progress-state";
import { V3ProgressShell } from "@/components/cobaadmin3/progress-shell";
import { V2ScopePills } from "@/components/cobaadmin2/scope-pills";
import { V2CapsuleChart } from "@/components/cobaadmin2/capsule-chart";
import { V2PublicProjectsTable } from "@/components/cobaadmin2/public-projects-table";
import {
  fullRupiah,
  formatPct,
  projectStatusMeta,
  stageMeasure,
} from "@/components/cobaadmin2/format";

export async function V3ProgressRoomPage({
  searchParams,
  basePath = "/cobaadmin3/progress",
  loginPath = "/cobaadmin3/login",
}: {
  searchParams: Promise<Search>;
  basePath?: string;
  loginPath?: string;
}) {
  const input = await searchParams;
  const ctx = await publicWorkspace();
  if (ctx.status !== "OK") {
    return (
      <PublicProgressState
        status={ctx.status}
        workspaceName={ctx.status === "DISABLED" ? ctx.workspace.name : undefined}
      />
    );
  }

  const raw: Search = input.year ? input : { ...input, year: "all" };
  const filters = readFilters(raw);
  const [dashboard, list, plants, years] = await Promise.all([
    getPublicDashboard(ctx, { year: filters.year, plant: filters.plant }),
    listPublicProjects(ctx, { ...filters, archived: false }),
    getPublicPlants(ctx),
    getPublicYears(ctx),
  ]);

  const running = stageMeasure(dashboard, "berjalan");
  const paid = stageMeasure(dashboard, "terbayar");
  const showFinance = ctx.workspace.public_show_finance;
  const alarmCount = dashboard.critical.count + dashboard.warning.count;
  const spotlight = list.rows.slice(0, 3);
  const progress = dashboard.runningAverage;
  const circumference = 2 * Math.PI * 73;
  const link = (patch: Record<string, string | null>) =>
    basePath + urlFilters(raw, { ...patch, page: null }) + "#proyek";
  const plantName = plants.find((p) => p.id === filters.plant)?.name ?? "Semua lokasi";

  return (
    <V3ProgressShell
      homeHref={basePath}
      loginHref={loginPath}
      workspaceName={ctx.workspace.name}
      slug={ctx.workspace.slug}
      revision={ctx.workspace.revision}
    >
      {/* UNIFIED #ringkasan SECTION (Mobile Curved Obsidian + Desktop D3) */}
      <div id="ringkasan" className="scroll-mt-16">
        {/* MOBILE CURVED OBSIDIAN HERO (< md) — M4 Beranda */}
        <section className="v3-curved-header v3-blueprint-grid px-4 pt-3 pb-10 md:hidden">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-[0.12em] text-teal-200 uppercase">
              <span className="size-1.5 rounded-full bg-teal-300" />
              Portal Pemantauan Proyek
            </span>
            <span className="v2-num text-[11px] text-white/65">
              {filters.year ? `Thn ${filters.year}` : "Semua Thn"}
            </span>
          </div>

          <h1 className="mt-3 text-[25px] leading-[1.14] font-bold tracking-[-0.03em] text-white">
            Dari lapangan, terlihat jelas.
          </h1>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/75">
            Perkembangan pekerjaan, target, dan dokumen proyek dalam satu ruang transparan.
          </p>

          {/* Concentric Ring & Summary Card */}
          <div className="mt-5 flex items-center justify-between gap-4 rounded-[22px] border border-white/12 bg-white/[0.06] p-4 backdrop-blur-sm">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold tracking-wide text-teal-200 uppercase">
                Rata-rata Progres
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/75">
                {running.count
                  ? `${running.count.toLocaleString("id-ID")} PO berjalan di ${plantName}.`
                  : `Belum ada PO berjalan di ${plantName}.`}
              </p>
              <a
                href="#proyek"
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-300"
              >
                Jelajahi pekerjaan
                <ArrowDownRight className="size-4" />
              </a>
            </div>

            <div className="relative grid size-26 shrink-0 place-items-center text-teal-300">
              <svg viewBox="0 0 180 180" className="size-26" fill="none" aria-hidden="true">
                <circle cx="90" cy="90" r="73" stroke="currentColor" strokeOpacity="0.16" strokeWidth="9" />
                <circle
                  cx="90"
                  cy="90"
                  r="73"
                  stroke="currentColor"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * (1 - (progress ?? 0) / 100)}
                  transform="rotate(-90 90 90)"
                />
              </svg>
              <div className="absolute text-center">
                <strong className="v2-num block text-[22px] leading-none font-bold text-white">
                  {progress === null ? "—" : `${progress}%`}
                </strong>
                <span className="mt-0.5 block text-[8.5px] font-semibold tracking-wider text-white/60 uppercase">
                  Progres
                </span>
              </div>
            </div>
          </div>

          {/* 3 Stat Tiles */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Link
              href={link({ status: null, alarm: null })}
              className="rounded-[14px] border border-white/10 bg-white/[0.06] p-2.5 text-center"
            >
              <strong className="v2-num block text-[18px] font-bold text-white">
                {dashboard.total.count.toLocaleString("id-ID")}
              </strong>
              <span className="text-[10px] text-white/70">PO dipantau</span>
            </Link>
            <Link
              href={link({ status: null, alarm: "1" })}
              className="rounded-[14px] border border-white/10 bg-white/[0.06] p-2.5 text-center"
            >
              <strong className="v2-num block text-[18px] font-bold text-amber-300">
                {alarmCount.toLocaleString("id-ID")}
              </strong>
              <span className="text-[10px] text-white/70">Perhatian</span>
            </Link>
            <Link
              href={link({ status: "terbayar", alarm: null })}
              className="rounded-[14px] border border-white/10 bg-white/[0.06] p-2.5 text-center"
            >
              <strong className="v2-num block text-[18px] font-bold text-teal-300">
                {paid.count.toLocaleString("id-ID")}
              </strong>
              <span className="text-[10px] text-white/70">Terbayar</span>
            </Link>
          </div>
        </section>

        {/* DESKTOP INTRO + STORY + SCOPE (D3) */}
        <section className="mx-auto hidden max-w-[1380px] space-y-6 px-6 pt-8 md:block">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] uppercase"
                style={{ color: "var(--v2-accent)" }}
              >
                Portal Pemantauan Proyek
              </span>
              <h1
                className="mt-2 text-[38px] leading-[1.08] font-bold tracking-[-0.035em] lg:text-[44px]"
                style={{ color: "var(--v2-ink)" }}
              >
                Dari lapangan, terlihat jelas.
              </h1>
              <p className="mt-2.5 text-[14.5px] leading-relaxed" style={{ color: "var(--v2-ink3)" }}>
                Perkembangan pekerjaan, target, dan dokumen proyek. Semua dalam satu ruang yang transparan.
              </p>
            </div>

            <div className="v2-card flex items-center gap-4 px-5 py-3.5">
              <div>
                <span className="block text-[10px] font-semibold tracking-[0.12em] uppercase" style={{ color: "var(--v2-ink3)" }}>
                  Cakupan Saat Ini
                </span>
                <strong className="mt-0.5 block text-sm font-bold" style={{ color: "var(--v2-ink)" }}>
                  {filters.year ? `Tahun ${filters.year}` : "Seluruh tahun"}
                </strong>
                <span className="mt-0.5 inline-flex items-center gap-1 text-xs" style={{ color: "var(--v2-ink3)" }}>
                  <MapPin className="size-3.5" style={{ color: "var(--v2-accent)" }} />
                  {plantName}
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <section
              className="v3-blueprint-grid relative flex flex-col justify-between overflow-hidden rounded-[26px] p-7 text-white lg:col-span-8 lg:p-8"
              style={{
                background:
                  "radial-gradient(110% 90% at 88% 12%, rgba(20, 184, 166, 0.24) 0%, rgba(20, 184, 166, 0) 56%), linear-gradient(155deg, #11161C 0%, #16202B 56%, #0D1218 100%)",
              }}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tracking-[0.12em] uppercase">
                <span className="inline-flex items-center gap-2 text-teal-300">
                  <span className="size-2 rounded-full bg-teal-300" />
                  Progres Lapangan
                </span>
                <span className="text-white/45">AJM / OVERVIEW</span>
              </div>

              <div className="my-6 flex flex-wrap items-center justify-between gap-6">
                <div className="max-w-md">
                  <h2 className="text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-white lg:text-[32px]">
                    Setiap pekerjaan punya perkembangan.
                  </h2>
                  <p className="mt-2.5 text-[13.5px] leading-relaxed text-white/75">
                    {running.count
                      ? `Rata-rata progres dari ${running.count.toLocaleString("id-ID")} PO berjalan pada cakupan yang Anda pilih.`
                      : "Belum ada PO berjalan pada cakupan ini. Jelajahi daftar untuk melihat pekerjaan lainnya."}
                  </p>
                  <a
                    href="#proyek"
                    className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#11161C] transition-opacity hover:opacity-90"
                  >
                    Jelajahi pekerjaan
                    <ArrowDownRight className="size-4" />
                  </a>
                </div>

                <div className="relative grid size-44 shrink-0 place-items-center text-teal-300">
                  <svg viewBox="0 0 180 180" className="size-44" fill="none" aria-hidden="true">
                    <circle cx="90" cy="90" r="73" stroke="currentColor" strokeOpacity="0.14" strokeWidth="8" />
                    <circle
                      cx="90"
                      cy="90"
                      r="73"
                      stroke="currentColor"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={circumference * (1 - (progress ?? 0) / 100)}
                      transform="rotate(-90 90 90)"
                    />
                    <path d="M90 3V9M177 90H171M90 177V171M3 90H9" stroke="currentColor" strokeOpacity="0.35" />
                  </svg>
                  <div className="absolute text-center">
                    <strong className="v2-num block text-[38px] leading-none font-bold tracking-[-0.04em] text-white">
                      {progress === null ? "—" : (
                        <>
                          {progress}
                          <small className="text-[18px] font-semibold text-teal-300">%</small>
                        </>
                      )}
                    </strong>
                    <span className="mt-1.5 block text-[10px] font-semibold tracking-[0.12em] text-white/60 uppercase">
                      Rata-rata Progres
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
                <Link
                  href={link({ status: null, alarm: null })}
                  className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 transition-colors hover:bg-white/[0.09]"
                >
                  <strong className="v2-num block text-[24px] leading-none font-bold text-white">
                    {dashboard.total.count.toLocaleString("id-ID")}
                  </strong>
                  <span className="mt-1.5 block text-xs text-white/70">PO dipantau</span>
                </Link>
                <Link
                  href={link({ status: null, alarm: "1" })}
                  className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 transition-colors hover:bg-white/[0.09]"
                >
                  <strong className="v2-num block text-[24px] leading-none font-bold text-amber-300">
                    {alarmCount.toLocaleString("id-ID")}
                  </strong>
                  <span className="mt-1.5 block text-xs text-white/70">Perlu perhatian</span>
                </Link>
                <Link
                  href={link({ status: "terbayar", alarm: null })}
                  className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 transition-colors hover:bg-white/[0.09]"
                >
                  <strong className="v2-num block text-[24px] leading-none font-bold text-teal-300">
                    {paid.count.toLocaleString("id-ID")}
                  </strong>
                  <span className="mt-1.5 block text-xs text-white/70">Sudah terbayar</span>
                </Link>
              </div>
            </section>

            <aside className="v2-card flex flex-col justify-between gap-4 p-6 lg:col-span-4">
              <div>
                <span className="text-[10.5px] font-semibold tracking-[0.12em] uppercase" style={{ color: "var(--v2-accent)" }}>
                  Sesuai Kebutuhan Anda
                </span>
                <h2 className="mt-1 text-[20px] font-bold tracking-[-0.025em]" style={{ color: "var(--v2-ink)" }}>
                  Atur sudut pandang.
                </h2>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--v2-ink3)" }}>
                  Pilih tahun dan lokasi untuk melihat pekerjaan yang relevan.
                </p>

                <div className="mt-4">
                  <V2ScopePills
                    basePath={basePath}
                    raw={raw}
                    filters={filters}
                    plants={plants}
                    years={years}
                  />
                </div>
              </div>

              <div className="v2-tile p-4">
                <span className="block text-[11px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                  {showFinance ? "Nilai PO pada cakupan ini" : "PO pada cakupan ini"}
                </span>
                <strong
                  className="v2-money v2-num mt-1 block text-[20px] font-bold tracking-[-0.025em]"
                  style={{ color: "var(--v2-ink)" }}
                >
                  {showFinance
                    ? fullRupiah(dashboard.total.value)
                    : `${dashboard.total.count.toLocaleString("id-ID")} PO`}
                </strong>
                <small className="mt-0.5 block text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                  {showFinance ? "Nominal penuh dalam Rupiah" : "Informasi progres tersedia untuk publik"}
                </small>
              </div>

              <Link
                href={link({ alarm: "critical", status: null })}
                className="flex items-center justify-between gap-3 rounded-2xl p-3.5 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: dashboard.critical.count > 0 ? "var(--v2-warn-bg)" : "var(--v2-success-bg)",
                  color: dashboard.critical.count > 0 ? "var(--v2-warn-txt)" : "var(--v2-success-txt)",
                }}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <TriangleAlert className="size-4.5 shrink-0" />
                  <div className="min-w-0">
                    <strong className="block truncate text-xs font-semibold">
                      {dashboard.critical.count
                        ? `${dashboard.critical.count} PO melewati target`
                        : "Tidak ada PO melewati target"}
                    </strong>
                    <span className="block truncate text-[11px] opacity-85">
                      {dashboard.critical.count
                        ? "Lihat pekerjaan yang perlu ditindaklanjuti"
                        : "Tetap pantau jadwal penyelesaian"}
                    </span>
                  </div>
                </div>
                <ArrowUpRight className="size-4 shrink-0" />
              </Link>
            </aside>
          </div>
        </section>
      </div>

      {/* MAIN CONTENT CONTAINER */}
      <div className="mx-auto max-w-[1380px] space-y-8 px-4 pt-6 sm:px-6 md:pt-8">
        {/* MOBILE SCOPE CARD */}
        <section className="v2-card space-y-3.5 p-4 md:hidden">
          <div>
            <span className="text-[10px] font-semibold tracking-[0.12em] uppercase" style={{ color: "var(--v2-accent)" }}>
              Atur Sudut Pandang
            </span>
            <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
              Filter tahun &amp; lokasi plant
            </p>
          </div>
          <V2ScopePills
            basePath={basePath}
            raw={raw}
            filters={filters}
            plants={plants}
            years={years}
          />
          {showFinance && (
            <div className="v2-tile flex items-center justify-between gap-2 px-3.5 py-2.5">
              <span className="text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                Total Nilai Cakupan
              </span>
              <strong className="v2-money v2-num text-[13px] font-bold" style={{ color: "var(--v2-ink)" }}>
                {fullRupiah(dashboard.total.value)}
              </strong>
            </div>
          )}
        </section>

        {/* SEBARAN TAHAP (4 Stages) */}
        <section aria-label="Sebaran tahap PO" className="v2-card p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="text-[10.5px] font-semibold tracking-[0.12em] uppercase" style={{ color: "var(--v2-accent)" }}>
                Dari PO ke Penyelesaian
              </span>
              <h2 className="mt-0.5 text-[20px] font-bold tracking-[-0.025em]" style={{ color: "var(--v2-ink)" }}>
                Sebaran tahap
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stages.map((stage, index) => {
              const count = stageMeasure(dashboard, stage).count;
              const ratio = dashboard.total.count ? count / dashboard.total.count : 0;
              return (
                <Link
                  key={stage}
                  href={link({ status: stage, alarm: null })}
                  className="v2-tile v2-card-hover flex flex-col justify-between p-4"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold" style={{ color: "var(--v2-ink2)" }}>
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <span className="v2-num text-[11px]" style={{ color: "var(--v2-accent)" }}>
                        0{index + 1}
                      </span>
                      <span className="truncate">{stageLabels[stage]}</span>
                    </span>
                    <ArrowUpRight className="size-3.5 shrink-0" style={{ color: "var(--v2-ink4)" }} />
                  </div>
                  <strong className="v2-num mt-3 text-[26px] leading-none font-bold" style={{ color: "var(--v2-ink)" }}>
                    {count.toLocaleString("id-ID")}
                    <small className="ml-1 text-xs font-medium" style={{ color: "var(--v2-ink3)" }}>
                      PO
                    </small>
                  </strong>
                  <div
                    className="mt-3 h-1.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--v2-tile-deep)" }}
                  >
                    <div
                      className="v2-teal-grad h-full rounded-full"
                      style={{ width: `${Math.max(ratio > 0 ? 6 : 0, Math.round(ratio * 100))}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* SOROTAN PROYEK (3 Cards) */}
        {spotlight.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <span className="text-[10.5px] font-semibold tracking-[0.12em] uppercase" style={{ color: "var(--v2-accent)" }}>
                  Lebih Dekat Dengan Pekerjaan
                </span>
                <h2 className="mt-0.5 text-[20px] font-bold tracking-[-0.025em]" style={{ color: "var(--v2-ink)" }}>
                  Sorotan proyek
                </h2>
              </div>
              <a
                href="#proyek"
                className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                style={{ color: "var(--v2-accent)" }}
              >
                Semua pekerjaan
                <ArrowRight className="size-3.5" />
              </a>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {spotlight.map((p, index) => {
                const status = projectStatusMeta(p);
                const detail = `${basePath}/projects/${p.id}${urlFilters(raw)}`;
                return (
                  <Link
                    key={p.id}
                    href={detail}
                    className="v2-card v2-card-hover flex flex-col justify-between p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs" style={{ color: "var(--v2-ink3)" }}>
                        <span className="inline-flex min-w-0 items-center gap-1.5 font-medium">
                          <Building2 className="size-3.5 shrink-0" style={{ color: "var(--v2-accent)" }} />
                          <span className="truncate">{p.plant_name}</span>
                        </span>
                        <span className="v2-num shrink-0 font-bold" style={{ color: "var(--v2-ink4)" }}>
                          0{index + 1}
                        </span>
                      </div>
                      <p className="v2-num mt-2 text-xs font-semibold" style={{ color: "var(--v2-accent-soft-txt)" }}>
                        {p.po_number}
                      </p>
                      <h3 className="mt-1 line-clamp-2 text-[15px] leading-snug font-semibold" style={{ color: "var(--v2-ink)" }}>
                        {p.description}
                      </h3>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs">
                        <span style={{ color: "var(--v2-ink3)" }}>Progres pekerjaan</span>
                        <strong className="v2-num font-bold" style={{ color: "var(--v2-ink)" }}>
                          {p.progress}%
                        </strong>
                      </div>
                      <div
                        className="mt-1.5 h-2 w-full overflow-hidden rounded-full"
                        style={{ backgroundColor: "var(--v2-tile-deep)" }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${p.progress}%`, backgroundColor: status.barColor }}
                        />
                      </div>

                      <div
                        className="mt-4 flex items-center justify-between gap-2 border-t pt-3"
                        style={{ borderColor: "var(--v2-divider)" }}
                      >
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: status.textColor }}>
                            <span className="size-1.5 rounded-full" style={{ backgroundColor: status.dotColor }} />
                            {status.label}
                          </span>
                          <span className="v2-num mt-0.5 flex items-center gap-1 text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                            <CalendarDays className="size-3" />
                            {formatDate(p.deadline_date)}
                          </span>
                        </div>
                        <span
                          className="grid size-8 shrink-0 place-items-center rounded-full"
                          style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink)" }}
                        >
                          <ArrowUpRight className="size-4" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* DAFTAR PEKERJAAN PUBLIK */}
        <section id="proyek" className="space-y-4 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="text-[10.5px] font-semibold tracking-[0.12em] uppercase" style={{ color: "var(--v2-accent)" }}>
                Telusuri Dan Pantau
              </span>
              <h2 className="mt-0.5 text-[20px] font-bold tracking-[-0.025em]" style={{ color: "var(--v2-ink)" }}>
                Temukan pekerjaan Anda.
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
                Cari nomor PO, pilih tahap, lalu buka detail pekerjaan.
              </p>
            </div>
            <span
              className="v2-pill v2-num inline-flex h-8 items-center px-3.5 text-xs font-semibold"
              style={{ color: "var(--v2-ink)" }}
            >
              {list.totalCount.toLocaleString("id-ID")} PO ditemukan
            </span>
          </div>

          <V2PublicProjectsTable
            key={`${filters.q}-${filters.plant}-${filters.year}`}
            list={list}
            dashboard={dashboard}
            plants={plants}
            base={basePath}
            raw={raw}
            filters={filters}
            showFinance={showFinance}
          />
        </section>

        {/* JANGKAUAN PROYEK & TREN REALISASI */}
        <div className={`grid gap-5 ${showFinance ? "lg:grid-cols-12" : ""}`}>
          <section
            id="plant"
            className={`v2-card scroll-mt-20 p-5 sm:p-6 ${showFinance ? "lg:col-span-7" : ""}`}
          >
            <div className="mb-4 flex items-end justify-between gap-2">
              <div>
                <span className="text-[10.5px] font-semibold tracking-[0.12em] uppercase" style={{ color: "var(--v2-accent)" }}>
                  Di Mana Pekerjaan Berjalan
                </span>
                <h2 className="mt-0.5 text-[20px] font-bold tracking-[-0.025em]" style={{ color: "var(--v2-ink)" }}>
                  Jangkauan proyek
                </h2>
              </div>
              <span
                className="v2-num rounded-full px-3 py-1 text-xs font-semibold"
                style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink2)" }}
              >
                {dashboard.plants.length} lokasi
              </span>
            </div>

            <div className="space-y-2.5">
              {dashboard.plants.map((plant, index) => (
                <Link
                  key={plant.id}
                  href={link({ plant: plant.id })}
                  className="v2-tile v2-card-hover flex items-center justify-between gap-3 p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="v2-num text-xs font-bold" style={{ color: "var(--v2-ink4)" }}>
                      0{index + 1}
                    </span>
                    <span
                      className="grid size-9 shrink-0 place-items-center rounded-xl"
                      style={{ backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }}
                    >
                      <MapPin className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold" style={{ color: "var(--v2-ink)" }}>
                        {plant.name}
                      </h3>
                      <span className="v2-num block truncate text-xs" style={{ color: "var(--v2-ink3)" }}>
                        {plant.count.toLocaleString("id-ID")} PO
                        {showFinance ? ` · ${formatPct(plant.paid, plant.value, 0)} terbayar` : " dalam pemantauan"}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {showFinance && (
                      <strong className="v2-money v2-num hidden text-xs font-bold sm:block" style={{ color: "var(--v2-ink)" }}>
                        {fullRupiah(plant.value)}
                      </strong>
                    )}
                    <ArrowUpRight className="size-4" style={{ color: "var(--v2-ink3)" }} />
                  </div>
                </Link>
              ))}
              {!dashboard.plants.length && (
                <p className="v2-tile py-8 text-center text-xs" style={{ color: "var(--v2-ink3)" }}>
                  Belum ada data lokasi pada cakupan ini.
                </p>
              )}
            </div>
          </section>

          {showFinance && (
            <section className="space-y-3 lg:col-span-5">
              <div className="flex items-center justify-between px-1">
                <div>
                  <span className="text-[10.5px] font-semibold tracking-[0.12em] uppercase" style={{ color: "var(--v2-accent)" }}>
                    Rekap Realisasi
                  </span>
                  <h2 className="mt-0.5 text-[20px] font-bold tracking-[-0.025em]" style={{ color: "var(--v2-ink)" }}>
                    Nilai yang terealisasi
                  </h2>
                </div>
                <CheckCheck className="size-5" style={{ color: "var(--v2-accent)" }} />
              </div>
              <V2CapsuleChart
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
    </V3ProgressShell>
  );
}
