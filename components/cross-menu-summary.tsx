import { WorkspaceLink as Link } from "@/components/workspace-link";
import { ArrowUpRight, ChartColumn, ClipboardList, Gauge, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Money } from "@/components/project-common";
import { Meter, TonedCard, formatShare, ratioOf } from "@/components/metric-display";
import { HealthBar } from "@/components/progress-bars";
import { kindLabels, urlFilters, type Search } from "@/lib/domain-display";
import type { Dashboard } from "@/lib/project-queries";

export function CrossMenuSummary({
  base,
  raw,
  data,
  activePlantsCount,
  totalPlantsCount,
  publicViewerEnabled,
}: {
  base: string;
  raw: Search;
  data: Dashboard;
  activePlantsCount: number;
  totalPlantsCount: number;
  publicViewerEnabled: boolean;
}) {
  const query = urlFilters({ year: raw.year, plant: raw.plant });
  const running = data.stages.find((s) => s.status === "berjalan")?.count ?? 0;
  const safeRunning = Math.max(0, running - data.critical.count - data.warning.count);

  const paidValue = data.stages.find((s) => s.status === "terbayar")?.value ?? "0";
  const paidShare = ratioOf(paidValue, data.total.value);
  const topPlant = [...data.plants].sort((a, b) => (BigInt(b.value) > BigInt(a.value) ? 1 : -1))[0];

  const totalDocsExpected = data.total.count * 4;
  const totalDocsUploaded = data.documents.reduce((acc, d) => acc + d.uploaded, 0);
  const docOverallRatio = ratioOf(totalDocsUploaded, totalDocsExpected);
  const plantActiveRatio = ratioOf(activePlantsCount, totalPlantsCount);

  return (
    <section aria-labelledby="cross-menu-heading" className="grid min-w-0 gap-3">
      <h2 id="cross-menu-heading">Ringkasan Modul</h2>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        {/* 1. Progres & Alarm */}
        <TonedCard tone="berjalan" className="card-interactive min-w-0 gap-0 p-0">
          <Link href={base + "/operations" + query} className="flex h-full flex-col">
            <CardHeader className="items-center gap-0 px-5 pt-4 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="tone-chip grid size-8 shrink-0 place-items-center rounded-lg">
                  <Gauge aria-hidden="true" className="size-4" />
                </span>
                <CardTitle className="text-sm font-semibold">Progres &amp; Alarm</CardTitle>
              </div>
              <CardAction className="flex items-center gap-1.5">
                <Badge variant="secondary" className="tone-chip numeric font-semibold">
                  {data.runningAverage === null ? "—" : `${data.runningAverage}%`}
                </Badge>
                <ArrowUpRight aria-hidden="true" className="size-4 text-muted-foreground" />
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-3 px-5 pb-4">
              <Meter tone="berjalan" value={data.runningAverage ?? 0} label="Rata-rata progres berjalan" />
              <Separator />
              <HealthBar critical={data.critical.count} warning={data.warning.count} safe={safeRunning} />
            </CardContent>
          </Link>
        </TonedCard>

        {/* 2. Keuangan */}
        <TonedCard tone="terbayar" className="card-interactive min-w-0 gap-0 p-0">
          <Link href={base + "/finance" + query} className="flex h-full flex-col">
            <CardHeader className="items-center gap-0 px-5 pt-4 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="tone-chip grid size-8 shrink-0 place-items-center rounded-lg">
                  <ChartColumn aria-hidden="true" className="size-4" />
                </span>
                <CardTitle className="text-sm font-semibold">Keuangan</CardTitle>
              </div>
              <CardAction className="flex items-center gap-1.5">
                <Badge variant="secondary" className="tone-chip numeric font-semibold">
                  {formatShare(paidShare)}
                </Badge>
                <ArrowUpRight aria-hidden="true" className="size-4 text-muted-foreground" />
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-3 px-5 pb-4">
              <div className="grid gap-1.5">
                <Money value={paidValue} className="text-base font-bold text-foreground" />
                <Meter tone="terbayar" value={paidShare} label="Realisasi terbayar" />
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-muted-foreground">
                  Top: <strong className="font-medium text-foreground">{topPlant?.name ?? "—"}</strong>
                </span>
                {topPlant && BigInt(topPlant.value) > 0 && (
                  <Money value={topPlant.value} className="shrink-0 font-semibold text-muted-foreground" />
                )}
              </div>
            </CardContent>
          </Link>
        </TonedCard>

        {/* 3. Dokumen & Daftar PO */}
        <TonedCard tone="invoicing" className="card-interactive min-w-0 gap-0 p-0">
          <Link href={base + "/projects" + query} className="flex h-full flex-col">
            <CardHeader className="items-center gap-0 px-5 pt-4 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="tone-chip grid size-8 shrink-0 place-items-center rounded-lg">
                  <ClipboardList aria-hidden="true" className="size-4" />
                </span>
                <CardTitle className="text-sm font-semibold">Dokumen &amp; Daftar PO</CardTitle>
              </div>
              <CardAction className="flex items-center gap-1.5">
                <Badge variant="secondary" className="tone-chip numeric font-semibold">
                  {formatShare(docOverallRatio)}
                </Badge>
                <ArrowUpRight aria-hidden="true" className="size-4 text-muted-foreground" />
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-3 px-5 pb-4">
              <Meter tone="invoicing" value={docOverallRatio} label="Kelengkapan dokumen" />
              <Separator />
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                {data.documents.map((doc) => (
                  <div key={doc.kind} className="flex items-center justify-between gap-1">
                    <span className="truncate text-muted-foreground">{kindLabels[doc.kind]}</span>
                    <span className="numeric font-semibold text-foreground">
                      {doc.uploaded}/{data.total.count}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Link>
        </TonedCard>

        {/* 4. Pengaturan & Akses */}
        <TonedCard tone="brand" className="card-interactive min-w-0 gap-0 p-0">
          <Link href={base + "/settings"} className="flex h-full flex-col">
            <CardHeader className="items-center gap-0 px-5 pt-4 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="tone-chip grid size-8 shrink-0 place-items-center rounded-lg">
                  <Settings aria-hidden="true" className="size-4" />
                </span>
                <CardTitle className="text-sm font-semibold">Pengaturan</CardTitle>
              </div>
              <CardAction className="flex items-center gap-1.5">
                <Badge variant="secondary" className="tone-chip numeric font-semibold">
                  {activePlantsCount}/{totalPlantsCount} plant
                </Badge>
                <ArrowUpRight aria-hidden="true" className="size-4 text-muted-foreground" />
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-3 px-5 pb-4">
              <Meter tone="brand" value={plantActiveRatio} label="Rasio plant aktif" />
              <Separator />
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">Portal Publik</span>
                <Badge
                  variant="outline"
                  className={
                    publicViewerEnabled
                      ? "border-paid/25 bg-paid-surface text-paid"
                      : "border-border bg-muted text-muted-foreground"
                  }
                >
                  {publicViewerEnabled ? "Aktif · /progress" : "Nonaktif"}
                </Badge>
              </div>
            </CardContent>
          </Link>
        </TonedCard>
      </div>
    </section>
  );
}
