import { Check } from "lucide-react";
import { formatShare, ratioOf, type Tone } from "@/components/metric-display";
import { kindLabels, kinds, stageLabels, stages, type DocumentKind, type Stage } from "@/lib/domain-display";
import type { Dashboard } from "@/lib/project-queries";
import { cn } from "@/lib/utils";

const stageBarColors: Record<Stage, string> = {
  berjalan: "bg-running",
  bap: "bg-bap",
  invoicing: "bg-invoicing",
  terbayar: "bg-paid",
};

const stageDotColors: Record<Stage, string> = {
  berjalan: "bg-running",
  bap: "bg-bap",
  invoicing: "bg-invoicing",
  terbayar: "bg-paid",
};

const stageActiveNode: Record<Stage, string> = {
  berjalan: "border-running bg-running text-white ring-4 ring-running/20",
  bap: "border-bap bg-bap text-white ring-4 ring-bap/20",
  invoicing: "border-invoicing bg-invoicing text-white ring-4 ring-invoicing/20",
  terbayar: "border-paid bg-paid text-white ring-4 ring-paid/20",
};

const stageActiveText: Record<Stage, string> = {
  berjalan: "text-running font-semibold",
  bap: "text-bap font-semibold",
  invoicing: "text-invoicing font-semibold",
  terbayar: "text-paid font-semibold",
};

export function PipelineBar({
  data,
  basis = "value",
  showLegend = true,
  className,
}: {
  data: Dashboard;
  basis?: "value" | "count";
  showLegend?: boolean;
  className?: string;
}) {
  const shares = data.stages.map((s) => ({
    status: s.status,
    count: s.count,
    ratio: ratioOf(s[basis], data.total[basis]),
  }));
  const totalRatio = shares.reduce((sum, s) => sum + s.ratio, 0);

  return (
    <div className={cn("grid gap-2.5", className)}>
      <div
        className="flex h-2 w-full overflow-hidden rounded-full bg-secondary"
        role="img"
        aria-label={
          totalRatio
            ? shares.map((s) => `${stageLabels[s.status]} ${formatShare(s.ratio)}`).join(", ")
            : "Belum ada data PO"
        }
      >
        {shares
          .filter((s) => s.ratio > 0)
          .map((s) => (
            <span
              key={s.status}
              className={cn(stageBarColors[s.status], "transition-all duration-300 first:rounded-l-full last:rounded-r-full")}
              style={{ width: `${(s.ratio / totalRatio) * 100}%` }}
            />
          ))}
      </div>
      {showLegend && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
          {shares.map((s) => (
            <span key={s.status} className="inline-flex items-center gap-1.5 text-muted-foreground">
              <span className={cn("size-2 shrink-0 rounded-full", stageDotColors[s.status])} aria-hidden="true" />
              <span className="font-medium text-foreground">{stageLabels[s.status]}</span>
              <span className="numeric">{s.count} PO</span>
              <span className="numeric text-muted-foreground">({formatShare(s.ratio)})</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function HealthBar({
  critical,
  warning,
  safe,
  className,
}: {
  critical: number;
  warning: number;
  safe: number;
  className?: string;
}) {
  const total = critical + warning + safe;
  const items = [
    { key: "critical", label: "Kritis", count: critical, color: "bg-critical", text: "text-critical" },
    { key: "warning", label: "Peringatan", count: warning, color: "bg-bap", text: "text-bap" },
    { key: "safe", label: "Aman", count: safe, color: "bg-paid", text: "text-paid" },
  ];

  return (
    <div className={cn("grid gap-2.5", className)}>
      <div
        className="flex h-2 w-full overflow-hidden rounded-full bg-secondary"
        role="img"
        aria-label={total ? `Kesehatan jadwal: Kritis ${critical}, Peringatan ${warning}, Aman ${safe}` : "Belum ada proyek berjalan"}
      >
        {total > 0 &&
          items
            .filter((i) => i.count > 0)
            .map((i) => (
              <span
                key={i.key}
                className={cn(i.color, "transition-all duration-300")}
                style={{ width: `${(i.count / total) * 100}%` }}
              />
            ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
        {items.map((i) => (
          <span key={i.key} className="inline-flex items-center gap-1.5">
            <span className={cn("size-2 shrink-0 rounded-full", i.color)} aria-hidden="true" />
            <span className="font-medium text-foreground">{i.label}</span>
            <span className={cn("numeric font-semibold", i.text)}>{i.count}</span>
            <span className="numeric text-muted-foreground">({formatShare(ratioOf(i.count, total))})</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function ComparisonBar({
  label,
  sublabel,
  valueText,
  ratio,
  tone = "berjalan",
}: {
  label: string;
  sublabel?: string;
  valueText: string;
  ratio: number;
  tone?: Tone;
}) {
  const clamped = Math.max(0, Math.min(100, ratio));
  return (
    <div data-tone={tone} className="grid gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <div className="min-w-0">
          <span className="font-medium text-foreground">{label}</span>
          {sublabel && <span className="ml-1.5 text-muted-foreground">{sublabel}</span>}
        </div>
        <span className="numeric shrink-0 font-semibold text-foreground">{valueText}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${clamped}%`, backgroundColor: "var(--tone-accent)" }}
        />
      </div>
    </div>
  );
}

export function MilestoneStepper({ status, compact = false }: { status: Stage; compact?: boolean }) {
  const currentIndex = stages.indexOf(status);
  const progressPercent = (currentIndex / (stages.length - 1)) * 100;

  return (
    <div className={cn("relative", compact ? "py-1" : "py-1.5")} aria-label="Tahapan proyek">
      {/* Centered continuous connector track */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute right-[12.5%] left-[12.5%] h-0.5 -translate-y-1/2 overflow-hidden rounded-full bg-border",
          compact ? "top-[14px]" : "top-[18px]",
        )}
      >
        <div
          className="h-full rounded-full bg-paid transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <ol className="relative z-10 grid grid-cols-4 gap-1">
        {stages.map((step, index) => {
          const done = index < currentIndex || status === "terbayar";
          const active = index === currentIndex && status !== "terbayar";
          return (
            <li key={step} className="flex min-w-0 flex-col items-center gap-1.5 text-center">
              <span
                className={cn(
                  "numeric flex shrink-0 items-center justify-center rounded-full border font-semibold leading-none transition-colors",
                  compact ? "size-5 text-[10px]" : "size-6 text-[11px]",
                  done && "border-paid bg-paid text-white",
                  active && stageActiveNode[step],
                  !done && !active && "border-border bg-card text-muted-foreground",
                )}
                aria-current={active ? "step" : undefined}
              >
                {done ? <Check className={compact ? "size-3" : "size-3.5"} strokeWidth={3} /> : index + 1}
              </span>
              <span
                className={cn(
                  "w-full truncate leading-tight",
                  compact ? "text-[10px]" : "text-[11px]",
                  active ? stageActiveText[step] : done ? "font-medium text-paid" : "text-muted-foreground",
                )}
              >
                {stageLabels[step]}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function DocIndicatorDots({ uploaded }: { uploaded: DocumentKind[] }) {
  const set = new Set(uploaded);
  return (
    <div className="inline-flex flex-wrap items-center gap-1" aria-label={`Kelengkapan dokumen ${uploaded.length} dari 4`}>
      {kinds.map((k) => {
        const ok = set.has(k);
        return (
          <span
            key={k}
            title={`${kindLabels[k]}: ${ok ? "Terunggah" : "Belum"}`}
            className={cn(
              "inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tracking-tight",
              ok
                ? "border-paid/25 bg-paid-surface text-paid"
                : "border-transparent bg-muted text-muted-foreground/75",
            )}
          >
            {k === "faktur" ? "FKT" : k === "invoice" ? "INV" : k.toUpperCase()}
          </span>
        );
      })}
    </div>
  );
}
