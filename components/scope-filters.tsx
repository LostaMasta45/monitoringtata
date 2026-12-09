"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Calendar, Factory } from "lucide-react";
import { stages, todayWib, type Plant, type Filters } from "@/lib/domain-display";

export function ScopeFilters({ plants, years, selection: f }: { plants: Plant[]; years: number[]; selection: Pick<Filters, "year" | "plant"> }) {
  const path = usePathname();
  const router = useRouter();
  const search = useSearchParams();
  const current = Number(todayWib().slice(0, 4));
  const options = [...new Set([current, ...years, ...(f.year ? [f.year] : [])])].sort((a, b) => b - a);

  function change(key: string, value: string) {
    const next = new URLSearchParams(search.toString());
    if (value === "all" && key === "plant") next.delete(key);
    else next.set(key, value);
    next.delete("page");
    stages.forEach((stage) => next.delete("board_" + stage));
    router.push(path + (next.size ? "?" + next : ""));
  }

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
      <label className="grid min-w-0 gap-1 text-[11px] font-medium text-muted-foreground sm:flex sm:items-center sm:gap-2">
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <Calendar aria-hidden="true" className="size-3.5" />
          Tahun
        </span>
        <select
          className="field h-9 text-foreground sm:min-w-36"
          value={f.year ?? "all"}
          onChange={(e) => change("year", e.target.value)}
        >
          <option value="all">Semua tahun</option>
          {options.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </label>

      <label className="grid min-w-0 gap-1 text-[11px] font-medium text-muted-foreground sm:flex sm:items-center sm:gap-2">
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
          <Factory aria-hidden="true" className="size-3.5" />
          Plant
        </span>
        <select
          className="field h-9 text-foreground sm:min-w-48"
          value={f.plant ?? "all"}
          onChange={(e) => change("plant", e.target.value)}
        >
          <option value="all">Semua plant</option>
          {plants.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
