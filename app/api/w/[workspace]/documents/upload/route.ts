import { z } from "zod";
import { appOrigin,dbFailure,fail,handleError,limit,member,privilegedClient } from "@/lib/access";
import { kind,uuid,version } from "@/lib/domain";
import { inspectFile,MAX_FILE_BYTES } from "@/lib/file-format";
import { reply } from "@/lib/http";

export const runtime="nodejs";
const fields=z.object({id:uuid,kind,expectedVersion:z.coerce.number().pipe(version)});
const bucket="project-documents";
const maxBody=MAX_FILE_BYTES+128*1024;

async function readMultipart(request:Request) {
  if(!request.body || !request.headers.get("content-type")?.startsWith("multipart/form-data"))return null;
  const reader=request.body.getReader();
  const chunks:Uint8Array[]=[];
  let size=0;
  while(true){
    const {value,done}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>maxBody){await reader.cancel();return "too-large" as const;}
    chunks.push(value);
  }
  const body=new Uint8Array(size);
  let offset=0;
  for(const chunk of chunks){body.set(chunk,offset);offset+=chunk.byteLength;}
  return new Response(body,{headers:{"Content-Type":request.headers.get("content-type")!}}).formData().catch(()=>null);
}

async function handle(request:Request,{params}: {params:Promise<{workspace:string}>}) {
  try {
    if(request.headers.get("origin")!==appOrigin())return reply(fail("FORBIDDEN"));
    const {workspace}=await params;
    const m=await member(workspace,true);
    const length=Number(request.headers.get("content-length"));
    if(length>maxBody)return reply(fail("TOO_LARGE"));
    if(!await limit("upload",m.user.id,30))return reply(fail("RATE_LIMIT"));
    const form=await readMultipart(request);
    if(form==="too-large")return reply(fail("TOO_LARGE"));
    if(!form)return reply(fail("VALIDATION"));
    const input=fields.safeParse(Object.fromEntries(form));
    if(!input.success)return reply(fail("VALIDATION"));
    const {id,kind:docKind,expectedVersion}=input.data;
    const current=await m.db.from("projects").select("id,version").eq("workspace_id",m.workspace.id).eq("id",id).is("archived_at",null).maybeSingle();
    if(current.error)return reply(dbFailure(current.error));
    if(!current.data)return reply(fail("NOT_FOUND"));
    if(current.data.version!==expectedVersion)return reply(fail("CONFLICT"));
    const service=privilegedClient();
    const storage=service.storage.from(bucket);
    let fileInfo:ReturnType<typeof inspectFile>=null;
    let path:string|null=null;
    let bytes:number|null=null;
    if(request.method==="POST"){
      const file=form.get("file");
      if(!(file instanceof File))return reply(fail("INVALID_FILE"));
      if(file.size>MAX_FILE_BYTES)return reply(fail("TOO_LARGE"));
      const buffer=new Uint8Array(await file.arrayBuffer());
      fileInfo=inspectFile(file.name,file.type,buffer);
      if(!fileInfo)return reply(fail("INVALID_FILE"));
      path=m.workspace.id+"/"+id+"/"+crypto.randomUUID()+"."+fileInfo.extension;
      bytes=buffer.byteLength;
      const queued=await service.rpc("queue_document_cleanup",{path});
      if(queued.error)return reply(fail("SERVER"));
      const staged=await storage.upload(path,buffer,{contentType:fileInfo.mime,upsert:false,cacheControl:"0"});
      if(staged.error)return reply(fail("SERVER"));
    }
    const committed=await service.rpc("commit_project_document",{target:m.workspace.id,actor:m.user.id,project:id,expected:expectedVersion,doc_kind:docKind,path,filename:fileInfo?.name??null,mime:fileInfo?.mime??null,bytes});
    if(committed.error){
      // A transport failure can occur after a commit. Verify before deleting the staged object.
      if(path){
        const reference=await service.from("project_documents").select("id").eq("object_path",path).maybeSingle();
        if(reference.data || reference.error) await service.rpc("queue_document_cleanup",{path});
        else {
          const deleted=await storage.remove([path]);
          if(!deleted.error)await service.rpc("complete_document_cleanup",{paths:[path]});
        }
      }
      return reply(dbFailure(committed.error));
    }
    const result=z.object({version,oldPath:z.string().nullable(),document:z.unknown()}).parse(committed.data);
    if(path)await service.rpc("complete_document_cleanup",{paths:[path]});
    const queued=await service.rpc("pending_document_cleanup",{target:m.workspace.id});
    const paths=[...new Set([...(result.oldPath&&result.oldPath!==path?[result.oldPath]:[]),...(queued.data??[])])];
    if(paths.length){
      const cleanup=await storage.remove(paths);
      if(!cleanup.error)await service.rpc("complete_document_cleanup",{paths});
    }
    return reply({ok:true,data:{version:result.version,document:result.document}});
  } catch(error){return reply(handleError(error));}
}
export const POST=handle;
export const DELETE=handle;
