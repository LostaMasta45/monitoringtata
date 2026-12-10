import { WorkspaceLink as Link } from "@/components/workspace-link";
import { redirect } from "next/navigation";
import {
  Activity,
  Archive,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Columns3,
  Plus,
  ReceiptText,
  Table2,
  TriangleAlert,
} from "lucide-react";
import { pageMember } from "@/lib/access";
import { readFilters, stages, urlFilters, type Search } from "@/lib/domain";
import { getDashboard, getWorkspaceFilters, listProjects } from "@/lib/project-queries";
import { V2DeferredKanbanBoard } from "@/components/cobaadmin2/deferred-kanban-board";
import { V2ProjectsTable } from "@/components/cobaadmin2/projects-table-client";
import { V2ScopePills } from "@/components/cobaadmin2/scope-pills";
import { fullRupiah, formatPct, stageMeasure } from "@/components/cobaadmin2/format";
import { V3MoneyCounter } from "@/components/cobaadmin3/motion-kit";

export const metadata = { title: "Daftar PO" };

export default async function CobaAdmin3Projects({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const base = `/w/${workspace}`;
  const m = await pageMember(workspace, `${base}/projects${urlFilters(raw)}`);
  const f = readFilters(raw);

  if (!m.admin && f.archived) redirect("/access-denied");
  if (f.view === "board" && f.archived) {
    redirect(`${base}/projects${urlFilters(raw, { archived: null })}`);
  }

  const [dashboard, list, columns, wsFilters] = await Promise.all([
    getDashboard(m, f),
    f.view === "table" ? listProjects(m, f) : null,
    f.view === "board"
      ? Promise.all(
          stages.map(async (stage) => ({
            stage,
            list:
              f.status && f.status !== stage
                ? { rows: [], totalCount: 0, subtotal: "0" }
                : await listProjects(m, { ...f, status: stage, page: 1, size: 25 }),
          })),
        )
      : null,
    getWorkspaceFilters(m),
  ]);

  if (list && f.page > Math.max(1, Math.ceil(list.totalCount / f.size))) {
    redirect(`${base}/projects${urlFilters(raw, { page: null })}`);
  }

  const qStr = urlFilters(raw);
  const running = stageMeasure(dashboard, "berjalan");
  const bap = stageMeasure(dashboard, "bap");
  const invoicing = stageMeasure(dashboard, "invoicing");
  const paid = stageMeasure(dashboard, "terbayar");
  const alarmCount = dashboard.critical.count + dashboard.warning.count;
  const boardCount =
    columns?.reduce((sum, item) => sum + item.list.totalCount, 0) ?? dashboard.total.count;

  const statusChips = [
    { key: "all", label: `Semua (${dashboard.total.count})`, active: !f.status && !f.alarm, href: `${base}/projects${urlFilters(raw, { status: null, alarm: null, page: null })}` },
    { key: "berjalan", label: `Berjalan (${running.count})`, active: f.status === "berjalan" && !f.alarm, href: `${base}/projects${urlFilters(raw, { status: "berjalan", alarm: null, page: null })}` },
    { key: "bap", label: `BAP (${bap.count})`, active: f.status === "bap", href: `${base}/projects${urlFilters(raw, { status: "bap", alarm: null, page: null })}` },
    { key: "invoicing", label: `Invoicing (${invoicing.count})`, active: f.status === "invoicing", href: `${base}/projects${urlFilters(raw, { status: "invoicing", alarm: null, page: null })}` },
    { key: "terbayar", label: `Terbayar (${paid.count})`, active: f.status === "terbayar", href: `${base}/projects${urlFilters(raw, { status: "terbayar", alarm: null, page: null })}` },
    { key: "alarm", label: `Alarm (${alarmCount})`, active: Boolean(f.alarm), href: `${base}/projects${urlFilters(raw, { alarm: "1", status: null, page: null })}` },
  ];

  return (
    <div className="lg:space-y-5">
      {/* MOBILE CURVED CANOPY HEADER (< lg) — connects seamlessly to overlapping PO summary card below */}
      <section
        className={`${f.archived ? "v3-curved-archive" : "v3-curved-header"} px-4 pt-1 pb-11 sm:px-5 lg:hidden`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1
              className="truncate text-[20px] leading-tight font-bold tracking-[-0.025em]"
              style={{ color: f.archived ? "#FFFFFF" : "var(--v3-header-ink)" }}
            >
              {f.archived
                ? "Arsip Purchase Order"
                : f.view === "board"
                  ? "Kanban Pipeline PO"
                  : "Daftar Purchase Order"}
            </h1>
            <p
              className="mt-0.5 truncate text-[12px]"
              style={{ color: f.archived ? "rgba(255,255,255,0.82)" : "var(--v3-header-muted)" }}
            >
              {f.archived
                ? "Disembunyikan dari daftar aktif & /progress"
                : `${wsFilters.plants.length} plant · ${f.year ? `Tahun ${f.year}` : "Semua Tahun"}`}
            </p>
          </div>

          {f.archived ? (
            <Link
              href={`${base}/projects${urlFilters(raw, { archived: null, page: null })}`}
              className="v3-header-chip-active inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[11px] font-semibold"
            >
              PO Aktif
              <ArrowUpRight className="size-3.5" />
            </Link>
          ) : (
            <div className="v3-header-chip inline-flex shrink-0 items-center gap-0.5 rounded-full p-0.5">
              <Link
                href={`${base}/projects${urlFilters(raw, { view: null, page: null })}`}
                className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold ${
                  f.view === "table" ? "v3-header-chip-active" : ""
                }`}
              >
                <Table2 className="size-3" />
                Tabel
              </Link>
              <Link
                href={`${base}/projects${urlFilters(raw, { view: "board", page: null, archived: null })}`}
                className={`inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold ${
                  f.view === "board" ? "v3-header-chip-active" : ""
                }`}
              >
                <Columns3 className="size-3" />
                Kanban
              </Link>
            </div>
          )}
        </div>

        {/* Status Chips directly inside curved header like FigCraft */}
        {!f.archived && (
          <div className="v3-scroll-chips mt-3.5 pb-0.5">
            {statusChips.map((chip) => (
              <Link
                key={chip.key}
                href={chip.href}
                className={`${chip.active ? "v3-header-chip-active" : "v3-header-chip"} v2-num inline-flex h-8 shrink-0 items-center rounded-full px-3 text-[11.5px] font-semibold whitespace-nowrap transition-transform active:scale-95`}
              >
                {chip.label}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* BODY WRAPPER */}
      <div className="space-y-4 px-4 sm:px-5 lg:space-y-5 lg:px-0">
        {/* MOBILE CONNECTED OVERLAPPING SUMMARY CARD (< lg) */}
        <section
          className={`${f.archived ? "v3-archive-surface" : "v3-hero-surface"} relative z-10 -mt-7 p-4 lg:hidden`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              style={
                f.archived
                  ? { backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }
                  : { backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }
              }
            >
              {f.archived ? <Archive className="size-3" /> : <ClipboardList className="size-3" />}
              {f.archived
                ? `Total PO Diarsipkan · ${dashboard.total.count} PO`
                : `${f.view === "board" ? boardCount : dashboard.total.count} PO Aktif`}
            </span>
            {!f.archived && alarmCount > 0 && (
              <span
                className="v2-num inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                style={{ backgroundColor: "var(--v2-danger-bg)", color: "var(--v2-danger-txt)" }}
              >
                <TriangleAlert className="size-3" />
                {alarmCount} alarm
              </span>
            )}
          </div>
          <p className="v2-money v2-num mt-1.5 text-[22px] leading-tight font-bold tracking-[-0.025em]">
            <V3MoneyCounter value={dashboard.total.value} initialText={fullRupiah(dashboard.total.value)} />
          </p>
          <p
            className="mt-1 text-[11.5px]"
            style={{ color: f.archived ? "var(--v3-archive-muted)" : "var(--v3-hero-muted)" }}
          >
            {f.archived
              ? "Pulihkan kapan saja agar tampil kembali di PO aktif."
              : `${running.count} Berjalan · ${bap.count} BAP · ${invoicing.count} INV · ${paid.count} Lunas`}
          </p>
        </section>

        {/* DESKTOP HEADER ROW (>= lg) */}
        <div className="hidden flex-wrap items-end justify-between gap-4 lg:flex">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1
                className="text-[26px] leading-tight font-semibold tracking-[-0.03em] sm:text-[28px]"
                style={{ color: "var(--v2-ink)" }}
              >
                {f.archived ? "Arsip Purchase Order" : "Daftar Purchase Order"}
              </h1>
              {f.archived && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                  style={{ backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }}
                >
                  <Archive className="size-3.5" />
                  Mode Arsip
                </span>
              )}
            </div>
            <p className="mt-1 text-[13px]" style={{ color: "var(--v2-ink3)" }}>
              {f.archived
                ? "Daftar PO yang diarsipkan. Admin dapat membuka detail untuk memulihkan kembali ke daftar aktif."
                : f.view === "board"
                  ? "Kelola alur kerja PO dari pengerjaan lapangan hingga pelunasan secara visual dengan drag-and-drop."
                  : "Kelola seluruh PO lintas plant, progres lapangan, kelengkapan dokumen, dan status penagihan."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {f.archived ? (
              <Link
                href={`${base}/projects${urlFilters(raw, { archived: null, page: null })}`}
                className="v2-pill inline-flex h-10 items-center gap-2 px-4 text-xs font-semibold transition-opacity hover:opacity-85"
                style={{ color: "var(--v2-ink)" }}
              >
                Lihat PO Aktif
              </Link>
            ) : (
              <div className="v2-pill inline-flex items-center gap-1 p-1">
                <Link
                  href={`${base}/projects${urlFilters(raw, { view: null, page: null })}`}
                  className={
                    f.view === "table"
                      ? "v2-dark-btn inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold"
                      : "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-medium transition-colors hover:bg-[var(--v2-tile)]"
                  }
                  style={f.view === "table" ? undefined : { color: "var(--v2-ink2)" }}
                >
                  <Table2 className="size-3.5" />
                  Tabel
                </Link>
                <Link
                  href={`${base}/projects${urlFilters(raw, { view: "board", page: null, archived: null })}`}
                  className={
                    f.view === "board"
                      ? "v2-dark-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold"
                      : "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors hover:bg-[var(--v2-tile)]"
                  }
                  style={f.view === "board" ? undefined : { color: "var(--v2-ink2)" }}
                >
                  <Columns3 className="size-3.5" />
                  Kanban
                </Link>
              </div>
            )}

            {m.admin && !f.archived && (
              <Link
                href={`${base}/projects/new${qStr}`}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-92"
                style={{ backgroundColor: "var(--v2-accent)" }}
              >
                <Plus className="size-3.5 stroke-[2.4]" />
                Tambah PO
              </Link>
            )}
          </div>
        </div>

        {/* Mode Tabel */}
        {f.view === "table" && list && (
          <>
            <section className="hidden min-w-0 gap-4 sm:grid-cols-2 lg:grid xl:grid-cols-4">
              <div className="v2-hero-card flex flex-col justify-between p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-white/85">
                    {f.archived ? "Total PO Arsip" : "Total PO Aktif"}
                  </span>
                  <span className="grid size-8 place-items-center rounded-full bg-white/15 text-white">
                    <ClipboardList className="size-4" />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="v2-num text-[28px] leading-none font-bold tracking-[-0.03em] text-white">
                    {dashboard.total.count} PO
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="v2-money v2-num rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      {fullRupiah(dashboard.total.value)}
                    </span>
                    <span className="text-[11px] text-white/75">
                      {wsFilters.plants.length} plant
                    </span>
                  </div>
                </div>
              </div>

              <div className="v2-card flex flex-col justify-between p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium" style={{ color: "var(--v2-ink3)" }}>
                    Sedang Berjalan
                  </span>
                  <span className="grid size-8 place-items-center rounded-full" style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink2)" }}>
                    <Activity className="size-4" />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="v2-num text-[28px] leading-none font-bold tracking-[-0.03em]" style={{ color: "var(--v2-ink)" }}>
                    {running.count} PO
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <span className="v2-money v2-num text-xs font-medium" style={{ color: "var(--v2-ink3)" }}>
                      {fullRupiah(running.value)}
                    </span>
                    {alarmCount > 0 && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                        style={{ backgroundColor: "var(--v2-danger-bg)", color: "var(--v2-danger-txt)" }}
                      >
                        <TriangleAlert className="size-3" />
                        {alarmCount} alarm
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="v2-card flex flex-col justify-between p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium" style={{ color: "var(--v2-ink3)" }}>
                    Tahap Invoicing
                  </span>
                  <span className="grid size-8 place-items-center rounded-full" style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink2)" }}>
                    <ReceiptText className="size-4" />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="v2-num text-[28px] leading-none font-bold tracking-[-0.03em]" style={{ color: "var(--v2-ink)" }}>
                    {invoicing.count} PO
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <span className="v2-money v2-num text-xs font-medium" style={{ color: "var(--v2-ink3)" }}>
                      {fullRupiah(invoicing.value)}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                      style={{ backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }}
                    >
                      BAP {bap.count} PO
                    </span>
                  </div>
                </div>
              </div>

              <div className="v2-card flex flex-col justify-between p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium" style={{ color: "var(--v2-ink3)" }}>
                    Selesai &amp; Lunas
                  </span>
                  <span className="grid size-8 place-items-center rounded-full" style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink2)" }}>
                    <CheckCircle2 className="size-4" />
                  </span>
                </div>
                <div className="mt-4">
                  <p className="v2-num text-[28px] leading-none font-bold tracking-[-0.03em]" style={{ color: "var(--v2-ink)" }}>
                    {paid.count} PO
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <span className="v2-money v2-num text-xs font-medium" style={{ color: "var(--v2-ink3)" }}>
                      {fullRupiah(paid.value)}
                    </span>
                    <span
                      className="v2-num rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                      style={{ backgroundColor: "var(--v2-success-bg)", color: "var(--v2-success-txt)" }}
                    >
                      {formatPct(paid.value, dashboard.total.value)}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <V2ProjectsTable
              list={list}
              dashboard={dashboard}
              plants={wsFilters.plants}
              base={base}
              slug={workspace}
              raw={raw}
              filters={f}
              admin={m.admin}
            />
          </>
        )}

        {/* Mode Kanban Pipeline */}
        {f.view === "board" && columns && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="v2-money v2-pill v2-num inline-flex h-9 items-center px-3.5 text-xs font-semibold"
                  style={{ color: "var(--v2-ink)" }}
                >
                  {boardCount} PO Aktif · {fullRupiah(dashboard.total.value)}
                </span>
                {m.admin && (
                  <span className="text-xs" style={{ color: "var(--v2-ink3)" }}>
                    Seret kartu antar kolom atau klik menu ⋯ untuk memindahkan tahap.
                  </span>
                )}
              </div>

              <V2ScopePills
                basePath={`${base}/projects`}
                raw={raw}
                filters={f}
                plants={wsFilters.plants}
                years={wsFilters.years}
              />
            </div>

            <V2DeferredKanbanBoard
              key={String(f.status)}
              columns={columns}
              slug={workspace}
              base={base}
              raw={raw}
              admin={m.admin}
            />
          </div>
        )}
      </div>
    </div>
  );
}
