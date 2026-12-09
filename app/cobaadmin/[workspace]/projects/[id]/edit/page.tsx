import { notFound } from "next/navigation";
import { pageMember } from "@/lib/access";
import { projectDetail,getPlants } from "@/lib/project-queries";
import { uuid,urlFilters,type Search } from "@/lib/domain";
import { POForm } from "@/components/po-form";
import { FormPageHeader } from "@/components/admin-preview/form-header";

export default async function Edit({params,searchParams}: {params:Promise<{workspace:string;id:string}>;searchParams:Promise<Search>}) {
  const [{workspace,id},raw]=await Promise.all([params,searchParams]);
  if(!uuid.safeParse(id).success)notFound();
  const path="/cobaadmin/"+workspace+"/projects/"+id;
  const query=urlFilters(raw);
  const m=await pageMember(workspace,path+"/edit"+query,true);
  const [data,plants]=await Promise.all([projectDetail(m,id,1),getPlants(m)]);
  if(!data||data.project.archived_at)notFound();
  return <><FormPageHeader title={"Edit "+data.project.po_number} back={path+query}/><POForm slug={workspace} project={data.project} plants={plants} back={path+query} query={query}/></>;
}
