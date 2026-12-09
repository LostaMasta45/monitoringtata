"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { compactRupiah } from "./format";

export type MonthlyPoint = {
  month: string;
  invoiced: string;
  paid: string;
};

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

function formatMonthLabel(raw: string): string {
  const m = raw.match(/(\d{2})$/);
  if (m) {
    const idx = Number(m[1]) - 1;
    if (idx >= 0 && idx < 12) return MONTH_SHORT[idx];
  }
  return raw.slice(0, 3);
}

function niceAxisMax(rawMax: number): number {
  if (rawMax <= 0) return 4;
  const roughStep = rawMax / 4;
  const mag = 10 ** Math.floor(Math.log10(roughStep));
  const norm = roughStep / mag;
  let niceNorm = 10;
  if (norm <= 1) niceNorm = 1;
  else if (norm <= 2) niceNorm = 2;
  else if (norm <= 2.5) niceNorm = 2.5;
  else if (norm <= 4) niceNorm = 4;
  else if (norm <= 5) niceNorm = 5;
  return niceNorm * mag * 4;
}

function formatAxisVal(v: number): string {
  if (v <= 0) return "0";
  if (v >= 1_000_000_000) {
    const n = v / 1_000_000_000;
    return `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(n)}M`;
  }
  if (v >= 1_000_000) {
    const n = v / 1_000_000;
    return `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(n)}Jt`;
  }
  if (v >= 1_000) return `${Math.round(v / 1_000)}Rb`;
  return String(Math.round(v));
}

export function V2CapsuleChart({
  title,
  subtitle,
  legendTop,
  legendBottom,
  months,
  className,
}: {
  title: string;
  subtitle: string;
  legendTop: string;
  legendBottom: string;
  months: MonthlyPoint[];
  className?: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);

  const source = months.length > 8 ? months.slice(-8) : months;
  const display =
    source.length > 0
      ? source.map((m) => ({
          label: formatMonthLabel(m.month),
          fullMonth: m.month,
          top: Number(m.invoiced || 0),
          bottom: Number(m.paid || 0),
        }))
      : MONTH_SHORT.slice(0, 8).map((label) => ({
          label,
          fullMonth: label,
          top: 0,
          bottom: 0,
        }));

  const rawMax = Math.max(0, ...display.map((d) => d.top + d.bottom));
  const axisMax = niceAxisMax(rawMax);
  const peakIdx = display.reduce(
    (best, cur, i, arr) => (cur.top + cur.bottom > arr[best].top + arr[best].bottom ? i : best),
    0,
  );
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((r) => Math.round(axisMax * r));
  const fewBars = display.length <= 5;

  return (
    <section className={cn("v2-card flex h-full flex-col p-5 sm:p-6", className)}>
      <div className="mb-4">
        <h2 className="text-[16px] leading-snug font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
          {title}
        </h2>
        <p className="mt-0.5 text-xs leading-relaxed" style={{ color: "var(--v2-ink3)" }}>
          {subtitle}
        </p>
      </div>

      <div className="v2-tile relative flex flex-1 flex-col p-4">
        {/* Top legend row */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold whitespace-nowrap" style={{ color: "var(--v2-ink)" }}>
            {legendTop} &amp; {legendBottom}
          </span>
          <div className="flex items-center gap-3 text-[11px] font-medium whitespace-nowrap" style={{ color: "var(--v2-ink2)" }}>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: "var(--v2-accent-bright)" }} />
              {legendTop}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: "var(--v2-dark)" }} />
              {legendBottom}
            </span>
          </div>
        </div>

        {/* Chart Area */}
        <div className="relative mt-auto flex h-[180px] items-end gap-2 pt-3">
          {/* Y-axis + gridlines */}
          <div className="pointer-events-none absolute inset-x-0 top-3 bottom-6 flex flex-col justify-between">
            {ticks.map((tick, idx) => (
              <div key={idx} className="flex items-center gap-2.5">
                <span
                  className="v2-num w-10 shrink-0 text-right text-[10.5px] font-medium whitespace-nowrap"
                  style={{ color: "var(--v2-ink4)" }}
                >
                  {formatAxisVal(tick)}
                </span>
                <div className="h-px flex-1" style={{ backgroundColor: "var(--v2-divider)" }} />
              </div>
            ))}
          </div>

          {/* Capsules */}
          <div
            className={cn(
              "relative z-10 ml-12 flex h-full flex-1 items-end gap-2",
              fewBars ? "justify-around px-2" : "justify-between",
            )}
          >
            {display.map((bar, idx) => {
              const total = bar.top + bar.bottom;
              const usableH = 136;
              const bottomPx =
                total > 0 ? Math.max(bar.bottom > 0 ? 12 : 0, Math.round((bar.bottom / axisMax) * usableH)) : 0;
              const topPx =
                total > 0 ? Math.max(bar.top > 0 ? 12 : 0, Math.round((bar.top / axisMax) * usableH)) : 0;
              const isPeak = idx === peakIdx && total > 0;
              const isHover = hovered === idx;
              const tooltipPos =
                idx === 0 ? "left-0" : idx === display.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2";

              return (
                <div
                  key={`${bar.fullMonth}-${idx}`}
                  onMouseEnter={() => setHovered(idx)}
                  onMouseLeave={() => setHovered(null)}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end"
                >
                  {/* Hover Tooltip */}
                  {isHover && (
                    <div
                      className={`pointer-events-none absolute -top-2 z-20 -translate-y-full rounded-xl px-2.5 py-1.5 text-[11px] whitespace-nowrap shadow-lg ${tooltipPos}`}
                      style={{ backgroundColor: "#14171A", color: "#FFFFFF" }}
                    >
                      <div className="font-semibold">{bar.label}</div>
                      <div className="v2-num text-[10.5px] text-teal-300">
                        {legendTop}: {compactRupiah(bar.top)}
                      </div>
                      <div className="v2-num text-[10.5px] text-slate-300">
                        {legendBottom}: {compactRupiah(bar.bottom)}
                      </div>
                    </div>
                  )}

                  <div
                    className={cn(
                      "flex h-[146px] w-full flex-col items-center justify-end gap-1.5 pb-1",
                      fewBars ? "max-w-[30px]" : "max-w-[24px]",
                    )}
                  >
                    {topPx > 0 && (
                      <div
                        className="v2-teal-grad w-full rounded-[8px] transition-all duration-200 group-hover:brightness-110"
                        style={{ height: `${topPx}px` }}
                      />
                    )}
                    {bottomPx > 0 && (
                      <div
                        className="w-full rounded-[8px] transition-all duration-200 group-hover:opacity-90"
                        style={{
                          height: `${bottomPx}px`,
                          backgroundColor: "var(--v2-dark)",
                        }}
                      />
                    )}
                    {topPx === 0 && bottomPx === 0 && (
                      <div
                        className="h-2 w-full rounded-full opacity-45"
                        style={{ backgroundColor: "var(--v2-tile-deep)" }}
                      />
                    )}
                  </div>

                  <span
                    className="mt-1 text-[10.5px] whitespace-nowrap"
                    style={{
                      color: isPeak || isHover ? "var(--v2-ink)" : "var(--v2-ink3)",
                      fontWeight: isPeak || isHover ? 600 : 500,
                    }}
                  >
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
