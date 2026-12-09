import { redirect } from "next/navigation";
import { pageMember } from "@/lib/access";
import { readFilters, urlFilters, type Search } from "@/lib/domain";
import { getDashboard, getPlants, listProjects } from "@/lib/project-queries";
import { PublicProgressPortal } from "@/components/public-progress-portal";

export const metadata = { title: "Portal Viewer" };

export default async function ViewerPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const query = urlFilters(raw);
  const base = "/cobaadmin/" + workspace;
  const member = await pageMember(workspace, base + "/viewer" + query);
  if (member.role !== "viewer") redirect(base + "/overview" + urlFilters({ year: raw.year, plant: raw.plant }));

  const normalizedRaw: Search = raw.year ? raw : { ...raw, year: "all" };
  const filters = readFilters(normalizedRaw);

  const [dashboard, list, plants, yearResult] = await Promise.all([
    getDashboard(member, filters),
    listProjects(member, { ...filters, archived: false }),
    getPlants(member),
    member.db.rpc("project_years", { target: member.workspace.id }),
  ]);
  if (yearResult.error) throw new Error("Pilihan tahun tidak dapat dimuat.");

  return (
    <PublicProgressPortal
      workspaceName={member.workspace.name}
      basePath={base + "/viewer"}
      detailBasePath={base + "/projects"}
      raw={normalizedRaw}
      filters={filters}
      dashboard={dashboard}
      list={list}
      plants={plants}
      years={yearResult.data ?? []}
      showFinance={true}
      isPublic={false}
    />
  );
}
