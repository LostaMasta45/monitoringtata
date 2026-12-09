import { redirect } from "next/navigation";
import { pageMember } from "@/lib/access";
import { urlFilters, type Search } from "@/lib/domain";

export default async function Workspace({ params, searchParams }: {
  params: Promise<{ workspace: string }>; searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const query = urlFilters({ year: raw.year, plant: raw.plant });
  const base = "/cobaadmin/" + workspace;
  const member = await pageMember(workspace, base + query);
  redirect(base + (member.admin ? "/overview" : "/viewer") + query);
}
