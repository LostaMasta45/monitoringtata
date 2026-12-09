import { redirect } from "next/navigation";
import { pageMember } from "@/lib/access";
import { readFilters, stages, urlFilters, type Search } from "@/lib/domain";
import { getDashboard, getWorkspaceFilters, listProjects } from "@/lib/project-queries";
import { DocumentCounts, scopeText } from "@/components/admin-preview/dashboard";
import { WorkspacePageHeader } from "@/components/admin-preview/page-header";
import { ProjectControls, ProjectTable } from "@/components/admin-preview/project-table";
import { POBoard } from "@/components/po-board";

export default async function Projects({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const base = "/cobaadmin/" + workspace;
  const m = await pageMember(workspace, base + "/projects" + urlFilters(raw));
  const f = readFilters(raw);
  if (!m.admin && f.archived) redirect("/access-denied");
  if (f.view === "board" && f.archived) redirect(base + "/projects" + urlFilters(raw, { archived: null }));

  const [dashboard, list, columns] = await Promise.all([
    getDashboard(m, f),
    f.view === "table" ? listProjects(m, f) : null,
    f.view === "board"
      ? Promise.all(
          stages.map(async (stage) => ({
            stage,
            list:
              f.status && f.status !== stage
                ? { rows: [], totalCount: 0, subtotal: "0" }
                : await listProjects(m, { ...f, status: stage, page: 1, size: 25 }),
          })),
        )
      : null,
    getWorkspaceFilters(m),
  ]);
  if (list && f.page > Math.max(1, Math.ceil(list.totalCount / f.size))) {
    redirect(base + "/projects" + urlFilters(raw, { page: null }));
  }
  const count = list?.totalCount ?? columns?.reduce((sum, item) => sum + item.list.totalCount, 0) ?? 0;

  return (
    <>
      <WorkspacePageHeader
        section="projects"
        m={m}
        title="Daftar PO"
        description={scopeText(f, dashboard)}
        helperText="Kelola data PO, 4 berkas wajib (PO, BAP, Invoice, Faktur), mode Tabel/Kanban, dan ekspor CSV/PDF."
        raw={raw}
      />
      <DocumentCounts data={dashboard} />
      <ProjectControls admin={m.admin} base={base} raw={raw} f={f} count={count} />
      {list && <ProjectTable list={list} base={base} raw={raw} f={f} admin={m.admin} />}
      {columns && (
        <POBoard key={String(f.status)} columns={columns} slug={workspace} workspace={m.workspace.id} raw={raw} admin={m.admin} />
      )}
    </>
  );
}
