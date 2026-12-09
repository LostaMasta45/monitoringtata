"use client";

import { WorkspaceLink as Link } from "@/components/workspace-link";
import { useMemo, useState } from "react";
import { Check, ChevronRight, MoreHorizontal, Search, SlidersHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDate, rupiah, urlFilters, type Project, type Search as QuerySearch } from "@/lib/domain-display";
import { cn } from "@/lib/utils";
import { fullRupiah, plantTag, projectStatusMeta } from "./format";

export function V2OverviewTable({
  rows,
  base,
  raw,
  admin,
  className,
}: {
  rows: Project[];
  base: string;
  raw: QuerySearch;
  admin: boolean;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(rows[2]?.id ?? rows[0]?.id ?? null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? rows.filter(
          (r) =>
            r.po_number.toLowerCase().includes(q) ||
            r.description.toLowerCase().includes(q) ||
            r.plant_name.toLowerCase().includes(q),
        )
      : rows;
    return list.slice(0, 5);
  }, [rows, query]);

  const qStr = urlFilters(raw);

  return (
    <section className={cn("v2-card flex h-full flex-col overflow-hidden p-4 sm:p-6", className)}>
      {/* Header Row */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <h2
          className="text-[16px] leading-snug font-semibold tracking-[-0.02em] whitespace-nowrap"
          style={{ color: "var(--v2-ink)" }}
        >
          Aktivitas &amp; PO Terbaru
        </h2>
        <div className="flex items-center gap-2">
          <div
            className="flex h-10 flex-1 items-center gap-2 rounded-full px-3.5 sm:h-9 sm:w-56 sm:flex-none"
            style={{ backgroundColor: "var(--v2-tile)" }}
          >
            <Search className="size-4 shrink-0 sm:size-3.5" style={{ color: "var(--v2-ink3)" }} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari PO atau pekerjaan..."
              className="w-full bg-transparent text-base outline-none placeholder:text-[var(--v2-ink3)] sm:text-xs"
              style={{ color: "var(--v2-ink)" }}
            />
          </div>
          <Link
            href={`${base}/projects${qStr}`}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-transform active:scale-95 sm:h-9 sm:hover:opacity-85"
            style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink)" }}
          >
            Filter
            <SlidersHorizontal className="size-3.5 shrink-0" style={{ color: "var(--v2-ink2)" }} />
          </Link>
        </div>
      </div>

      {/* Native Mobile Card List (< md) */}
      <div className="space-y-2.5 md:hidden">
        {filtered.length === 0 ? (
          <div className="v2-tile py-10 text-center text-xs" style={{ color: "var(--v2-ink3)" }}>
            Belum ada PO yang cocok dengan filter ini.
          </div>
        ) : (
          filtered.map((p, idx) => {
            const st = projectStatusMeta(p);
            const detailHref = `${base}/projects/${p.id}${qStr}`;
            return (
              <Link
                key={p.id}
                href={detailHref}
                className="v2-tile block p-3.5 transition-transform active:scale-[0.99]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="inline-flex h-5.5 min-w-7 shrink-0 items-center justify-center rounded-[6px] px-1.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: "var(--v2-accent-soft)",
                        color: "var(--v2-accent-soft-txt)",
                      }}
                    >
                      {plantTag(p.plant_name, idx)}
                    </span>
                    <span className="truncate text-xs font-semibold" style={{ color: "var(--v2-ink)" }}>
                      {p.po_number}
                    </span>
                  </div>
                  <span
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px] font-semibold"
                    style={{ color: st.textColor }}
                  >
                    <span className="size-1.5 rounded-full" style={{ backgroundColor: st.dotColor }} />
                    {st.label}
                  </span>
                </div>

                <p
                  className="mt-2 line-clamp-2 text-[13.5px] leading-snug font-medium"
                  style={{ color: "var(--v2-ink)" }}
                >
                  {p.description}
                </p>

                <div className="mt-2.5 flex items-center justify-between gap-2 pt-2" style={{ borderTop: "1px solid var(--v2-divider)" }}>
                  <span className="v2-money v2-num text-[13.5px] font-bold" style={{ color: "var(--v2-ink)" }}>
                    {fullRupiah(p.po_value)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11.5px]">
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

      {/* Desktop Aligned 5-Column Table (>= md) */}
      <div className="hidden overflow-x-auto md:block">
        <div className="min-w-[680px]">
          {/* Column Header */}
          <div
            className="grid grid-cols-[24px_126px_minmax(0,1fr)_116px_116px_104px_28px] items-center gap-4 rounded-[12px] px-3.5 py-2.5 text-[11.5px] font-medium whitespace-nowrap"
            style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink3)" }}
          >
            <span
              className="grid size-3.5 place-items-center rounded-[4px]"
              style={{ border: "1.2px solid var(--v2-ink4)" }}
            />
            <span>Nomor PO</span>
            <span>Pekerjaan</span>
            <span className="pr-3 text-right">Nilai PO</span>
            <span>Status</span>
            <span className="text-right">Target Selesai</span>
            <span />
          </div>

          {/* Rows */}
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs" style={{ color: "var(--v2-ink3)" }}>
              Belum ada PO yang cocok dengan filter ini.
            </div>
          ) : (
            <div className="mt-1.5 space-y-1">
              {filtered.map((p, idx) => {
                const selected = selectedId === p.id;
                const st = projectStatusMeta(p);
                const detailHref = `${base}/projects/${p.id}${qStr}`;
                return (
                  <div
                    key={p.id}
                    className="grid grid-cols-[24px_126px_minmax(0,1fr)_116px_116px_104px_28px] items-center gap-4 rounded-[12px] px-3.5 py-3.5 transition-colors hover:bg-[var(--v2-tile)]/60"
                    style={{
                      backgroundColor: selected ? "var(--v2-tile)" : undefined,
                      borderBottom:
                        !selected && idx < filtered.length - 1 ? "1px solid var(--v2-divider)" : "1px solid transparent",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(selected ? null : p.id)}
                      aria-label={`Pilih ${p.po_number}`}
                      className="grid size-4 place-items-center rounded-[4.5px] transition-colors"
                      style={
                        selected
                          ? { backgroundColor: "var(--v2-dark)", color: "var(--v2-surface)" }
                          : { border: "1.2px solid var(--v2-ink4)", backgroundColor: "transparent" }
                      }
                    >
                      {selected && <Check className="size-3 stroke-[2.5]" />}
                    </button>

                    <Link
                      href={detailHref}
                      className="truncate whitespace-nowrap text-[12.5px] font-semibold hover:underline"
                      style={{ color: "var(--v2-ink)" }}
                    >
                      {p.po_number}
                    </Link>

                    <Link href={detailHref} className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="inline-flex h-6 min-w-7 shrink-0 items-center justify-center whitespace-nowrap rounded-[7px] px-1.5 text-[10.5px] font-semibold"
                        style={{
                          backgroundColor: "var(--v2-accent-soft)",
                          color: "var(--v2-accent-soft-txt)",
                        }}
                        title={p.plant_name}
                      >
                        {plantTag(p.plant_name, idx)}
                      </span>
                      <span className="truncate text-[12.5px] font-medium" style={{ color: "var(--v2-ink)" }}>
                        {p.description}
                      </span>
                    </Link>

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
                      className="v2-num text-right text-xs whitespace-nowrap"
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
                          aria-label={`Aksi ${p.po_number}`}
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
    </section>
  );
}
