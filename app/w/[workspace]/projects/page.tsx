import { WorkspaceLink as Link } from "@/components/workspace-link";
import { redirect } from "next/navigation";
import {
  Activity,
  Archive,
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

export const metadata = { title: "Daftar PO" };

export default async function CobaAdmin2Projects({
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
  const boardCount = columns?.reduce((sum, item) => sum + item.list.totalCount, 0) ?? dashboard.total.count;

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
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

        {/* Right Controls: Tabel | Kanban + Tambah PO */}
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

      {/* Mode Tabel (Screen 04) */}
      {f.view === "table" && list && (
        <>
          <section className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {/* Hero Calm Teal Card */}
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

            {/* Sedang Berjalan */}
            <div className="v2-card flex flex-col justify-between p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium" style={{ color: "var(--v2-ink3)" }}>
                  Sedang Berjalan
                </span>
                <span
                  className="grid size-8 place-items-center rounded-full"
                  style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink2)" }}
                >
                  <Activity className="size-4" />
                </span>
              </div>
              <div className="mt-4">
                <p
                  className="v2-num text-[28px] leading-none font-bold tracking-[-0.03em]"
                  style={{ color: "var(--v2-ink)" }}
                >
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

            {/* Tahap Invoicing */}
            <div className="v2-card flex flex-col justify-between p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium" style={{ color: "var(--v2-ink3)" }}>
                  Tahap Invoicing
                </span>
                <span
                  className="grid size-8 place-items-center rounded-full"
                  style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink2)" }}
                >
                  <ReceiptText className="size-4" />
                </span>
              </div>
              <div className="mt-4">
                <p
                  className="v2-num text-[28px] leading-none font-bold tracking-[-0.03em]"
                  style={{ color: "var(--v2-ink)" }}
                >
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

            {/* Selesai & Lunas */}
            <div className="v2-card flex flex-col justify-between p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium" style={{ color: "var(--v2-ink3)" }}>
                  Selesai &amp; Lunas
                </span>
                <span
                  className="grid size-8 place-items-center rounded-full"
                  style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink2)" }}
                >
                  <CheckCircle2 className="size-4" />
                </span>
              </div>
              <div className="mt-4">
                <p
                  className="v2-num text-[28px] leading-none font-bold tracking-[-0.03em]"
                  style={{ color: "var(--v2-ink)" }}
                >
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

      {/* Mode Kanban Pipeline (Screen 05 — Lazy-loaded @dnd-kit) */}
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
  );
}
