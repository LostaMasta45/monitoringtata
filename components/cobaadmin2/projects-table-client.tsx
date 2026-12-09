"use client";

import { WorkspaceLink as Link } from "@/components/workspace-link";
import { useRouter } from "next/navigation";
import { useAdminPreviewPath } from "@/components/admin-preview-context";
import { useState } from "react";
import { Check, ChevronDown, ChevronRight, Download, MoreHorizontal, Search } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDate, rupiah, urlFilters, type Filters, type Plant, type ProjectList, type Search as QuerySearch } from "@/lib/domain-display";
import type { Dashboard } from "@/lib/project-queries";
import { fullRupiah, projectStatusMeta, stageMeasure } from "./format";

export function V2ProjectsTable({
  list,
  dashboard,
  plants,
  base,
  slug,
  raw,
  filters,
  admin,
}: {
  list: ProjectList;
  dashboard: Dashboard;
  plants: Plant[];
  base: string;
  slug: string;
  raw: QuerySearch;
  filters: Filters;
  admin: boolean;
}) {
  const router = useRouter();
  const route = useAdminPreviewPath();
  const [searchInput, setSearchInput] = useState(filters.q);
  const [selectedIds, setSelectedIds] = useState<string[]>(list.rows[2]?.id ? [list.rows[2].id] : []);

  const qStr = urlFilters(raw);
  const totalPages = Math.max(1, Math.ceil(list.totalCount / filters.size));

  const runningCount = stageMeasure(dashboard, "berjalan").count;
  const bapCount = stageMeasure(dashboard, "bap").count;
  const invCount = stageMeasure(dashboard, "invoicing").count;
  const paidCount = stageMeasure(dashboard, "terbayar").count;
  const alarmCount = dashboard.critical.count + dashboard.warning.count;

  const statusTabs = [
    { key: "all", label: `Semua ${dashboard.total.count}`, active: !filters.status && !filters.alarm, patch: { status: null, alarm: null } },
    { key: "berjalan", label: `Berjalan ${runningCount}`, active: filters.status === "berjalan", patch: { status: "berjalan", alarm: null } },
    { key: "alarm", label: `Perhatian ${alarmCount}`, active: Boolean(filters.alarm), patch: { status: null, alarm: "1" } },
    { key: "bap", label: `BAP ${bapCount}`, active: filters.status === "bap", patch: { status: "bap", alarm: null } },
    { key: "invoicing", label: `Invoicing ${invCount}`, active: filters.status === "invoicing", patch: { status: "invoicing", alarm: null } },
    { key: "terbayar", label: `Lunas ${paidCount}`, active: filters.status === "terbayar", patch: { status: "terbayar", alarm: null } },
  ];

  function go(patch: Record<string, string | null>) {
    router.push(route(`${base}/projects${urlFilters(raw, { ...patch, page: null })}`));
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    go({ q: searchInput.trim() || null });
  }

  function toggleRow(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  const exportCsvUrl = `/api/w/${slug}/exports/csv${urlFilters(raw, { page: null, size: null, view: null })}`;

  const startIdx = list.totalCount === 0 ? 0 : (filters.page - 1) * filters.size + 1;
  const endIdx = Math.min(list.totalCount, filters.page * filters.size);

  return (
    <section className="v2-card overflow-hidden p-4 sm:p-6">
      {/* Toolbar */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
        {/* Segmented Status Tabs */}
        <div
          className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full p-1"
          style={{ backgroundColor: "var(--v2-tile)" }}
        >
          {statusTabs.map((tb) => (
            <button
              key={tb.key}
              type="button"
              onClick={() => go(tb.patch)}
              className={
                tb.active
                  ? "v2-dark-btn shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-colors sm:py-1.5 sm:text-[11.5px]"
                  : "shrink-0 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-medium transition-colors hover:bg-[var(--v2-tile-deep)] sm:py-1.5 sm:text-[11.5px]"
              }
              style={tb.active ? undefined : { color: "var(--v2-ink2)" }}
            >
              {tb.label}
            </button>
          ))}
        </div>

        {/* Right Controls: Search + Plant + Export */}
        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={submitSearch}
            className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full px-3.5 sm:h-9 sm:w-56 sm:flex-none"
            style={{ backgroundColor: "var(--v2-tile)" }}
          >
            <Search className="size-4 shrink-0 sm:size-3.5" style={{ color: "var(--v2-ink3)" }} />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari nomor PO, pekerjaan..."
              className="w-full bg-transparent text-base outline-none placeholder:text-[var(--v2-ink3)] sm:text-xs"
              style={{ color: "var(--v2-ink)" }}
            />
          </form>

          <label
            className="relative inline-flex h-10 items-center rounded-full sm:h-9"
            style={{ backgroundColor: "var(--v2-tile)" }}
          >
            <span className="sr-only">Filter Plant</span>
            <select
              value={filters.plant ?? ""}
              onChange={(e) => go({ plant: e.target.value || null })}
              className="h-full cursor-pointer appearance-none rounded-full bg-transparent pr-8 pl-3.5 text-xs font-medium outline-none sm:text-[11.5px]"
              style={{ color: "var(--v2-ink)" }}
            >
              <option value="">Semua Plant</option>
              {plants.map((pl) => (
                <option key={pl.id} value={pl.id}>
                  {pl.name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 size-3.5"
              style={{ color: "var(--v2-ink3)" }}
            />
          </label>

          <a
            href={exportCsvUrl}
            title="Ekspor CSV daftar PO"
            aria-label="Ekspor CSV daftar PO"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-medium transition-opacity hover:opacity-85 sm:h-9"
            style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink2)" }}
          >
            <Download className="size-3.5" />
            <span>CSV</span>
          </a>
        </div>
      </div>

      {/* Native Mobile Card List (< md) */}
      <div className="space-y-2.5 md:hidden">
        {list.rows.length === 0 ? (
          <div className="v2-tile py-12 text-center text-sm" style={{ color: "var(--v2-ink3)" }}>
            Belum ada PO pada filter yang dipilih.
          </div>
        ) : (
          list.rows.map((p) => {
            const st = projectStatusMeta(p);
            const detailHref = `${base}/projects/${p.id}${qStr}`;
            return (
              <Link
                key={p.id}
                href={detailHref}
                className="v2-tile block p-4 transition-transform active:scale-[0.99]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[13px] font-bold" style={{ color: "var(--v2-ink)" }}>
                    {p.po_number}
                  </span>
                  <span
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11.5px] font-semibold"
                    style={{ color: st.textColor }}
                  >
                    <span className="size-1.5 rounded-full" style={{ backgroundColor: st.dotColor }} />
                    {st.label}
                  </span>
                </div>

                <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-snug font-medium" style={{ color: "var(--v2-ink)" }}>
                  {p.description}
                </p>

                <div className="mt-2.5 flex items-center gap-2">
                  <span
                    className="inline-flex max-w-[60%] truncate rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                    style={{
                      backgroundColor: "var(--v2-accent-soft)",
                      color: "var(--v2-accent-soft-txt)",
                    }}
                  >
                    {p.plant_name}
                  </span>
                  <div className="flex flex-1 items-center gap-2">
                    <div
                      className="h-1.5 flex-1 overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--v2-tile-deep)" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${p.progress}%`, backgroundColor: st.barColor }}
                      />
                    </div>
                    <span className="v2-num text-[11px] font-semibold" style={{ color: "var(--v2-ink2)" }}>
                      {p.progress}%
                    </span>
                  </div>
                </div>

                <div
                  className="mt-3 flex items-center justify-between gap-2 pt-2.5"
                  style={{ borderTop: "1px solid var(--v2-divider)" }}
                >
                  <span className="v2-money v2-num text-[14px] font-bold" style={{ color: "var(--v2-ink)" }}>
                    {fullRupiah(p.po_value)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs">
                    <span
                      className="v2-num"
                      style={{
                        color: st.isDangerDate ? "var(--v2-danger-txt)" : "var(--v2-ink3)",
                        fontWeight: st.isDangerDate ? 600 : 400,
                      }}
                    >
                      {st.deadlineText ?? formatDate(p.deadline_date)}
                    </span>
                    <ChevronRight className="size-3.5" style={{ color: "var(--v2-ink4)" }} />
                  </span>
                </div>
              </Link>
            );
          })
        )}
      </div>

      {/* Desktop Aligned 7-Column Table (>= md) */}
      <div className="hidden overflow-x-auto md:block">
        <div className="min-w-[980px]">
          <div
            className="grid grid-cols-[24px_132px_minmax(0,1.4fr)_144px_142px_124px_116px_104px_28px] items-center gap-4 rounded-[12px] px-3.5 py-2.5 text-[11.5px] font-medium whitespace-nowrap"
            style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink3)" }}
          >
            <span
              className="grid size-3.5 place-items-center rounded-[4px]"
              style={{ border: "1.2px solid var(--v2-ink4)" }}
            />
            <span>Nomor PO</span>
            <span>Pekerjaan</span>
            <span>Plant</span>
            <span>Progres</span>
            <span className="pr-3 text-right">Nilai Kontrak</span>
            <span>Status</span>
            <span className="text-right">Target Selesai</span>
            <span />
          </div>

          {list.rows.length === 0 ? (
            <div className="py-12 text-center text-sm" style={{ color: "var(--v2-ink3)" }}>
              Belum ada PO pada filter yang dipilih.
            </div>
          ) : (
            <div className="mt-1.5 space-y-1">
              {list.rows.map((p, idx) => {
                const checked = selectedIds.includes(p.id);
                const st = projectStatusMeta(p);
                const detailHref = `${base}/projects/${p.id}${qStr}`;
                return (
                  <div
                    key={p.id}
                    className="grid grid-cols-[24px_132px_minmax(0,1.4fr)_144px_142px_124px_116px_104px_28px] items-center gap-4 rounded-[12px] px-3.5 py-3.5 transition-colors hover:bg-[var(--v2-tile)]/60"
                    style={{
                      backgroundColor: checked ? "var(--v2-tile)" : undefined,
                      borderBottom:
                        !checked && idx < list.rows.length - 1
                          ? "1px solid var(--v2-divider)"
                          : "1px solid transparent",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleRow(p.id)}
                      aria-label={`Pilih ${p.po_number}`}
                      className="grid size-4 place-items-center rounded-[4.5px] transition-colors"
                      style={
                        checked
                          ? { backgroundColor: "var(--v2-dark)", color: "var(--v2-surface)" }
                          : { border: "1.2px solid var(--v2-ink4)", backgroundColor: "transparent" }
                      }
                    >
                      {checked && <Check className="size-3 stroke-[2.5]" />}
                    </button>

                    <Link
                      href={detailHref}
                      className="truncate text-[12.5px] font-semibold hover:underline"
                      style={{ color: "var(--v2-ink)" }}
                    >
                      {p.po_number}
                    </Link>

                    <Link
                      href={detailHref}
                      className="truncate text-[12.5px] font-medium hover:underline"
                      style={{ color: "var(--v2-ink)" }}
                      title={p.description}
                    >
                      {p.description}
                    </Link>

                    <div>
                      <span
                        className="inline-flex max-w-full items-center truncate rounded-full px-3 py-1 text-[11px] font-semibold"
                        style={{
                          backgroundColor: "var(--v2-accent-soft)",
                          color: "var(--v2-accent-soft-txt)",
                        }}
                      >
                        {p.plant_name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div
                        className="h-1.5 flex-1 overflow-hidden rounded-full"
                        style={{ backgroundColor: "var(--v2-tile-deep)" }}
                      >
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${p.progress}%`, backgroundColor: st.barColor }}
                        />
                      </div>
                      <span className="v2-num w-9 text-right text-[11.5px] font-semibold" style={{ color: "var(--v2-ink2)" }}>
                        {p.progress}%
                      </span>
                    </div>

                    <span
                      className="v2-money v2-num pr-3 text-right text-[13px] font-semibold"
                      style={{ color: "var(--v2-ink)" }}
                      title={rupiah(p.po_value)}
                    >
                      {fullRupiah(p.po_value)}
                    </span>

                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold" style={{ color: st.textColor }}>
                      <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: st.dotColor }} />
                      <span className="truncate">{st.label}</span>
                    </span>

                    <span
                      className="v2-num whitespace-nowrap text-right text-xs"
                      style={{
                        color: st.isDangerDate ? "var(--v2-danger-txt)" : "var(--v2-ink3)",
                        fontWeight: st.isDangerDate ? 600 : 400,
                      }}
                    >
                      {st.deadlineText ?? formatDate(p.deadline_date)}
                    </span>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={`Menu ${p.po_number}`}
                          className="grid size-7 place-items-center rounded-full transition-colors hover:bg-[var(--v2-tile-deep)]"
                          style={{ color: "var(--v2-ink4)" }}
                        >
                          <MoreHorizontal className="size-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-xl">
                        <DropdownMenuItem asChild>
                          <Link href={detailHref}>Lihat Detail PO</Link>
                        </DropdownMenuItem>
                        {admin && !p.archived_at && (
                          <DropdownMenuItem asChild>
                            <Link href={`${base}/projects/${p.id}/edit${qStr}`}>Edit PO</Link>
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Pagination Footer */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="v2-num text-xs" style={{ color: "var(--v2-ink3)" }}>
          Menampilkan {startIdx}–{endIdx} dari {list.totalCount} Purchase Order
        </p>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            {Array.from({ length: Math.min(5, totalPages) }, (_, idx) => {
              const pageNum = idx + 1;
              const isAct = filters.page === pageNum;
              return (
                <Link
                  key={pageNum}
                  href={`${base}/projects${urlFilters(raw, { page: String(pageNum) })}`}
                  className={
                    isAct
                      ? "v2-dark-btn v2-num grid size-9 place-items-center rounded-full text-xs font-semibold sm:size-8"
                      : "v2-num grid size-9 place-items-center rounded-full text-xs font-medium transition-colors hover:bg-[var(--v2-tile)] sm:size-8"
                  }
                  style={isAct ? undefined : { color: "var(--v2-ink2)" }}
                >
                  {pageNum}
                </Link>
              );
            })}
            {filters.page < totalPages && (
              <Link
                href={`${base}/projects${urlFilters(raw, { page: String(filters.page + 1) })}`}
                className="whitespace-nowrap rounded-full px-3 py-2 text-xs font-medium transition-colors hover:bg-[var(--v2-tile)] sm:py-1.5"
                style={{ color: "var(--v2-ink2)" }}
              >
                Berikutnya →
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
