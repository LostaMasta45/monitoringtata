import { WorkspaceLink as Link } from "@/components/workspace-link";
import { ArrowUpRight, FileCheck2, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Money, StatusBadge } from "@/components/project-common";
import { TonedCard, Meter, formatShare, ratioOf, type Tone } from "@/components/metric-display";
import { kindLabels, stageLabels, urlFilters, type Filters, type Search, type Stage } from "@/lib/domain-display";
import type { Dashboard } from "@/lib/project-queries";
import { cn } from "@/lib/utils";

export function projectLink(base: string, raw: Search, local: Record<string, string | null> = {}) {
  const { year, plant } = raw;
  return base + "/projects" + urlFilters({ year, plant }, local);
}

export function scopeText(filters: Filters, data: Dashboard) {
  const year = filters.year ? String(filters.year) : "Semua tahun";
  const plant = filters.plant ? data.plants.find((item) => item.id === filters.plant)?.name ?? "Plant terpilih" : "Semua plant";
  return year + " · " + plant;
}

export function MeasureCard({
  label,
  value,
  count,
  href,
  tone = "brand",
  total,
}: {
  label: string;
  description?: string;
  value: string;
  count: number;
  href: string;
  tone?: Tone;
  total?: string;
}) {
  const share = total === undefined ? undefined : ratioOf(value, total);

  return (
    <TonedCard tone={tone} className="card-interactive gap-0 p-0">
      <Link href={href} className="flex min-h-full flex-col gap-3 rounded-xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="tone-label text-xs font-semibold">{label}</span>
          <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </div>
        <Money value={value} className="min-w-0 text-xl leading-7 font-bold tracking-tight text-foreground sm:text-2xl" />
        <div className="mt-auto grid gap-2 pt-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="numeric font-medium text-muted-foreground">{count} PO</span>
            {share !== undefined && (
              <Badge variant="secondary" className="tone-chip numeric h-5 px-1.5 text-[11px] font-semibold">
                {formatShare(share)}
              </Badge>
            )}
          </div>
          {share !== undefined && <Meter tone={tone} value={share} label={"Porsi nilai " + label} />}
        </div>
      </Link>
    </TonedCard>
  );
}

export function stageMeasure(data: Dashboard, status: Stage) {
  return data.stages.find((item) => item.status === status) ?? { status, count: 0, value: "0" };
}

const distributionFills: Record<Stage, string> = {
  berjalan: "bg-running",
  bap: "bg-bap",
  invoicing: "bg-invoicing",
  terbayar: "bg-paid",
};

export function DistributionBar({
  data,
  basis = "value",
  className,
}: {
  data: Dashboard;
  basis?: "value" | "count";
  className?: string;
}) {
  const shares = data.stages.map((stage) => ({ status: stage.status, ratio: ratioOf(stage[basis], data.total[basis]) }));
  const total = shares.reduce((sum, stage) => sum + stage.ratio, 0);
  return (
    <div
      className={cn("flex h-1.5 overflow-hidden rounded-full bg-secondary", className)}
      role="img"
      aria-label={
        total
          ? (basis === "count" ? "Jumlah PO per tahap. " : "Nilai PO per tahap. ") +
            shares.map(({ status, ratio }) => stageLabels[status] + " " + formatShare(ratio)).join(", ")
          : "Belum ada PO dalam cakupan ini"
      }
    >
      {shares
        .filter((stage) => stage.ratio > 0)
        .map(({ status, ratio }) => (
          <span
            aria-hidden="true"
            key={status}
            className={distributionFills[status]}
            style={{ width: (ratio / total) * 100 + "%" }}
          />
        ))}
    </div>
  );
}

export function ExecutiveCards({ base, raw, data }: { base: string; raw: Search; data: Dashboard }) {
  return (
    <section aria-label="Indikator ringkasan" className="grid min-w-0 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <TonedCard tone="brand" className="card-interactive gap-0 p-0">
        <Link href={projectLink(base, raw)} className="flex min-h-full flex-col gap-3 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="tone-label text-xs font-semibold">Total PO Masuk</span>
            <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          </div>
          <Money value={data.total.value} className="min-w-0 text-xl leading-7 font-bold tracking-tight text-foreground sm:text-2xl" />
          <div className="mt-auto grid gap-2 pt-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="numeric font-medium text-muted-foreground">{data.total.count} PO aktif</span>
              <Badge variant="secondary" className="tone-chip numeric h-5 px-1.5 text-[11px] font-semibold">
                100%
              </Badge>
            </div>
            <DistributionBar data={data} />
          </div>
        </Link>
      </TonedCard>

      <TonedCard tone="berjalan" className="gap-0 p-0">
        <div className="flex items-center justify-between px-4 pt-4 pb-1 sm:px-5">
          <span className="tone-label text-xs font-semibold">Operasional &amp; BAP</span>
        </div>
        <div className="grid divide-y px-4 pb-2 sm:px-5">
          {(["berjalan", "bap"] as const).map((status) => {
            const measure = stageMeasure(data, status);
            const share = ratioOf(measure.value, data.total.value);
            return (
              <Link href={projectLink(base, raw, { status })} key={status} className="grid gap-1.5 py-2.5 transition-opacity hover:opacity-80">
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={status} />
                  <span className="numeric text-xs text-muted-foreground">
                    {measure.count} PO · {formatShare(share)}
                  </span>
                </div>
                <Money value={measure.value} className="text-sm font-semibold text-foreground" />
                <Meter tone={status} value={share} label={"Porsi " + stageLabels[status]} />
              </Link>
            );
          })}
        </div>
      </TonedCard>

      <MeasureCard
        label="Antrean Invoicing"
        {...stageMeasure(data, "invoicing")}
        tone="invoicing"
        total={data.total.value}
        href={projectLink(base, raw, { status: "invoicing" })}
      />
      <MeasureCard
        label="Total Terbayar"
        {...stageMeasure(data, "terbayar")}
        tone="terbayar"
        total={data.total.value}
        href={projectLink(base, raw, { status: "terbayar" })}
      />
    </section>
  );
}

export function AlarmStrip({ base, raw, data }: { base: string; raw: Search; data: Dashboard }) {
  if (!data.critical.count && !data.warning.count) return null;
  return (
    <TonedCard tone={data.critical.count ? "critical" : "bap"} className="card-interactive gap-0 p-0">
      <Link
        href={projectLink(base, raw, { alarm: "1" })}
        className="flex min-h-12 flex-wrap items-center gap-2.5 rounded-xl px-4 py-2.5 sm:px-5"
      >
        <span className="tone-chip grid size-7 shrink-0 place-items-center rounded-lg">
          <TriangleAlert aria-hidden="true" className="size-3.5" />
        </span>
        <span className="text-sm font-semibold text-foreground">Alarm Proyek</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {data.critical.count > 0 && (
            <Badge variant="outline" className="numeric border-critical/25 bg-critical-surface text-critical">
              {data.critical.count} Kritis
            </Badge>
          )}
          {data.warning.count > 0 && (
            <Badge variant="outline" className="numeric border-bap/25 bg-bap-surface text-bap">
              {data.warning.count} Peringatan
            </Badge>
          )}
        </div>
        <span className="tone-label ml-auto inline-flex items-center gap-1 text-xs font-semibold">
          Tinjau <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </span>
      </Link>
    </TonedCard>
  );
}

const documentTones = { po: "berjalan", bap: "bap", invoice: "invoicing", faktur: "terbayar" } as const;

export function DocumentCounts({ data }: { data: Dashboard }) {
  return (
    <section aria-label="Kelengkapan dokumen" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {data.documents.map((doc) => {
        const tone = documentTones[doc.kind];
        const label = kindLabels[doc.kind];
        const ratio = ratioOf(doc.uploaded, data.total.count);
        return (
          <TonedCard tone={tone} key={doc.kind} className="gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="tone-label truncate text-xs font-semibold">{label}</span>
              <span className="tone-chip grid size-7 shrink-0 place-items-center rounded-lg">
                <FileCheck2 aria-hidden="true" className="size-3.5" />
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="numeric text-xl leading-none font-bold text-foreground">
                {doc.uploaded}
                <span className="text-xs font-normal text-muted-foreground"> / {data.total.count}</span>
              </p>
              <Badge variant="secondary" className="tone-chip numeric h-5 px-1.5 text-[11px] font-semibold">
                {formatShare(ratio)}
              </Badge>
            </div>
            <Meter tone={tone} value={ratio} label={"Kelengkapan " + label} />
          </TonedCard>
        );
      })}
    </section>
  );
}

export function SectionPanel({
  title,
  description,
  action,
  icon,
  tone,
  children,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: Tone;
  children: React.ReactNode;
}) {
  const Shell = tone ? TonedCard : Card;
  const shellProps = tone ? { tone } : {};

  return (
    <Shell {...(shellProps as { tone: Tone })} className={cn(!tone && "card-surface", "min-w-0 gap-0 overflow-hidden p-0")}>
      <CardHeader className="items-center gap-1 border-b border-border/70 bg-muted/25 px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {icon && (
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-lg",
                tone ? "tone-chip" : "bg-muted text-muted-foreground",
              )}
            >
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <CardTitle className="text-sm font-semibold sm:text-[15px]">{title}</CardTitle>
            {description && <CardDescription className="text-xs">{description}</CardDescription>}
          </div>
        </div>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent className="p-0">{children}</CardContent>
    </Shell>
  );
}
