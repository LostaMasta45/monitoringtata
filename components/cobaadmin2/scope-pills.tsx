"use client";

import { useRouter } from "next/navigation";
import { useAdminPreviewPath } from "@/components/admin-preview-context";
import { ChevronDown } from "lucide-react";
import { urlFilters, type Filters, type Plant, type Search } from "@/lib/domain-display";

export function V2ScopePills({
  basePath,
  raw,
  filters,
  plants,
  years,
  showStatus = false,
}: {
  basePath: string;
  raw: Search;
  filters: Filters;
  plants: Plant[];
  years: number[];
  showStatus?: boolean;
}) {
  const router = useRouter();
  const route = useAdminPreviewPath();
  const activePlants = plants.filter((p) => p.active);

  function pushPatch(patch: Record<string, string | null>) {
    router.push(route(basePath + urlFilters(raw, { ...patch, page: null })));
  }

  return (
    <div className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
      {/* Plant Dropdown Pill */}
      <label className="v2-pill relative inline-flex h-10 w-full items-center sm:w-auto">
        <span className="sr-only">Filter Plant</span>
        <select
          aria-label="Filter Plant"
          value={filters.plant ?? ""}
          onChange={(e) => pushPatch({ plant: e.target.value || null })}
          className="h-full w-full cursor-pointer appearance-none truncate rounded-full bg-transparent pr-8 pl-4 text-[13px] font-medium outline-none sm:w-auto sm:text-xs"
          style={{ color: "var(--v2-ink)" }}
        >
          <option value="">Semua Plant ({activePlants.length})</option>
          {plants.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3 size-3.5"
          style={{ color: "var(--v2-ink3)" }}
        />
      </label>

      {showStatus ? (
        <label className="v2-pill relative inline-flex h-10 w-full items-center sm:w-auto">
          <span className="sr-only">Filter Status Alarm</span>
          <select
            aria-label="Filter Status Alarm"
            value={filters.alarm === "CRITICAL" ? "critical" : filters.alarm === "WARNING" ? "warning" : ""}
            onChange={(e) => pushPatch({ alarm: e.target.value || null })}
            className="h-full w-full cursor-pointer appearance-none truncate rounded-full bg-transparent pr-8 pl-4 text-[13px] font-medium outline-none sm:w-auto sm:text-xs"
            style={{ color: "var(--v2-ink)" }}
          >
            <option value="">Status: Semua</option>
            <option value="critical">Terlambat (Kritis)</option>
            <option value="warning">Mendekati H-7</option>
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-3 size-3.5"
            style={{ color: "var(--v2-ink3)" }}
          />
        </label>
      ) : (
        <label className="v2-pill relative inline-flex h-10 w-full items-center sm:w-auto">
          <span className="sr-only">Filter Tahun</span>
          <select
            aria-label="Filter Tahun"
            value={filters.year === null ? "all" : String(filters.year)}
            onChange={(e) => pushPatch({ year: e.target.value })}
            className="h-full w-full cursor-pointer appearance-none truncate rounded-full bg-transparent pr-8 pl-4 text-[13px] font-medium outline-none sm:w-auto sm:text-xs"
            style={{ color: "var(--v2-ink)" }}
          >
            <option value="all">Semua Tahun</option>
            {filters.year !== null && !years.includes(filters.year) && (
              <option value={filters.year}>Tahun {filters.year}</option>
            )}
            {years.map((y) => (
              <option key={y} value={String(y)}>
                Tahun {y}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-3 size-3.5"
            style={{ color: "var(--v2-ink3)" }}
          />
        </label>
      )}
    </div>
  );
}
