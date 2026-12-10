"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { fullRupiah } from "@/components/cobaadmin2/format";
import type { MonthlyPoint } from "@/components/cobaadmin2/capsule-chart";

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
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(Math.max(0, v));
}

export function V3CapsuleChart({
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
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);

  const source = months.length > 8 ? months.slice(-8) : months;
  const display =
    source.length > 0
      ? source.map((m) => ({
          label: formatMonthLabel(m.month),
          fullMonth: m.month,
          top: Number(m.invoiced || 0),
          bottom: Number(m.paid || 0),
          topValue: m.invoiced || "0",
          bottomValue: m.paid || "0",
        }))
      : MONTH_SHORT.slice(0, 8).map((label) => ({
          label,
          fullMonth: label,
          top: 0,
          bottom: 0,
          topValue: "0",
          bottomValue: "0",
        }));

  const rawMax = Math.max(0, ...display.map((d) => d.top + d.bottom));
  const axisMax = niceAxisMax(rawMax);
  const peakIdx = display.reduce(
    (best, cur, i, arr) => (cur.top + cur.bottom > arr[best].top + arr[best].bottom ? i : best),
    0,
  );
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((r) => Math.round(axisMax * r));
  const fewBars = display.length <= 5;

  // Staggered GPU-composited GSAP capsule rise when visible in viewport
  useEffect(() => {
    const container = chartRef.current;
    if (!container) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let killed = false;
    let tween: { kill: () => void } | undefined;

    const run = () => {
      void import("gsap").then(({ default: gsap }) => {
        if (killed || !chartRef.current) return;
        const bars = chartRef.current.querySelectorAll("[data-v3-capsule-bar]");
        if (!bars.length) return;
        tween = gsap.fromTo(
          bars,
          { scaleY: 0.14, transformOrigin: "50% 100%" },
          {
            scaleY: 1,
            duration: 0.68,
            stagger: 0.04,
            ease: "back.out(1.15)",
            clearProps: "transform",
          },
        );
      });
    };

    const rect = container.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;
    if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
      const timer = window.setTimeout(run, 180);
      return () => {
        killed = true;
        window.clearTimeout(timer);
        tween?.kill();
      };
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          run();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(container);

    return () => {
      killed = true;
      io.disconnect();
      tween?.kill();
    };
  }, [months]);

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

      <div ref={chartRef} className="v2-tile relative flex flex-1 flex-col p-4">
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
          {/* Y-axis + gridlines (WCAG AA compliant contrast) */}
          <div className="pointer-events-none absolute inset-x-0 top-3 bottom-6 flex flex-col justify-between">
            {ticks.map((tick, idx) => (
              <div key={idx} className="flex items-center gap-2.5">
                <span
                  className="v2-num w-[108px] shrink-0 text-right text-[10px] font-medium whitespace-nowrap"
                  style={{ color: "var(--v2-ink3)" }}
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
              "relative z-10 ml-[118px] flex h-full flex-1 items-end gap-2",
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
              const isHover = activeIdx === idx;
              const tooltipPos =
                idx === 0 ? "left-0" : idx === display.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2";

              return (
                <button
                  type="button"
                  key={`${bar.fullMonth}-${idx}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onMouseLeave={() => setActiveIdx(null)}
                  onClick={() => setActiveIdx((cur) => (cur === idx ? null : idx))}
                  aria-label={`${bar.label}: ${legendTop} ${fullRupiah(bar.topValue)}, ${legendBottom} ${fullRupiah(bar.bottomValue)}`}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
                >
                  {/* Hover / Tap Tooltip */}
                  {isHover && (
                    <div
                      className={`pointer-events-none absolute -top-2 z-20 -translate-y-full rounded-xl px-2.5 py-1.5 text-left text-[11px] whitespace-nowrap shadow-lg transition-transform duration-150 ${tooltipPos}`}
                      style={{ backgroundColor: "#14171A", color: "#FFFFFF" }}
                    >
                      <div className="font-semibold">{bar.label}</div>
                      <div className="v2-num text-[10.5px] text-teal-200">
                        {legendTop}: {fullRupiah(bar.topValue)}
                      </div>
                      <div className="v2-num text-[10.5px] text-slate-200">
                        {legendBottom}: {fullRupiah(bar.bottomValue)}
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
                        data-v3-capsule-bar=""
                        className="v2-teal-grad w-full origin-bottom rounded-[8px] transition-all duration-200 will-change-transform group-hover:scale-x-105 group-hover:brightness-110"
                        style={{ height: `${topPx}px` }}
                      />
                    )}
                    {bottomPx > 0 && (
                      <div
                        data-v3-capsule-bar=""
                        className="w-full origin-bottom rounded-[8px] transition-all duration-200 will-change-transform group-hover:scale-x-105 group-hover:opacity-90"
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
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
