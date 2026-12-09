"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import type { DashboardCharts as ChartsComponent } from "@/components/dashboard-charts";

function ChartPlaceholder() {
  return (
    <div role="status" className="grid min-h-[420px] place-items-center rounded-xl border bg-card text-sm text-muted-foreground">
      Memuat grafik ringkasan…
    </div>
  );
}

const Charts = dynamic(() => import("@/components/dashboard-charts").then(module => module.DashboardCharts), {
  loading: ChartPlaceholder,
});

// Charts below the fold must not download Recharts or block the initial controls.
export function DeferredDashboardCharts(props: ComponentProps<typeof ChartsComponent>) {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!container.current || !("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "160px 0px" });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={container} className="min-h-[420px] min-w-0">
      {visible ? <Charts {...props} /> : <ChartPlaceholder />}
    </div>
  );
}
