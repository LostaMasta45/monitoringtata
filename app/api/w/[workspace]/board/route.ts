import { member,handleError,fail } from "@/lib/access";
import { readFilters } from "@/lib/domain";
import { reply } from "@/lib/http";
import { listProjects } from "@/lib/project-queries";

export async function GET(request:Request,{params}: {params:Promise<{workspace:string}>}) {
  try {
    const {workspace}=await params;
    const m=await member(workspace);
    const f=readFilters(Object.fromEntries(new URL(request.url).searchParams));
    if(!f.status)return reply(fail("VALIDATION"));
    return reply({ok:true,data:await listProjects(m,{...f,size:25,archived:false})});
  }catch(error){return reply(handleError(error));}
}
