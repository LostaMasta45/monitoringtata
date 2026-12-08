import { fail,handleError,limit,member } from "@/lib/access";
import { projectSchema,readFilters,todayWib,uuid } from "@/lib/domain";
import { createCsv,createPdf,exportMeta } from "@/lib/export";
import { privateHeaders,reply } from "@/lib/http";
import { getPlants,listProjects } from "@/lib/project-queries";

export const runtime="nodejs";
export async function GET(request:Request,{params}: {params:Promise<{workspace:string;format:string}>}) {
  try {
    const {workspace,format}=await params;
    if(format!=="csv"&&format!=="pdf"&&format!=="png"&&format!=="jpeg")return reply(fail("NOT_FOUND"));
    const m=await member(workspace);
    const search=new URL(request.url).searchParams;
    const f=readFilters(Object.fromEntries(search));
    const projectId=search.get("project");
    if(projectId&&!uuid.safeParse(projectId).success)return reply(fail("VALIDATION"));
    if(f.archived&&!m.admin)return reply(fail("FORBIDDEN"));
    if(!await limit("export",m.user.id,12))return reply(fail("RATE_LIMIT"));
    const [list,plants]=await Promise.all([
      projectId ? (async()=>{
        const result=await m.db.rpc("project_detail",{target:m.workspace.id,project_id:projectId});
        if(result.error)throw new Error("Detail laporan tidak dapat dimuat.");
        if(!result.data)return {rows:[],totalCount:0,subtotal:"0"};
        const project=projectSchema.parse(result.data);
        return {rows:[project],totalCount:1,subtotal:project.po_value};
      })() : listProjects(m,f,true),getPlants(m),
    ]);
    if(!list.totalCount)return reply(fail("EMPTY"));
    const names=new Map(plants.map((p)=>[p.id,p.name]));
    const detail=projectId ? "Detail PO: "+list.rows[0].po_number+" | "+list.rows[0].plant_name : exportMeta(f,f.plant?names.get(f.plant)??"Plant terpilih":"Semua plant");
    let data: string | ArrayBuffer | Uint8Array<ArrayBuffer>;
    let mime: string;
    let extension: string=format;
    let pages: number | undefined;
    if(format==="png"||format==="jpeg"){
      const {createReportImages}=await import("@/lib/report-images");
      const image=await createReportImages(list.rows,list.subtotal,detail,names,format);
      data=new Uint8Array(image.data);mime=image.mime;extension=image.extension;pages=image.pages;
    }else{
      data=format==="csv"?createCsv(list.rows,list.subtotal,detail,names):await createPdf(list.rows,list.subtotal,detail,names);
      mime=format==="csv"?"text/csv; charset=utf-8":"application/pdf";
    }
    return new Response(data,{headers:{...privateHeaders,"Content-Type":mime,"Content-Disposition":'attachment; filename="ajm-po-'+todayWib()+"."+extension+'"',...(pages?{"X-Report-Pages":String(pages)}:{})}});
  }catch(error){
    if(error instanceof Error&&error.name==="ImageReportTooLarge")return reply(fail("REPORT_TOO_LARGE"));
    return reply(handleError(error));
  }
}
