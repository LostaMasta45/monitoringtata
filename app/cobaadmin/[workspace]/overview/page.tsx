import { WorkspaceLink as Link } from "@/components/workspace-link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { redirect } from "next/navigation";
import { pageMember } from "@/lib/access";
import { formatDate, readFilters, urlFilters, type Search } from "@/lib/domain";
import { getDashboard, listProjects } from "@/lib/project-queries";
import { ExecutiveCards, WorkPriorities, SectionPanel, projectLink, scopeText } from "@/components/admin-preview/dashboard";
import { WorkspacePageHeader } from "@/components/admin-preview/page-header";
import { DeferredDashboardCharts as DashboardCharts } from "@/components/deferred-dashboard-charts";
import { Alarm, Money, StatusBadge } from "@/components/project-common";
import { Meter } from "@/components/metric-display";
import { DocIndicatorDots } from "@/components/progress-bars";

export default async function Overview({ params, searchParams }: {
  params: Promise<{ workspace: string }>; searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const base = "/cobaadmin/" + workspace;
  const m = await pageMember(workspace, base + "/overview" + urlFilters(raw));
  if (!m.admin) redirect(base + "/viewer" + urlFilters({ year: raw.year, plant: raw.plant }));
  const f = readFilters(raw);
  const [data, recent] = await Promise.all([
    getDashboard(m, f),
    listProjects(m, { ...f, sort: "po_date_desc", size: 25, page: 1, archived: false }),
  ]);
  return <>
    <WorkspacePageHeader section="overview" m={m} title="Ringkasan proyek" description={scopeText(f, data)} raw={raw} />
    <ExecutiveCards base={base} raw={raw} data={data} />
    <div className="preview-overview-work">
      <WorkPriorities base={base} raw={raw} data={data} />
      <SectionPanel title="PO terbaru" description={`${Math.min(5, recent.rows.length)} dari ${data.total.count} PO aktif`} action={
        <Button variant="ghost" size="sm" className="min-h-9" asChild><Link href={projectLink(base, raw, { sort: "po_date_desc" })}>Semua PO<ArrowUpRight aria-hidden="true" className="size-4" /></Link></Button>
      }>
        {recent.rows.length === 0 ? <div className="preview-empty"><p>Belum ada PO pada cakupan ini.</p><Link href={base + "/projects/new" + urlFilters(raw)}>Tambahkan PO pertama<ArrowUpRight aria-hidden="true" className="size-4" /></Link></div> :
          <ul className="preview-recent-list">{recent.rows.slice(0, 5).map(project => <li key={project.id}>
            <Link href={base + "/projects/" + project.id + urlFilters(raw)} className="preview-recent-row">
              <div className="preview-recent-info"><div><span className="font-semibold">{project.po_number}</span><StatusBadge status={project.status} /></div><p>{project.description}</p><span className="text-xs text-muted-foreground">{project.plant_name} · {formatDate(project.po_date)}</span></div>
              <div className="preview-recent-value"><Money value={project.po_value} /><Alarm project={project} /></div>
              <div className="preview-recent-progress"><span className="numeric">{project.progress}%</span><Meter tone={project.status} value={project.progress} label={"Progres " + project.po_number} /></div>
              <DocIndicatorDots uploaded={project.documents} />
            </Link>
          </li>)}</ul>}
      </SectionPanel>
    </div>
    <section className="preview-analytics" aria-label="Analisis portofolio"><div className="preview-section-caption"><h2>Analisis portofolio</h2><p>Distribusi nilai dan progres pada cakupan yang dipilih.</p></div><DashboardCharts key={String(f.year) + String(f.plant)} data={data} year={f.year} /></section>
  </>;
}
