import { redirect } from "next/navigation";
import { pageMember } from "@/lib/access";
import { urlFilters, type Search } from "@/lib/domain";

export default async function CobaAdmin2WorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const query = urlFilters({ year: raw.year, plant: raw.plant });
  const base = `/cobaadmin2/${workspace}`;
  const m = await pageMember(workspace, base + query);
  redirect(base + (m.admin ? "/overview" : "/portal") + query);
}
