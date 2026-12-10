"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import {
  formatDate,
  urlFilters,
  type Filters,
  type ProjectList,
  type Search as QuerySearch,
} from "@/lib/domain-display";
import type { Dashboard } from "@/lib/project-queries";
import { fullRupiah, plantTag, projectStatusMeta, stageMeasure } from "@/components/cobaadmin2/format";

export function V3ProgressListMobile({
  list,
  dashboard,
  base,
  raw,
  filters,
  showFinance,
  anchorId = "proyek",
}: {
  list: ProjectList;
  dashboard: Dashboard;
  base: string;
  raw: QuerySearch;
  filters: Filters;
  showFinance: boolean;
  anchorId?: string;
}) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(filters.q);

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
    { key: "bap", label: `BAP ${bapCount}`, active: filters.status === "bap", patch: { status: "bap", alarm: null } },
    { key: "invoicing", label: `INV ${invCount}`, active: filters.status === "invoicing", patch: { status: "invoicing", alarm: null } },
    { key: "terbayar", label: `Bayar ${paidCount}`, active: filters.status === "terbayar", patch: { status: "terbayar", alarm: null } },
    ...(alarmCount > 0
      ? [{ key: "alarm", label: `Perhatian ${alarmCount}`, active: Boolean(filters.alarm), patch: { status: null, alarm: "1" } }]
      : []),
  ];

  function go(patch: Record<string, string | null>) {
    router.push(`${base}${urlFilters(raw, { ...patch, page: null })}#${anchorId}`, { scroll: false });
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    go({ q: searchInput.trim() || null });
  }

  return (
    <div className="space-y-3 md:hidden">
      {/* Section Header Row (FigCraft M5_H1 + M5_Cnt) */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[18px] font-bold tracking-[-0.025em]" style={{ color: "var(--v2-ink)" }}>
          Pekerjaan &amp; Lokasi
        </h2>
        <span
          className="v2-num inline-flex h-7 items-center rounded-full px-3 text-[11px] font-semibold"
          style={{ backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }}
        >
          {list.totalCount.toLocaleString("id-ID")} PO Publik
        </span>
      </div>

      {/* Sleek Search Bar (FigCraft M5_Srch) */}
      <form
        onSubmit={submitSearch}
        className="v3-mobile-field flex h-11 items-center gap-2.5 px-3.5"
      >
        <Search className="size-4 shrink-0" style={{ color: "var(--v2-ink3)" }} aria-hidden="true" />
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          aria-label="Cari nomor PO atau deskripsi proyek"
          placeholder="Cari nomor PO atau deskripsi proyek..."
          className="w-full bg-transparent text-[13.5px] outline-none placeholder:text-[var(--v2-ink3)]"
          style={{ color: "var(--v2-ink)" }}
        />
        {searchInput && (
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              go({ q: null });
            }}
            aria-label="Hapus pencarian"
            className="grid size-6 shrink-0 place-items-center rounded-full"
            style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink3)" }}
          >
            <X className="size-3.5" />
          </button>
        )}
      </form>

      {/* Horizontal Status Filter Pills (FigCraft M5_Pills) */}
      <div className="v3-scroll-chips -mx-4 px-4 pb-0.5">
        {statusTabs.map((tb) => (
          <button
            key={tb.key}
            type="button"
            onClick={() => go(tb.patch)}
            className={
              tb.active
                ? "v2-dark-btn v2-num shrink-0 rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold whitespace-nowrap transition-transform active:scale-95"
                : "v2-pill v2-num shrink-0 rounded-full px-3.5 py-1.5 text-[11.5px] font-medium whitespace-nowrap transition-transform active:scale-95"
            }
            style={tb.active ? undefined : { color: "var(--v2-ink2)" }}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {/* FigCraft M5 Project Cards */}
      {list.rows.length === 0 ? (
        <div className="v2-card py-10 text-center text-xs" style={{ color: "var(--v2-ink3)" }}>
          Belum ada pekerjaan pada filter yang dipilih.
        </div>
      ) : (
        <div className="space-y-2.5">
          {list.rows.map((p, idx) => {
            const st = projectStatusMeta(p);
            const detailHref = `${base}/projects/${p.id}${qStr}`;
            const tag = plantTag(p.plant_name, idx);
            const isCritical = p.alarm === "CRITICAL";
            const isWarning = p.alarm === "WARNING";

            const badgeBg = isCritical
              ? "var(--v2-danger-bg)"
              : isWarning
                ? "var(--v2-warn-bg)"
                : "var(--v2-accent-soft)";
            const badgeInk = isCritical
              ? "var(--v2-danger-txt)"
              : isWarning
                ? "var(--v2-warn-txt)"
                : "var(--v2-accent-soft-txt)";

            return (
              <Link
                key={p.id}
                href={detailHref}
                className="v2-card block p-4 transition-transform active:scale-[0.99]"
              >
                {/* Top Row: Plant Tag + PO · Plant + Status Pill */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="grid h-6 min-w-8 shrink-0 place-items-center rounded-lg px-1.5 text-[10.5px] font-bold tracking-wide"
                      style={{ backgroundColor: badgeBg, color: badgeInk }}
                    >
                      {tag}
                    </span>
                    <span className="v2-num truncate text-[11.5px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                      {p.po_number} · {p.plant_name}
                    </span>
                  </div>
                  <span
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap"
                    style={{ backgroundColor: badgeBg, color: badgeInk }}
                  >
                    {st.label}
                  </span>
                </div>

                {/* Title */}
                <h3
                  className="mt-2.5 line-clamp-2 text-[14.5px] leading-snug font-bold tracking-[-0.015em]"
                  style={{ color: "var(--v2-ink)" }}
                >
                  {p.description}
                </h3>

                {/* Progress Bar + Colored Percentage */}
                <div className="mt-3 flex items-center gap-2.5">
                  <div
                    className="h-1.5 flex-1 overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--v2-tile-deep)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.max(p.progress > 0 ? 3 : 0, p.progress)}%`, backgroundColor: st.barColor }}
                    />
                  </div>
                  <span className="v2-num shrink-0 text-[12.5px] font-bold" style={{ color: st.textColor }}>
                    {p.progress}%
                  </span>
                </div>

                {/* Footer Row: Target Date (+ Finance if enabled) | Lihat detail ↗ */}
                <div
                  className="mt-3 flex items-center justify-between gap-2 border-t pt-2.5 text-[11.5px]"
                  style={{ borderColor: "var(--v2-divider)" }}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="v2-num truncate"
                      style={{
                        color: st.isDangerDate ? "var(--v2-danger-txt)" : "var(--v2-ink3)",
                        fontWeight: st.isDangerDate ? 600 : 500,
                      }}
                    >
                      {st.deadlineText ?? `Target ${formatDate(p.deadline_date)}`}
                    </span>
                    {showFinance && (
                      <span
                        className="v2-money v2-num truncate text-[11px] font-bold"
                        style={{ color: "var(--v2-ink)" }}
                      >
                        · {fullRupiah(p.po_value)}
                      </span>
                    )}
                  </div>
                  <span
                    className="inline-flex shrink-0 items-center gap-0.5 font-semibold whitespace-nowrap"
                    style={{ color: "var(--v2-accent-soft-txt)" }}
                  >
                    Lihat detail
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Mobile Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled={filters.page <= 1}
            onClick={() =>
              router.push(
                `${base}${urlFilters(raw, { page: String(Math.max(1, filters.page - 1)) })}#${anchorId}`,
                { scroll: false },
              )
            }
            className="v2-pill inline-flex h-9 items-center gap-1 px-3.5 text-xs font-semibold disabled:opacity-40"
            style={{ color: "var(--v2-ink)" }}
          >
            <ChevronLeft className="size-3.5" />
            Sebelumnya
          </button>
          <span className="v2-num text-xs font-medium" style={{ color: "var(--v2-ink3)" }}>
            Hal {filters.page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={filters.page >= totalPages}
            onClick={() =>
              router.push(
                `${base}${urlFilters(raw, { page: String(Math.min(totalPages, filters.page + 1)) })}#${anchorId}`,
                { scroll: false },
              )
            }
            className="v2-pill inline-flex h-9 items-center gap-1 px-3.5 text-xs font-semibold disabled:opacity-40"
            style={{ color: "var(--v2-ink)" }}
          >
            Berikutnya
            <ChevronRight className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
