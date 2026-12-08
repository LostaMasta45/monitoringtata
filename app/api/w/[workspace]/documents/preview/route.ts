import { z } from "zod";
import { dbFailure,fail,handleError,member,privilegedClient } from "@/lib/access";
import { kind,uuid } from "@/lib/domain";
import { privateHeaders,reply } from "@/lib/http";

const query=z.object({id:uuid,kind,download:z.literal("1").optional()});
export async function GET(request:Request,{params}: {params:Promise<{workspace:string}>}) {
  try {
    const {workspace}=await params;
    const m=await member(workspace);
    const input=query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if(!input.success)return reply(fail("VALIDATION"));
    const doc=await m.db.from("project_documents").select("object_path,original_name,content_type").eq("workspace_id",m.workspace.id).eq("project_id",input.data.id).eq("kind",input.data.kind).maybeSingle();
    if(doc.error)return reply(dbFailure(doc.error));
    if(!doc.data)return reply(fail("NOT_FOUND"));
    const {data,error}=await privilegedClient().storage.from("project-documents").createSignedUrl(doc.data.object_path,60,{download:input.data.download ? doc.data.original_name : false});
    if(error||!data)return reply(fail("SERVER"));
    if(input.data.download)return new Response(null,{status:303,headers:{...privateHeaders,Location:data.signedUrl}});
    return reply({ok:true,data:{url:data.signedUrl,name:doc.data.original_name,mime:doc.data.content_type}});
  } catch(error){return reply(handleError(error));}
}
