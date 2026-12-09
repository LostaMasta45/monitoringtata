import { pageMember } from "@/lib/access";
import { type Search,urlFilters } from "@/lib/domain";
import { getPlants } from "@/lib/project-queries";
import { POForm } from "@/components/po-form";
import { FormPageHeader } from "@/components/admin-preview/form-header";

export default async function NewPO({params,searchParams}: {params:Promise<{workspace:string}>;searchParams:Promise<Search>}) {
  const [{workspace},raw]=await Promise.all([params,searchParams]);
  const path="/cobaadmin/"+workspace+"/projects";
  const query=urlFilters(raw);
  const m=await pageMember(workspace,path+"/new"+query,true);
  return <><FormPageHeader title="Tambah PO" back={path+query}/><POForm slug={workspace} plants={await getPlants(m)} back={path+query} query={query}/></>;
}
