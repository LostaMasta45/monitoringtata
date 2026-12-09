import { WorkspaceLink as Link } from "@/components/workspace-link";
import { ArrowUpRight, CheckCircle2, Clock3, Gauge, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { pageMember } from "@/lib/access";
import { formatDate, readFilters, urlFilters, type Search } from "@/lib/domain";
import { getDashboard, getWorkspaceFilters, listProjects } from "@/lib/project-queries";
import { SectionPanel, projectLink, scopeText, stageMeasure } from "@/components/admin-preview/dashboard";
import { Meter, TonedCard, formatShare, ratioOf } from "@/components/metric-display";
import { HealthBar, MilestoneStepper } from "@/components/progress-bars";
import { Alarm, Money } from "@/components/project-common";
import { WorkspacePageHeader } from "@/components/admin-preview/page-header";
import { QuickProgress } from "@/components/quick-progress";
import { cn } from "@/lib/utils";

export default async function Operations({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const base = "/cobaadmin/" + workspace;
  const member = await pageMember(workspace, base + "/operations" + urlFilters(raw));
  const filters = readFilters(raw);
  const scope = { ...filters, status: null, q: "", alarm: null, archived: false, view: "table", sort: "alarm", size: 25, page: 1 } as const;
  const [data, running, alarms] = await Promise.all([
    getDashboard(member, filters),
    listProjects(member, { ...scope, status: "berjalan", page: filters.page }),
    listProjects(member, { ...scope, alarm: "active" }),
    getWorkspaceFilters(member),
  ]);

  const runningTotal = stageMeasure(data, "berjalan").count;
  const safeCount = Math.max(0, runningTotal - data.critical.count - data.warning.count);
  const criticalRatio = ratioOf(data.critical.count, runningTotal);
  const warningRatio = ratioOf(data.warning.count, runningTotal);
  const safeRatio = ratioOf(safeCount, runningTotal);

  const alarmPanelTone = data.critical.count > 0 ? "critical" : alarms.totalCount > 0 ? "bap" : "terbayar";

  return (
    <>
      <WorkspacePageHeader
        section="operations"
        m={member}
        title="Progres & Alarm"
        description={scopeText(filters, data)}
        helperText="Kritis = lewat deadline BAP. Peringatan = sisa waktu ≤ 7 hari. Aman = sesuai jadwal."
        raw={raw}
      />

      <section aria-label="Indikator operasional" className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TonedCard tone="berjalan" className="card-interactive gap-0 p-0">
          <Link href={projectLink(base, raw, { status: "berjalan" })} className="flex min-h-full flex-col gap-3 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="tone-label inline-flex items-center gap-1.5 text-xs font-semibold">
                <Gauge aria-hidden="true" className="size-3.5" />
                Progres Rata-rata
              </span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            </div>
            <span className="numeric text-2xl leading-none font-bold text-foreground sm:text-3xl">
              {data.runningAverage === null ? "—" : `${data.runningAverage}%`}
            </span>
            <div className="mt-auto grid gap-2 pt-1">
              <span className="numeric text-xs text-muted-foreground">{runningTotal} PO berjalan</span>
              <Meter tone="berjalan" value={data.runningAverage ?? 0} label="Rata-rata progres lapangan" />
            </div>
          </Link>
        </TonedCard>

        <TonedCard tone="critical" className="card-interactive gap-0 p-0">
          <Link href={projectLink(base, raw, { alarm: "critical" })} className="flex min-h-full flex-col gap-3 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="tone-label inline-flex items-center gap-1.5 text-xs font-semibold">
                <TriangleAlert aria-hidden="true" className="size-3.5" />
                Kritis
              </span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            </div>
            <span className="numeric text-2xl leading-none font-bold text-critical sm:text-3xl">{data.critical.count} PO</span>
            <div className="mt-auto grid gap-2 pt-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <Money value={data.critical.value} className="font-medium text-foreground/85" />
                <Badge variant="secondary" className="tone-chip numeric h-5 px-1.5 text-[11px] font-semibold">
                  {formatShare(criticalRatio)}
                </Badge>
              </div>
              <Meter tone="critical" value={criticalRatio} label="Porsi alarm kritis" />
            </div>
          </Link>
        </TonedCard>

        <TonedCard tone="bap" className="card-interactive gap-0 p-0">
          <Link href={projectLink(base, raw, { alarm: "warning" })} className="flex min-h-full flex-col gap-3 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="tone-label inline-flex items-center gap-1.5 text-xs font-semibold">
                <Clock3 aria-hidden="true" className="size-3.5" />
                Peringatan
              </span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            </div>
            <span className="numeric text-2xl leading-none font-bold text-foreground sm:text-3xl">{data.warning.count} PO</span>
            <div className="mt-auto grid gap-2 pt-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <Money value={data.warning.value} className="font-medium text-foreground/85" />
                <Badge variant="secondary" className="tone-chip numeric h-5 px-1.5 text-[11px] font-semibold">
                  {formatShare(warningRatio)}
                </Badge>
              </div>
              <Meter tone="bap" value={warningRatio} label="Porsi peringatan deadline" />
            </div>
          </Link>
        </TonedCard>

        <TonedCard tone="terbayar" className="gap-0 p-0">
          <div className="flex min-h-full flex-col gap-3 p-4 sm:p-5">
            <span className="tone-label inline-flex items-center gap-1.5 text-xs font-semibold">
              <CheckCircle2 aria-hidden="true" className="size-3.5" />
              Sesuai Jadwal
            </span>
            <span className="numeric text-2xl leading-none font-bold text-foreground sm:text-3xl">{safeCount} PO</span>
            <div className="mt-auto grid gap-2 pt-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">PO aman</span>
                <Badge variant="secondary" className="tone-chip numeric h-5 px-1.5 text-[11px] font-semibold">
                  {formatShare(safeRatio)}
                </Badge>
              </div>
              <Meter tone="terbayar" value={safeRatio} label="Porsi proyek aman" />
            </div>
          </div>
        </TonedCard>
      </section>



      <SectionPanel
        tone={alarmPanelTone}
        icon={
          alarms.totalCount > 0 ? (
            <TriangleAlert aria-hidden="true" className="size-4" />
          ) : (
            <CheckCircle2 aria-hidden="true" className="size-4" />
          )
        }
        title="Antrean Alarm"
        description={alarms.totalCount > 0 ? `${alarms.totalCount} PO perlu tindak lanjut` : "Semua jadwal aman"}
        action={
          alarms.totalCount > 0 && (
            <Button variant="outline" size="sm" className="h-8 gap-1 rounded-lg bg-card text-xs" asChild>
              <Link href={projectLink(base, raw, { alarm: "1" })}>
                Semua ({alarms.totalCount})
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            </Button>
          )
        }
      >
        {alarms.rows.length === 0 ? (
          <div className="flex items-center gap-2 px-5 py-5 text-sm font-medium text-paid">
            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
            Tidak ada alarm aktif.
          </div>
        ) : (
          <ul className="divide-y divide-border/70">
            {alarms.rows.slice(0, 8).map((project) => {
              const isCritical = project.alarm === "CRITICAL";
              return (
                <li key={project.id}>
                  <Link
                    href={base + "/projects/" + project.id + urlFilters(raw, { page: null, alarm: "1" })}
                    className={cn(
                      "grid min-h-16 gap-x-5 gap-y-2.5 px-5 py-3.5 transition-colors sm:grid-cols-[minmax(0,1.25fr)_minmax(9rem,0.8fr)_auto] sm:items-center",
                      isCritical ? "hover:bg-critical-surface/50" : "hover:bg-bap-surface/50",
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={cn("grid size-9 shrink-0 place-items-center rounded-lg", isCritical ? "bg-critical-surface text-critical" : "bg-bap-surface text-bap")}
                      ><TriangleAlert className="size-4" /></span>
                      <div className="grid min-w-0 gap-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-foreground [overflow-wrap:anywhere]">{project.po_number}</span>
                          <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                            {project.plant_name}
                          </span>
                        </div>
                        <span className="line-clamp-1 text-xs text-muted-foreground">{project.description}</span>
                      </div>
                    </div>

                    <div className="grid min-w-0 gap-1.5">
                      <div className="numeric flex items-baseline justify-between text-xs">
                        <span className="text-muted-foreground">BAP {formatDate(project.deadline_date)}</span>
                        <span className={cn("font-bold", isCritical ? "text-critical" : "text-bap")}>{project.progress}%</span>
                      </div>
                      <Meter
                        tone={isCritical ? "critical" : "bap"}
                        value={project.progress}
                        label={"Progres " + project.po_number}
                        className="h-2"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:justify-end">
                      <Alarm project={project} />
                      <ArrowUpRight aria-hidden="true" className="hidden size-4 shrink-0 text-muted-foreground sm:block" />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </SectionPanel>

      <Card className="card-surface min-w-0 gap-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Kesehatan Jadwal</h2>
          <Badge variant="secondary" className="numeric">{runningTotal} PO berjalan</Badge>
        </div>
        <HealthBar critical={data.critical.count} warning={data.warning.count} safe={safeCount} />
      </Card>

      <section aria-labelledby="running-heading" className="grid gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 id="running-heading">Proyek Berjalan</h2>
            <Badge variant="outline" className="numeric border-running/25 bg-running-surface text-running">
              {running.totalCount} PO
            </Badge>
          </div>
        </div>
        {!running.rows.length ? (
          <Card className="card-surface p-6 text-center text-sm text-muted-foreground">Tidak ada proyek berjalan.</Card>
        ) : (
          <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {running.rows.map((project) => {
              const cardTone = project.alarm === "CRITICAL" ? "critical" : project.alarm === "WARNING" ? "bap" : "berjalan";
              const detailHref = base + "/projects/" + project.id + urlFilters(raw, { page: null, status: "berjalan" });
              return (
                <TonedCard key={project.id} tone={cardTone} className="card-interactive flex min-w-0 flex-col gap-0 p-0">
                  <CardHeader className="gap-1.5 px-5 pt-4 pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <CardTitle className="text-[15px] font-bold tracking-tight [overflow-wrap:anywhere]">
                          <Link className="hover:text-primary hover:underline" href={detailHref}>
                            {project.po_number}
                          </Link>
                        </CardTitle>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {project.plant_name}
                          {project.pic && " · " + project.pic}
                        </p>
                      </div>
                      <Alarm project={project} />
                    </div>
                  </CardHeader>

                  <CardContent className="flex flex-1 flex-col gap-3.5 px-5 pb-4">
                    <p className="line-clamp-2 min-h-[2.5rem] text-sm leading-5 text-foreground/85 [overflow-wrap:anywhere]">
                      {project.description}
                    </p>

                    <div className="rounded-lg bg-muted/45 px-3 py-2.5">
                      <MilestoneStepper status={project.status} compact />
                    </div>

                    <div className="grid gap-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="numeric text-muted-foreground">Target BAP · {formatDate(project.deadline_date)}</span>
                        <span className="tone-label numeric text-sm font-bold">{project.progress}%</span>
                      </div>
                      <Meter value={project.progress} label={"Progres " + project.po_number} tone={cardTone} className="h-2" />
                    </div>

                    {member.admin ? (
                      <div className="mt-auto grid gap-3 pt-1">
                        <Separator />
                        <QuickProgress slug={workspace} project={project} detailHref={detailHref} />
                      </div>
                    ) : (
                      <div className="mt-auto flex justify-end border-t pt-3">
                        <Link href={detailHref} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                          Detail <ArrowUpRight aria-hidden="true" className="size-3.5" />
                        </Link>
                      </div>
                    )}
                  </CardContent>
                </TonedCard>
              );
            })}
          </div>
        )}
        {running.totalCount > 25 && (
          <div className="flex flex-wrap gap-2">
            {filters.page > 1 && (
              <Button variant="outline" size="sm" asChild>
                <Link href={base + "/operations" + urlFilters(raw, { page: String(filters.page - 1) })}>Sebelumnya</Link>
              </Button>
            )}
            {filters.page * 25 < running.totalCount && (
              <Button variant="outline" size="sm" asChild>
                <Link href={base + "/operations" + urlFilters(raw, { page: String(filters.page + 1) })}>Berikutnya</Link>
              </Button>
            )}
          </div>
        )}
      </section>
    </>
  );
}
