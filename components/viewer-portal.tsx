import { WorkspaceLink as Link } from "@/components/workspace-link";
import { ArrowRight, ArrowUpRight, CircleCheck, Clock3, FileText, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DistributionBar, SectionPanel, projectLink } from "@/components/dashboard-components";
import { Money, StatusBadge } from "@/components/project-common";
import { Meter, TonedCard, ratioOf } from "@/components/metric-display";
import { formatDate, kindLabels, urlFilters, type Project, type Search } from "@/lib/domain-display";
import type { Dashboard } from "@/lib/project-queries";

type ViewerScope = { base: string; scope: Search };
type ViewerMetrics = ViewerScope & { data: Dashboard };

export function ViewerPortfolio({ base, scope, data }: ViewerMetrics) {
  return (
    <TonedCard tone="berjalan" className="gap-5 p-5 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 gap-1">
          <span className="tone-label text-xs font-semibold">Portofolio PO</span>
          <Money value={data.total.value} className="text-[clamp(1.5rem,3.5vw,2.25rem)] leading-tight font-bold tracking-tight" />
          <Badge variant="secondary" className="tone-chip numeric mt-0.5 w-fit font-semibold">
            {data.total.count} PO aktif
          </Badge>
        </div>
        <Button variant="outline" size="icon" asChild className="size-9 shrink-0 rounded-lg bg-card">
          <Link href={projectLink(base, scope)} aria-label="Buka seluruh portofolio PO">
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </Button>
      </header>

      <div className="mt-auto grid gap-3">
        <DistributionBar data={data} basis="count" className="h-2" />
        <ul aria-label="Komposisi portofolio PO" className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
          {data.stages.map((stage) => (
            <li key={stage.status} className="min-w-0">
              <Link
                href={projectLink(base, scope, { status: stage.status })}
                className="grid min-h-20 content-start gap-1.5 rounded-xl border bg-card px-3 py-2.5 transition-colors hover:bg-muted/60"
              >
                <span>
                  <StatusBadge status={stage.status} />
                </span>
                <Money value={stage.value} className="text-sm font-bold" />
                <span className="numeric text-[11px] text-muted-foreground">{stage.count} PO</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </TonedCard>
  );
}

export function ViewerAttention({ base, scope, data }: ViewerMetrics) {
  const alarms = [
    { key: "critical", label: "Kritis", summary: data.critical, Icon: TriangleAlert, tone: "critical" },
    { key: "warning", label: "Peringatan", summary: data.warning, Icon: Clock3, tone: "bap" },
  ] as const;
  const hasAlarms = data.critical.count > 0 || data.warning.count > 0;

  return (
    <TonedCard tone={data.critical.count > 0 ? "critical" : hasAlarms ? "bap" : "terbayar"} className="min-w-0 gap-0 p-0">
      <CardHeader className="border-b border-border/70 px-5 py-3.5">
        <CardTitle className="text-sm font-semibold">Perlu Perhatian</CardTitle>
      </CardHeader>
      <CardContent className="grid content-start gap-2.5 p-5">
        {hasAlarms ? (
          alarms.map(({ key, label, summary, Icon, tone }) => (
            <Link
              key={key}
              href={projectLink(base, scope, { alarm: key })}
              data-tone={tone}
              className="grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-(--tone-border) bg-(--tone-surface) px-3.5 py-2.5 transition-colors hover:border-(--tone-accent)"
            >
              <Icon aria-hidden="true" className="tone-label size-4" />
              <div className="grid min-w-0 gap-0.5">
                <span className="tone-label text-xs font-semibold">{label}</span>
                <Money value={summary.value} className="text-xs font-medium text-foreground/80" />
              </div>
              <span className="tone-label numeric text-lg font-bold" aria-label={summary.count + " PO"}>
                {summary.count}
              </span>
            </Link>
          ))
        ) : (
          <div className="flex min-h-14 items-center gap-2.5 rounded-xl border border-paid/25 bg-paid-surface px-3.5 py-2.5 text-sm font-medium text-paid">
            <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
            Semua jadwal aman
          </div>
        )}
        <Button asChild variant="ghost" size="sm" className="mt-1 h-9 justify-start px-1 text-xs font-semibold text-primary">
          <Link href={base + "/operations" + urlFilters(scope)}>
            Progres &amp; Alarm <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </Button>
      </CardContent>
    </TonedCard>
  );
}

export function ViewerProjects({ base, scope, projects }: ViewerScope & { projects: Project[] }) {
  return (
    <SectionPanel
      tone="brand"
      title="PO Terbaru"
      action={
        <Button asChild variant="outline" size="sm" className="h-8 gap-1 rounded-lg bg-card text-xs">
          <Link href={projectLink(base, scope, { sort: "po_date_desc" })}>
            Semua PO <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </Button>
      }
    >
      {projects.length ? (
        <ul className="divide-y divide-border/70">
          {projects.map((project) => (
            <li key={project.id}>
              <Link
                href={base + "/projects/" + project.id + urlFilters(scope)}
                className="grid min-w-0 gap-x-4 gap-y-2 px-5 py-3.5 transition-colors hover:bg-muted/50 sm:grid-cols-[minmax(0,1.3fr)_minmax(7rem,0.8fr)_auto] sm:items-center"
              >
                <div className="grid min-w-0 gap-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold [overflow-wrap:anywhere]">{project.po_number}</span>
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">{project.plant_name}</span>
                  </div>
                  <span className="line-clamp-1 text-xs text-muted-foreground">{project.description}</span>
                </div>
                <div className="grid min-w-0 gap-1.5">
                  <span className="numeric flex justify-between gap-2 text-xs text-muted-foreground">
                    <span>{formatDate(project.po_date)}</span>
                    <span className="font-semibold text-foreground">{project.progress}%</span>
                  </span>
                  <Meter tone={project.status} value={project.progress} label={"Progres " + project.po_number} />
                </div>
                <div className="flex justify-start sm:justify-end">
                  <StatusBadge status={project.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-5 py-6 text-sm text-muted-foreground">Belum ada PO.</p>
      )}
    </SectionPanel>
  );
}

const tones = { po: "berjalan", bap: "bap", invoice: "invoicing", faktur: "terbayar" } as const;

export function ViewerDocuments({ base, scope, data }: ViewerMetrics) {
  return (
    <SectionPanel
      tone="invoicing"
      icon={<FileText className="size-4" aria-hidden="true" />}
      title="Dokumen"
      action={
        <Button asChild variant="ghost" size="sm" className="h-8 gap-1 text-xs font-semibold text-primary">
          <Link href={projectLink(base, scope)}>
            Semua <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </Button>
      }
    >
      <ul className="grid gap-3.5 p-5">
        {data.documents.map((doc) => (
          <li key={doc.kind} className="grid gap-1.5">
            <div className="flex justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">{kindLabels[doc.kind]}</span>
              <span className="numeric shrink-0 font-semibold text-muted-foreground">
                {doc.uploaded}/{data.total.count}
              </span>
            </div>
            <Meter tone={tones[doc.kind]} value={ratioOf(doc.uploaded, data.total.count)} label={"Kelengkapan " + kindLabels[doc.kind]} />
          </li>
        ))}
      </ul>
    </SectionPanel>
  );
}
