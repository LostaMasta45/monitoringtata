import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  MoreHorizontal,
  Plus,
  ReceiptText,
  Target,
  TriangleAlert,
} from "lucide-react";
import { pageMember } from "@/lib/access";
import { readFilters, rupiah, urlFilters, type Search } from "@/lib/domain";
import { getDashboard, getProfile, getWorkspaceFilters, listProjects } from "@/lib/project-queries";
import { V2CapsuleChart } from "@/components/cobaadmin2/capsule-chart";
import { V2OverviewTable } from "@/components/cobaadmin2/overview-table";
import { V2ScopePills } from "@/components/cobaadmin2/scope-pills";
import {
  compactRupiah,
  firstName,
  formatPct,
  greetingWib,
  plantTag,
  ratioNumber,
  stageMeasure,
} from "@/components/cobaadmin2/format";

export const metadata = { title: "Ringkasan" };

export default async function CobaAdmin2Overview({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const base = `/cobaadmin2/${workspace}`;
  const m = await pageMember(workspace, `${base}/overview${urlFilters(raw)}`);
  if (!m.admin) redirect(`${base}/portal${urlFilters({ year: raw.year, plant: raw.plant })}`);

  const f = readFilters(raw);
  const [data, recent, wsFilters, profile] = await Promise.all([
    getDashboard(m, f),
    listProjects(m, { ...f, sort: "po_date_desc", size: 25, page: 1, archived: false }),
    getWorkspaceFilters(m),
    getProfile(m),
  ]);

  const displayName = firstName(
    profile?.display_name?.trim() || (m.user.email ? m.user.email.split("@")[0] : "Admin"),
  );
  const qStr = urlFilters(raw);

  const running = stageMeasure(data, "berjalan");
  const invoicing = stageMeasure(data, "invoicing");
  const paid = stageMeasure(data, "terbayar");

  const billedBig = BigInt(invoicing.value) + BigInt(paid.value);
  const billedCount = invoicing.count + paid.count;
  const billedPct = ratioNumber(billedBig, data.total.value);
  const paidShareOfBilled = formatPct(paid.value, billedBig > 0n ? billedBig : data.total.value);
  const alarmTotal = data.critical.count + data.warning.count;

  const sortedPlants = [...data.plants].sort((a, b) => (BigInt(b.value) > BigInt(a.value) ? 1 : -1));
  const miniPlants = sortedPlants.slice(0, 3);
  const priorityPlants = sortedPlants.slice(0, 2);

  return (
    <div className="space-y-5">
      {/* Header Row — aligned flush with 12-col grid below */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1
            className="text-[25px] leading-tight font-semibold tracking-[-0.03em] sm:text-[28px]"
            style={{ color: "var(--v2-ink)" }}
          >
            {greetingWib()}, {displayName}
          </h1>
          <p className="mt-1 text-[13px] leading-relaxed" style={{ color: "var(--v2-ink3)" }}>
            Pantau seluruh PO aktif, progres lapangan, dan realisasi penagihan secara ringkas.
          </p>
        </div>

        <V2ScopePills
          basePath={`${base}/overview`}
          raw={raw}
          filters={f}
          plants={wsFilters.plants}
          years={wsFilters.years}
        />
      </div>

      {/* Row 1: Shared 12-Column Grid (4 + 4 + 4) */}
      <div className="grid min-w-0 gap-5 xl:grid-cols-12">
        {/* Card 1: Total Nilai PO + Plant Strip */}
        <section className="v2-card flex flex-col justify-between p-5 sm:p-6 xl:col-span-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium whitespace-nowrap" style={{ color: "var(--v2-ink3)" }}>
                Total Nilai PO
              </span>
              <span
                className="inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[11px] font-semibold"
                style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink)" }}
              >
                <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: "var(--v2-accent)" }} />
                IDR
              </span>
            </div>

            <p
              className="v2-num mt-2 text-[30px] leading-tight font-bold tracking-[-0.03em] whitespace-nowrap sm:text-[32px]"
              style={{ color: "var(--v2-ink)" }}
              title={rupiah(data.total.value)}
            >
              {compactRupiah(data.total.value)}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className="v2-num inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{ backgroundColor: "var(--v2-success-bg)", color: "var(--v2-success-txt)" }}
              >
                {data.total.count} PO
              </span>
              <span className="truncate text-xs" style={{ color: "var(--v2-ink3)" }}>
                {f.year ? `aktif tahun ${f.year}` : "lintas semua tahun"}
              </span>
            </div>

            {/* Primary Actions */}
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Link
                href={`${base}/projects/new${qStr}`}
                className="v2-dark-btn inline-flex h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-opacity hover:opacity-90"
              >
                <Plus className="size-3.5 shrink-0" />
                Tambah PO
              </Link>
              <Link
                href={`${base}/portal`}
                className="inline-flex h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-opacity hover:opacity-85"
                style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink)" }}
              >
                Portal Publik
                <ArrowUpRight className="size-3.5 shrink-0" style={{ color: "var(--v2-ink2)" }} />
              </Link>
            </div>
          </div>

          {/* Inner Ringkasan Plant Strip */}
          <div className="v2-tile mt-5 p-3">
            <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
              <span className="text-xs font-semibold whitespace-nowrap" style={{ color: "var(--v2-ink)" }}>
                Ringkasan Plant
              </span>
              <span className="text-[11px] whitespace-nowrap" style={{ color: "var(--v2-ink3)" }}>
                {wsFilters.plants.filter((p) => p.active).length} plant aktif
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {miniPlants.map((pl, idx) => (
                <Link
                  key={pl.id}
                  href={`${base}/projects${urlFilters(raw, { plant: pl.id })}`}
                  className="min-w-0 rounded-[12px] p-2.5 transition-transform hover:-translate-y-0.5"
                  style={{ backgroundColor: "var(--v2-surface)" }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex min-w-0 items-center gap-1 text-[10.5px] font-semibold" style={{ color: "var(--v2-ink2)" }}>
                      <span
                        className="size-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: idx === 2 && alarmTotal > 0 ? "var(--v2-warn)" : "var(--v2-success)" }}
                      />
                      <span className="truncate">{plantTag(pl.name, idx)}</span>
                    </span>
                    <MoreHorizontal className="size-3 shrink-0" style={{ color: "var(--v2-ink4)" }} />
                  </div>
                  <p
                    className="v2-num mt-1.5 truncate text-[12.5px] font-bold whitespace-nowrap"
                    style={{ color: "var(--v2-ink)" }}
                    title={rupiah(pl.value)}
                  >
                    {compactRupiah(pl.value)}
                  </p>
                  <p className="v2-num truncate text-[10px] whitespace-nowrap" style={{ color: "var(--v2-ink3)" }}>
                    {pl.count} PO aktif
                  </p>
                  <p className="mt-0.5 truncate text-[10px] font-semibold whitespace-nowrap" style={{ color: "var(--v2-success-txt)" }}>
                    {formatPct(pl.paid, pl.value, 0)} cair
                  </p>
                </Link>
              ))}
              {miniPlants.length === 0 && (
                <div
                  className="col-span-3 rounded-[12px] py-4 text-center text-xs"
                  style={{ backgroundColor: "var(--v2-surface)", color: "var(--v2-ink3)" }}
                >
                  Belum ada data plant pada cakupan ini.
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Card 2: Un-nested 2x2 KPI Sibling Cards (top & bottom flush with Col 1 & Col 3) */}
        <div className="grid min-w-0 grid-cols-2 gap-4 xl:col-span-4">
          {/* Tile 1: Hero Calm Teal Gradient */}
          <Link
            href={`${base}/operations${qStr}`}
            className="v2-hero-card v2-card-hover flex min-h-[164px] min-w-0 flex-col justify-between p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[12.5px] font-medium text-white/90">Rata-rata Progres</span>
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/15">
                <Target className="size-4 text-white" />
              </span>
            </div>
            <p className="v2-num my-2 text-[28px] leading-none font-bold tracking-[-0.03em] whitespace-nowrap text-white sm:text-[30px]">
              {data.runningAverage === null ? "—" : `${data.runningAverage}%`}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="v2-num shrink-0 whitespace-nowrap rounded-full bg-white/20 px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                {running.count} Aktif
              </span>
              <span className="truncate text-[10.5px] text-white/85">Lapangan</span>
            </div>
          </Link>

          {/* Tile 2: Antrean Alarm */}
          <Link
            href={`${base}/operations${qStr}`}
            className="v2-card v2-card-hover flex min-h-[164px] min-w-0 flex-col justify-between p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[12.5px] font-medium" style={{ color: "var(--v2-ink2)" }}>
                Antrean Alarm
              </span>
              <span
                className="grid size-8 shrink-0 place-items-center rounded-full"
                style={{ backgroundColor: "var(--v2-tile)" }}
              >
                <TriangleAlert
                  className="size-4"
                  style={{ color: data.critical.count > 0 ? "var(--v2-danger)" : "var(--v2-warn)" }}
                />
              </span>
            </div>
            <p className="v2-num my-2 text-[28px] leading-none font-bold tracking-[-0.03em] whitespace-nowrap sm:text-[30px]" style={{ color: "var(--v2-ink)" }}>
              {alarmTotal} PO
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="v2-num shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                style={{
                  backgroundColor: data.critical.count > 0 ? "var(--v2-danger-bg)" : "var(--v2-success-bg)",
                  color: data.critical.count > 0 ? "var(--v2-danger-txt)" : "var(--v2-success-txt)",
                }}
              >
                {data.critical.count} Lewat
              </span>
              <span className="v2-num whitespace-nowrap text-[10.5px] font-medium" style={{ color: "var(--v2-warn-txt)" }}>
                {data.warning.count} H-7
              </span>
            </div>
          </Link>

          {/* Tile 3: Total Tertagih */}
          <Link
            href={`${base}/finance${qStr}`}
            className="v2-card v2-card-hover flex min-h-[164px] min-w-0 flex-col justify-between p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[12.5px] font-medium" style={{ color: "var(--v2-ink2)" }}>
                Total Tertagih
              </span>
              <span
                className="grid size-8 shrink-0 place-items-center rounded-full"
                style={{ backgroundColor: "var(--v2-tile)" }}
              >
                <ReceiptText className="size-4" style={{ color: "var(--v2-ink2)" }} />
              </span>
            </div>
            <p
              className="v2-num my-2 truncate text-[24px] leading-none font-bold tracking-[-0.02em] whitespace-nowrap sm:text-[26px]"
              style={{ color: "var(--v2-ink)" }}
              title={rupiah(billedBig)}
            >
              {compactRupiah(billedBig)}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="v2-num shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                style={{ backgroundColor: "var(--v2-success-bg)", color: "var(--v2-success-txt)" }}
              >
                {formatPct(billedBig, data.total.value)}
              </span>
              <span className="v2-num whitespace-nowrap text-[10.5px]" style={{ color: "var(--v2-ink3)" }}>
                {billedCount} INV
              </span>
            </div>
          </Link>

          {/* Tile 4: Total Terbayar */}
          <Link
            href={`${base}/projects${urlFilters(raw, { status: "terbayar" })}`}
            className="v2-card v2-card-hover flex min-h-[164px] min-w-0 flex-col justify-between p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[12.5px] font-medium" style={{ color: "var(--v2-ink2)" }}>
                Total Terbayar
              </span>
              <span
                className="grid size-8 shrink-0 place-items-center rounded-full"
                style={{ backgroundColor: "var(--v2-tile)" }}
              >
                <CheckCircle2 className="size-4" style={{ color: "var(--v2-success)" }} />
              </span>
            </div>
            <p
              className="v2-num my-2 truncate text-[24px] leading-none font-bold tracking-[-0.02em] whitespace-nowrap sm:text-[26px]"
              style={{ color: "var(--v2-ink)" }}
              title={rupiah(paid.value)}
            >
              {compactRupiah(paid.value)}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="v2-num shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                style={{ backgroundColor: "var(--v2-success-bg)", color: "var(--v2-success-txt)" }}
              >
                {paidShareOfBilled}
              </span>
              <span className="v2-num whitespace-nowrap text-[10.5px]" style={{ color: "var(--v2-ink3)" }}>
                {paid.count} Lunas
              </span>
            </div>
          </Link>
        </div>

        {/* Card 3: Realisasi Bulanan Capsule Chart */}
        <V2CapsuleChart
          className="xl:col-span-4"
          title="Realisasi Bulanan"
          subtitle={`Perbandingan tagihan masuk vs pembayaran cair${f.year ? ` (${f.year})` : ""}`}
          legendTop="Tertagih"
          legendBottom="Terbayar"
          months={data.months}
        />
      </div>

      {/* Row 2: Shared 12-Column Grid (4 + 8) — exact 0px seam alignment with Row 1 */}
      <div className="grid min-w-0 gap-5 xl:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-5 xl:col-span-4">
          {/* Realisasi Penagihan Tahun Ini */}
          <section className="v2-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="truncate text-[14.5px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                Realisasi Penagihan {f.year ? `Tahun ${f.year}` : "Keseluruhan"}
              </h2>
              <span
                className="v2-num shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{ backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }}
              >
                {formatPct(billedBig, data.total.value)}
              </span>
            </div>

            <div
              className="mt-4 h-3 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: "var(--v2-tile-deep)" }}
            >
              <div
                className="v2-teal-grad h-full rounded-full transition-all"
                style={{ width: `${Math.max(billedPct > 0 ? 4 : 0, billedPct)}%` }}
              />
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-2 text-xs">
              <span className="truncate">
                <strong className="v2-num font-bold whitespace-nowrap" style={{ color: "var(--v2-ink)" }}>
                  {compactRupiah(billedBig)}
                </strong>{" "}
                <span style={{ color: "var(--v2-ink3)" }}>tertagih dari</span>
              </span>
              <span className="v2-num shrink-0 font-semibold whitespace-nowrap" style={{ color: "var(--v2-ink)" }}>
                {compactRupiah(data.total.value)}
              </span>
            </div>
          </section>

          {/* Plant Prioritas (Dark + Calm Teal Cards) */}
          <section className="v2-card flex flex-1 flex-col p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-[10px]"
                  style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink)" }}
                >
                  <Building2 className="size-4" />
                </span>
                <h2 className="truncate text-[15px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                  Plant Prioritas
                </h2>
              </div>
              <Link
                href={`${base}/settings`}
                className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[11px] font-semibold transition-opacity hover:opacity-85"
                style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink)" }}
              >
                <Plus className="size-3 shrink-0" />
                Kelola
              </Link>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-3">
              {priorityPlants.map((pl, idx) => {
                const isFirst = idx === 0;
                const paidPct = formatPct(pl.paid, pl.value, 0);
                return (
                  <Link
                    key={pl.id}
                    href={`${base}/projects${urlFilters(raw, { plant: pl.id })}`}
                    className={`${isFirst ? "v2-dark-grad" : "v2-teal-grad"} v2-card-hover flex min-h-[172px] min-w-0 flex-col justify-between rounded-[16px] p-4`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="shrink-0 whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-[10.5px] font-semibold text-[#111315]">
                        {isFirst ? "Tertinggi" : `${pl.count} PO`}
                      </span>
                      <MoreHorizontal className="size-4 shrink-0 text-white/75" />
                    </div>

                    <div className="my-3 min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-white">{pl.name}</p>
                      <p className="v2-num mt-0.5 truncate text-[11px] text-white/75">
                        {pl.count} PO · Cair {paidPct}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="v2-num truncate text-[15px] font-bold whitespace-nowrap text-white"
                        title={rupiah(pl.value)}
                      >
                        {compactRupiah(pl.value)}
                      </span>
                      <ArrowUpRight className="size-4 shrink-0 text-white/85" />
                    </div>
                  </Link>
                );
              })}

              {priorityPlants.length === 0 && (
                <div
                  className="col-span-2 grid place-items-center rounded-[16px] py-10 text-xs"
                  style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink3)" }}
                >
                  Belum ada plant aktif pada cakupan ini.
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right: Aktivitas & PO Terbaru Table */}
        <V2OverviewTable
          className="xl:col-span-8"
          rows={recent.rows}
          base={base}
          raw={raw}
          admin={m.admin}
        />
      </div>
    </div>
  );
}
