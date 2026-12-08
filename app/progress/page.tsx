import { publicWorkspace } from "@/lib/access";
import { readFilters, type Search } from "@/lib/domain";
import { getPublicDashboard, getPublicPlants, getPublicYears, listPublicProjects } from "@/lib/project-queries";
import { PublicViewerShell } from "@/components/public-viewer-shell";
import { PublicProgressPortal } from "@/components/public-progress-portal";
import { PublicProgressState } from "@/components/public-progress-state";

export const metadata = {
  title: "Portal Progres Proyek",
  description: "Pemantauan progres pekerjaan dan PO AJM secara real-time tanpa login.",
};

export default async function PublicProgressPage({ searchParams }: { searchParams: Promise<Search> }) {
  const raw = await searchParams;
  const ctx = await publicWorkspace();
  if (ctx.status !== "OK") {
    return <PublicProgressState status={ctx.status} workspaceName={ctx.status === "DISABLED" ? ctx.workspace.name : undefined} />;
  }

  // Default to "all" years on public progress portal if user hasn't picked a year, so all progress is immediately visible
  const normalizedRaw: Search = raw.year ? raw : { ...raw, year: "all" };
  const filters = readFilters(normalizedRaw);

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
      homeHref="/progress"
    >
      <PublicProgressPortal
        workspaceName={ctx.workspace.name}
        basePath="/progress"
        detailBasePath="/progress/projects"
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
