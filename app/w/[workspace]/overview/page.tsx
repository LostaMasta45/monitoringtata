import { WorkspaceLink as Link } from "@/components/workspace-link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { redirect } from "next/navigation";
import { pageMember } from "@/lib/access";
import { formatDate, readFilters, urlFilters, type Search } from "@/lib/domain";
import { getDashboard, getPlants, getProfile, listProjects } from "@/lib/project-queries";
import { AlarmStrip, ExecutiveCards, SectionPanel, projectLink, scopeText } from "@/components/dashboard-components";
import { DeferredDashboardCharts as DashboardCharts } from "@/components/deferred-dashboard-charts";
import { AdminWelcomeCard } from "@/components/admin-welcome-card";
import { CrossMenuSummary } from "@/components/cross-menu-summary";
import { ScopeFilters } from "@/components/scope-filters";
import { Alarm, Money, StatusBadge } from "@/components/project-common";
import { Meter } from "@/components/metric-display";
import { DocIndicatorDots } from "@/components/progress-bars";

export default async function Overview({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const base = "/w/" + workspace;
  const m = await pageMember(workspace, base + "/overview" + urlFilters(raw));
  if (!m.admin) redirect(base + "/viewer" + urlFilters({ year: raw.year, plant: raw.plant }));
  const f = readFilters(raw);

  const [data, plants, yearsRes, recent, profileRes] = await Promise.all([
    getDashboard(m, f),
    getPlants(m),
    m.db.rpc("project_years", { target: m.workspace.id }),
    listProjects(m, { ...f, sort: "po_date_desc", size: 25, page: 1, archived: false }),
    getProfile(m),
  ]);
  if (yearsRes.error) throw new Error("Pilihan tahun tidak dapat dimuat.");

  const displayName =
    profileRes?.display_name?.trim() || (m.user.email ? m.user.email.split("@")[0] : "Admin AJM");
  const activePlantsCount = plants.filter((p) => p.active).length;

  return (
    <>
      <AdminWelcomeCard
        displayName={displayName}
        workspaceName={m.workspace.name}
        scopeLabel={scopeText(f, data)}
        createHref={base + "/projects/new" + urlFilters(raw)}
        operationsHref={base + "/operations" + urlFilters({ year: raw.year, plant: raw.plant })}
        data={data}
        publicEnabled={m.workspace.public_viewer_enabled}
      />

      <Card className="card-surface min-w-0 gap-0 px-4 py-3 sm:px-5">
        <ScopeFilters plants={plants} years={yearsRes.data ?? []} selection={f} />
      </Card>

      <AlarmStrip base={base} raw={raw} data={data} />

      <ExecutiveCards base={base} raw={raw} data={data} />

      <CrossMenuSummary
        base={base}
        raw={raw}
        data={data}
        activePlantsCount={activePlantsCount}
        totalPlantsCount={plants.length}
        publicViewerEnabled={m.workspace.public_viewer_enabled}
      />

      <DashboardCharts key={String(f.year) + String(f.plant)} data={data} year={f.year} />

      <SectionPanel
        title="PO Terbaru"
        description={`${Math.min(5, recent.rows.length)} dari ${data.total.count} PO aktif`}
        action={
          <Button variant="outline" size="sm" className="h-8 rounded-lg" asChild>
            <Link href={projectLink(base, raw, { sort: "po_date_desc" })}>
              Semua PO <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </Button>
        }
      >
        {recent.rows.length === 0 ? (
          <p className="px-5 py-6 text-sm text-muted-foreground">Belum ada PO pada filter ini.</p>
        ) : (
          <ul className="divide-y px-5">
            {recent.rows.slice(0, 5).map((project) => (
              <li key={project.id}>
                <Link
                  href={base + "/projects/" + project.id + urlFilters(raw)}
                  className="grid min-w-0 gap-x-4 gap-y-2 rounded-lg px-1 py-3.5 transition-colors duration-150 hover:bg-muted/60 lg:grid-cols-[minmax(0,1.4fr)_minmax(9rem,0.9fr)_auto_auto] lg:items-center"
                >
                  <div className="grid min-w-0 gap-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground [overflow-wrap:anywhere]">{project.po_number}</span>
                      <StatusBadge status={project.status} />
                    </div>
                    <span className="line-clamp-1 text-sm text-foreground/85">{project.description}</span>
                    <span className="numeric text-xs text-muted-foreground">
                      {project.plant_name}
                      {project.pic ? " · " + project.pic : ""} · {formatDate(project.po_date)}
                    </span>
                  </div>

                  <div className="grid min-w-0 gap-1.5">
                    <div className="numeric flex justify-between gap-2 text-xs text-muted-foreground">
                      <span>Progres</span>
                      <span className="font-semibold text-foreground">{project.progress}%</span>
                    </div>
                    <Meter tone={project.status} value={project.progress} label={"Progres " + project.po_number} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-end lg:gap-1">
                    <Money value={project.po_value} className="text-sm font-semibold" />
                    <Alarm project={project} />
                  </div>

                  <div className="flex items-center justify-start lg:justify-end">
                    <DocIndicatorDots uploaded={project.documents} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </SectionPanel>
    </>
  );
}
