import { publicWorkspace } from "@/lib/access";
import { readFilters, type Search } from "@/lib/domain";
import { getPublicDashboard, getPublicPlants, getPublicYears, listPublicProjects } from "@/lib/project-queries";
import { PublicViewerShell } from "@/components/public-viewer-shell";
import { PublicProgressPortal } from "@/components/public-progress-portal";
import { PublicProgressState } from "@/components/public-progress-state";

export const metadata = {
  title: "Portal Progres Proyek",
};

export default async function PublicWorkspaceProgressPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const ctx = await publicWorkspace(workspace);
  if (ctx.status !== "OK") {
    return <PublicProgressState status={ctx.status} workspaceName={ctx.status === "DISABLED" ? ctx.workspace.name : undefined} />;
  }

  const normalizedRaw: Search = raw.year ? raw : { ...raw, year: "all" };
  const filters = readFilters(normalizedRaw);
  const basePath = `/progress/${workspace}`;

  const [dashboard, list, plants, years] = await Promise.all([
    getPublicDashboard(ctx, { year: filters.year, plant: filters.plant }),
    listPublicProjects(ctx, { ...filters, archived: false }),
    getPublicPlants(ctx),
    getPublicYears(ctx),
  ]);

  return (
    <PublicViewerShell
      workspaceName={ctx.workspace.name}
      slug={ctx.workspace.slug}
      revision={ctx.workspace.revision}
      homeHref={basePath}
    >
      <PublicProgressPortal
        workspaceName={ctx.workspace.name}
        basePath={basePath}
        detailBasePath={`${basePath}/projects`}
        raw={normalizedRaw}
        filters={filters}
        dashboard={dashboard}
        list={list}
        plants={plants}
        years={years}
        showFinance={ctx.workspace.public_show_finance}
      />
    </PublicViewerShell>
  );
}
