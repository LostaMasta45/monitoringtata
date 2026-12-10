import { WorkspaceLink as Link } from "@/components/workspace-link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  MoreHorizontal,
  Plus,
  ReceiptText,
  Target,
  TriangleAlert,
} from "lucide-react";
import { pageMember } from "@/lib/access";
import { readFilters, rupiah, urlFilters, type Search } from "@/lib/domain";
import { getDashboard, getProfile, getWorkspaceFilters, listProjects } from "@/lib/project-queries";
import { V3CapsuleChart } from "@/components/cobaadmin3/capsule-chart";
import { V3AnimatedBar, V3AnimatedTrendCurve, V3MoneyCounter, V3NumberCounter } from "@/components/cobaadmin3/motion-kit";
import { V2OverviewTable } from "@/components/cobaadmin2/overview-table";
import { V2ScopePills } from "@/components/cobaadmin2/scope-pills";
import {
  fullRupiah,
  firstName,
  formatPct,
  greetingWib,
  plantTag,
  ratioNumber,
  stageMeasure,
} from "@/components/cobaadmin2/format";

export const metadata = { title: "Ringkasan" };

const RING_STYLES = [
  { bg: "#11161C", ink: "#FFFFFF", ring: "#14B8A6" },
  { bg: "#0F766E", ink: "#FFFFFF", ring: "#F59E0B" },
  { bg: "#E6F7F5", ink: "#0F766E", ring: "#14B8A6" },
  { bg: "#FEF3C7", ink: "#92400E", ring: "#F59E0B" },
];

export default async function CobaAdmin3Overview({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const base = `/w/${workspace}`;
  const m = await pageMember(workspace, `${base}/overview${urlFilters(raw)}`);
  if (!m.admin) redirect(`${base}/viewer${urlFilters({ year: raw.year, plant: raw.plant })}`);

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
  const activePlantList = wsFilters.plants.filter((p) => p.active);

  const plantCountMap = new Map(data.plants.map((pl) => [pl.id, pl.count]));
  const headerPlants = (activePlantList.length > 0 ? activePlantList : sortedPlants).slice(0, 4);
  const activePlantName = activePlantList.find((p) => p.id === f.plant)?.name;

  return (
    <div className="lg:space-y-5">
      {/* MOBILE FIGCRAFT CURVED CANOPY HEADER (< lg) — seamless from sticky topbar, distinct Light (Calm Teal) vs Dark (Midnight Obsidian) */}
      <section className="v3-curved-header px-4 pt-1 pb-11 sm:px-5 lg:hidden">
        <div className="min-w-0">
          <h1
            className="truncate text-[21px] leading-tight font-bold tracking-[-0.025em]"
            style={{ color: "var(--v3-header-ink)" }}
          >
            {greetingWib()}, {displayName}
          </h1>
          <p className="mt-0.5 truncate text-[12px]" style={{ color: "var(--v3-header-muted)" }}>
            {activePlantName ?? `Semua Plant (${activePlantList.length})`} ·{" "}
            {f.year ? `Tahun ${f.year}` : "Semua Tahun"}
          </p>
        </div>

        {/* FigCraft 5-Tile Plant Quick-Filter Strip inside Curved Header */}
        <div className="mt-4 grid grid-cols-5 gap-2">
          <Link
            href={`${base}/overview${urlFilters(raw, { plant: null })}`}
            className={`${!f.plant ? "v3-header-chip-active" : "v3-header-chip"} flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-[18px] px-1 py-2 text-center transition-transform active:scale-95`}
          >
            <span className="text-[10px] font-bold tracking-wider uppercase opacity-80">ALL</span>
            <span
              className="v2-num grid size-7 place-items-center rounded-full text-[11.5px] font-bold"
              style={
                !f.plant
                  ? { backgroundColor: "#F5B83D", color: "#1A1204" }
                  : { backgroundColor: "rgba(255,255,255,0.16)", color: "var(--v3-header-ink)" }
              }
            >
              {data.total.count}
            </span>
          </Link>

          {headerPlants.map((pl, idx) => {
            const isSelected = f.plant === pl.id;
            const count = plantCountMap.get(pl.id) ?? 0;
            return (
              <Link
                key={pl.id}
                href={`${base}/overview${urlFilters(raw, { plant: isSelected ? null : pl.id })}`}
                title={pl.name}
                className={`${isSelected ? "v3-header-chip-active" : "v3-header-chip"} flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-[18px] px-1 py-2 text-center transition-transform active:scale-95`}
              >
                <span className="text-[10.5px] font-bold tracking-wide opacity-80">
                  {plantTag(pl.name, idx)}
                </span>
                <span className="v2-num text-[11.5px] leading-none font-bold whitespace-nowrap">
                  {count} PO
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* BODY WRAPPER */}
      <div className="space-y-4 px-4 sm:px-5 lg:space-y-5 lg:px-0">
        {/* MOBILE CONNECTED OVERLAPPING HERO CARD (< lg) — interlocks with curved header above */}
        <section className="v3-hero-surface relative z-10 -mt-7 p-4 sm:p-5 lg:hidden">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[12px] font-medium" style={{ color: "var(--v3-hero-muted)" }}>
              Total Nilai PO · {data.total.count} PO aktif{f.year ? ` ${f.year}` : ""}
            </span>
            <span
              className="inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-bold tracking-wide"
              style={{
                backgroundColor: "var(--v2-accent-soft)",
                color: "var(--v2-accent-soft-txt)",
              }}
            >
              IDR
            </span>
          </div>

          <p
            className="v2-money v2-num mt-1.5 text-[24px] leading-tight font-bold tracking-[-0.03em]"
            style={{ color: "var(--v3-hero-ink)" }}
            title={rupiah(data.total.value)}
          >
            <V3MoneyCounter value={data.total.value} initialText={fullRupiah(data.total.value)} />
          </p>

          <p
            className="v2-num mt-1.5 text-[12px] font-semibold"
            style={{ color: "var(--v2-accent-soft-txt)" }}
          >
            Tertagih {formatPct(billedBig, data.total.value)} ({fullRupiah(billedBig)})
          </p>
        </section>

        {/* Mobile Scope Filter + FigCraft Asymmetric Bento + Plant Prioritas (< lg) */}
        <div className="space-y-4 lg:hidden">
          <V2ScopePills
            basePath={`${base}/overview`}
            raw={raw}
            filters={f}
            plants={wsFilters.plants}
            years={wsFilters.years}
          />

          {/* Ringkasan Utama Header + Alarm Pill */}
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15.5px] font-bold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
              Ringkasan Utama
            </h2>
            <Link
              href={`${base}/operations${qStr}`}
              className="v2-num inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold transition-opacity active:opacity-80"
              style={
                alarmTotal > 0
                  ? { backgroundColor: "var(--v2-danger-bg)", color: "var(--v2-danger-txt)" }
                  : { backgroundColor: "var(--v2-success-bg)", color: "var(--v2-success-txt)" }
              }
            >
              {alarmTotal > 0 ? `${data.critical.count} Lewat · ${data.warning.count} H-7` : "SLA Aman"}
            </Link>
          </div>

          {/* FigCraft Asymmetric Bento Grid (Left Tall Teal Progres | Right Amber Terbayar + Portal Pill) */}
          <div className="grid grid-cols-2 gap-3">
            <Link
              href={`${base}/operations${qStr}`}
              className="v3-bento-emerald flex min-h-[214px] flex-col justify-between p-4 transition-transform active:scale-[0.98]"
            >
              <div>
                <p className="v3-bento-sub text-[12px] font-medium">Rata-rata Progres</p>
                <p className="v2-num mt-1 text-[34px] leading-none font-bold tracking-[-0.03em]">
                  {data.runningAverage === null ? "—" : (
                    <V3NumberCounter value={data.runningAverage} initialText={`${data.runningAverage}%`} suffix="%" delay={0.05} />
                  )}
                </p>
                <span className="v3-bento-icon v2-num mt-2.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold">
                  {running.count} Aktif · Lapangan
                </span>
              </div>

              {/* FigCraft Animated Dashed Trend Curve */}
              <V3AnimatedTrendCurve />

              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[12px] font-semibold">Pantau Progres</span>
                <span className="v3-bento-icon grid size-6 shrink-0 place-items-center rounded-full">
                  <ChevronRight className="size-3.5" />
                </span>
              </div>
            </Link>

            <div className="flex flex-col gap-3">
              <Link
                href={`${base}/finance${qStr}`}
                className="v3-bento-amber flex flex-1 flex-col justify-between p-4 transition-transform active:scale-[0.98]"
              >
                <div>
                  <p className="v3-bento-sub text-[12px] font-medium">Total Terbayar</p>
                  <p
                    className="v2-money v2-num mt-1 text-[16px] leading-snug font-bold tracking-[-0.02em]"
                    title={rupiah(paid.value)}
                  >
                    <V3MoneyCounter value={paid.value} initialText={fullRupiah(paid.value)} delay={0.08} />
                  </p>
                  <p className="v3-bento-sub v2-num mt-1 text-[11px] font-medium">
                    {paidShareOfBilled} cair · {paid.count} Lunas
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-1.5">
                  <span className="text-[12px] font-semibold">Buka Keuangan</span>
                  <span className="v3-bento-icon grid size-6 shrink-0 place-items-center rounded-full">
                    <ChevronRight className="size-3.5" />
                  </span>
                </div>
              </Link>

              <Link
                href={`${base}/portal`}
                className="v3-portal-pill inline-flex h-[48px] items-center justify-center gap-1.5 px-4 text-[13px] font-semibold transition-transform active:scale-[0.98]"
              >
                Portal Publik
                <ArrowUpRight className="size-4" />
              </Link>
            </div>
          </div>

          {/* FigCraft Plant Prioritas Circular Ring Strip */}
          {headerPlants.length > 0 && (
            <section className="space-y-3 pt-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-bold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
                  Plant Prioritas ({activePlantList.length} Lokasi)
                </h2>
                <Link
                  href={`${base}/settings`}
                  className="inline-flex items-center gap-0.5 text-[12px] font-semibold"
                  style={{ color: "var(--v2-accent-soft-txt)" }}
                >
                  Kelola
                  <ChevronRight className="size-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {headerPlants.map((pl, idx) => {
                  const st = RING_STYLES[idx % RING_STYLES.length];
                  const shortName = pl.name.split(" ").slice(0, 2).join(" ");
                  return (
                    <Link
                      key={pl.id}
                      href={`${base}/projects${urlFilters(raw, { plant: pl.id })}`}
                      className="flex flex-col items-center gap-1.5 text-center transition-transform active:scale-95"
                    >
                      <span
                        className="grid size-13 place-items-center rounded-full text-[13.5px] font-bold shadow-xs"
                        style={{
                          backgroundColor: st.bg,
                          color: st.ink,
                          boxShadow: `0 0 0 2.5px ${st.ring}`,
                        }}
                      >
                        {plantTag(pl.name, idx)}
                      </span>
                      <span
                        className="w-full truncate text-[11px] font-semibold"
                        style={{ color: "var(--v2-ink2)" }}
                      >
                        {shortName}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* DESKTOP HEADER ROW (>= lg) */}
        <div className="hidden flex-wrap items-end justify-between gap-4 lg:flex">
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
          <section className="v2-card hidden flex-col justify-between p-5 sm:p-6 lg:flex xl:col-span-4">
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
                className="v2-money v2-num mt-2 text-[24px] leading-tight font-bold tracking-[-0.03em]"
                style={{ color: "var(--v2-ink)" }}
                title={rupiah(data.total.value)}
              >
                <V3MoneyCounter value={data.total.value} initialText={fullRupiah(data.total.value)} />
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

            <div className="v2-tile mt-5 p-3">
              <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
                <span className="text-xs font-semibold whitespace-nowrap" style={{ color: "var(--v2-ink)" }}>
                  Ringkasan Plant
                </span>
                <span className="text-[11px] whitespace-nowrap" style={{ color: "var(--v2-ink3)" }}>
                  {activePlantList.length} plant aktif
                </span>
              </div>

              <div className="v2-amount-strip grid grid-cols-1 gap-2">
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
                      className="v2-money v2-num mt-1.5 text-[12.5px] font-bold"
                      style={{ color: "var(--v2-ink)" }}
                      title={rupiah(pl.value)}
                    >
                      {fullRupiah(pl.value)}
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
                    className="rounded-[12px] py-4 text-center text-xs"
                    style={{ backgroundColor: "var(--v2-surface)", color: "var(--v2-ink3)" }}
                  >
                    Belum ada data plant pada cakupan ini.
                  </div>
                )}
              </div>
            </div>
          </section>

          <div className="hidden min-w-0 grid-cols-2 gap-4 lg:grid xl:col-span-4">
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
                {data.runningAverage === null ? "—" : (
                  <V3NumberCounter value={data.runningAverage} initialText={`${data.runningAverage}%`} suffix="%" delay={0.05} />
                )}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="v2-num shrink-0 whitespace-nowrap rounded-full bg-white/20 px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                  {running.count} Aktif
                </span>
                <span className="truncate text-[10.5px] text-white/85">Lapangan</span>
              </div>
            </Link>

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
                <V3NumberCounter value={alarmTotal} initialText={`${alarmTotal} PO`} suffix=" PO" delay={0.08} />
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
                className="v2-money v2-num my-2 text-[24px] leading-none font-bold tracking-[-0.02em]"
                style={{ color: "var(--v2-ink)" }}
                title={rupiah(billedBig)}
              >
                <V3MoneyCounter value={billedBig.toString()} initialText={fullRupiah(billedBig)} delay={0.1} />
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
                className="v2-money v2-num my-2 text-[24px] leading-none font-bold tracking-[-0.02em]"
                style={{ color: "var(--v2-ink)" }}
                title={rupiah(paid.value)}
              >
                <V3MoneyCounter value={paid.value} initialText={fullRupiah(paid.value)} delay={0.14} />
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

          <V3CapsuleChart
            className="xl:col-span-4"
            title="Realisasi Bulanan"
            subtitle={`Perbandingan tagihan masuk vs pembayaran cair${f.year ? ` (${f.year})` : ""}`}
            legendTop="Tertagih"
            legendBottom="Terbayar"
            months={data.months}
          />
        </div>

        {/* Row 2: Shared 12-Column Grid (4 + 8) */}
        <div className="grid min-w-0 gap-5 xl:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-5 xl:col-span-4">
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

              <V3AnimatedBar
                percent={billedPct}
                trackClassName="mt-4 h-3"
                trackStyle={{ backgroundColor: "var(--v2-tile-deep)" }}
                barClassName="v2-teal-grad"
              />

              <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="min-w-0">
                  <strong className="v2-money v2-num font-bold" style={{ color: "var(--v2-ink)" }}>
                    {fullRupiah(billedBig)}
                  </strong>{" "}
                  <span style={{ color: "var(--v2-ink3)" }}>tertagih dari</span>
                </span>
                <span className="v2-money v2-num shrink-0 font-semibold" style={{ color: "var(--v2-ink)" }}>
                  {fullRupiah(data.total.value)}
                </span>
              </div>
            </section>

            <section className="v2-card hidden flex-1 flex-col p-5 sm:p-6 lg:flex">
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
                      className={`${isFirst ? "v2-dark-grad" : "v2-teal-grad"} v2-card-hover flex min-h-[164px] min-w-0 flex-col justify-between rounded-[22px] p-4`}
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
                          className="v2-money v2-num text-[13.5px] font-bold text-white sm:text-[15px]"
                          title={rupiah(pl.value)}
                        >
                          {fullRupiah(pl.value)}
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

          <V2OverviewTable
            className="xl:col-span-8"
            rows={recent.rows}
            base={base}
            raw={raw}
            admin={m.admin}
          />
        </div>
      </div>
    </div>
  );
}
