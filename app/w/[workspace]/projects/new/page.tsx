import { pageMember } from "@/lib/access";
import { type Search,urlFilters } from "@/lib/domain";
import { getPlants } from "@/lib/project-queries";
import { POForm } from "@/components/po-form";
import { PageHeading } from "@/components/project-common";

export default async function NewPO({params,searchParams}: {params:Promise<{workspace:string}>;searchParams:Promise<Search>}) {
  const [{workspace},raw]=await Promise.all([params,searchParams]);
  const path="/w/"+workspace+"/projects";
  const query=urlFilters(raw);
  const m=await pageMember(workspace,path+"/new"+query,true);
  return <><PageHeading title="Tambah PO"/><POForm slug={workspace} plants={await getPlants(m)} back={path+query} query={query}/></>;
}
