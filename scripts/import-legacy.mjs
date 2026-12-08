import {createHash,randomUUID} from "node:crypto";
import {open,readFile,realpath,stat,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {isAbsolute,relative,resolve} from "node:path";
import {parseArgs} from "node:util";
import {createClient} from "@supabase/supabase-js";
import {kindLabels,kinds,projectInput,stage} from "../lib/domain.ts";
import {inspectFile,MAX_FILE_BYTES} from "../lib/file-format.ts";

const plants = ["Mojokerto Factory","Karawang Factory","Head Office Sunter","Sales Branch"];
const hash=(bytes)=>createHash("sha256").update(bytes).digest("hex");

export function mappedId(workspace,sourceId) {
  const hex=hash(workspace+"\0"+sourceId);
  return hex.slice(0,8)+"-"+hex.slice(8,12)+"-5"+hex.slice(13,16)+"-8"+hex.slice(17,20)+"-"+hex.slice(20,32);
}

async function attachment(doc,root) {
  if(!doc || typeof doc!=="object")throw new Error("Metadata file tidak valid");
  const name=doc.name??doc.fileName;
  const declared=doc.type??doc.mimeType;
  if(typeof name!=="string"||typeof declared!=="string")throw new Error("Nama atau MIME file kosong");
  let bytes;
  if(typeof doc.dataUrl==="string"){
    if(doc.dataUrl.length>4*Math.ceil(MAX_FILE_BYTES/3)+100)throw new Error("File melebihi batas ukuran");
    const match=/^data:([a-z/]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(doc.dataUrl);
    if(!match || match[1]!==declared || match[2].length%4!==0)throw new Error("Data URL tidak valid");
    bytes=Buffer.from(match[2],"base64");
  } else if(typeof doc.path==="string" && root && !isAbsolute(doc.path)) {
    const path=await realpath(resolve(root,doc.path));
    const rel=relative(root,path);
    if(!rel||rel.startsWith("..")||isAbsolute(rel))throw new Error("Lokasi lampiran berada di luar direktori yang diizinkan");
    const metadata=await stat(path);
    if(!metadata.isFile()||metadata.size>MAX_FILE_BYTES)throw new Error("File tidak tersedia atau melebihi batas ukuran");
    bytes=await readFile(path);
  } else {
    throw new Error("Lampiran tidak tersedia sebagai data URL atau file lokal");
  }
  const format=inspectFile(name,declared,bytes);
  if(!format)throw new Error("Format atau ukuran lampiran tidak valid");
  const sha=hash(bytes);
  if(doc.sha256 && doc.sha256!==sha)throw new Error("Checksum lampiran berbeda");
  if(doc.size!=null && Number(doc.size)!==bytes.length)throw new Error("Ukuran lampiran berbeda dari metadata");
  let uploadedAt=null;
  if(doc.uploadedAt!=null && doc.uploadedAt!==""){
    const instant=typeof doc.uploadedAt==="number" || typeof doc.uploadedAt==="string" ? new Date(doc.uploadedAt) : null;
    if(!instant || !Number.isFinite(instant.getTime()) || instant.getTime()>Date.now())throw new Error("Tanggal unggah lampiran tidak valid");
    uploadedAt=instant.toISOString();
  }
  return {format,bytes,sha,uploadedAt};
}

export async function normalizeLegacy(source,workspace,knownPlants,root) {
  const sourceRows=Array.isArray(source)?source:source?.projects;
  if(!Array.isArray(sourceRows))throw new Error("Ekspor harus berisi daftar projects");
  const counts=new Map();
  const sourceCounts=new Map();
  for(const row of sourceRows){
    const key=typeof row?.poNumber==="string"?row.poNumber.trim().toLowerCase():"";
    counts.set(key,(counts.get(key)??0)+1);
    if(row?.id!=null){const id=String(row.id).trim();sourceCounts.set(id,(sourceCounts.get(id)??0)+1);}
  }
  const accepted=[];
  const rejected=[];
  for(const [index,row] of sourceRows.entries()){
    const errors=[];
    const files={};
    const missing=[];
    const changes=[];
    const legacyId=typeof row?.id==="string"||Number.isSafeInteger(row?.id)?String(row.id).trim():"";
    const poNumber=typeof row?.poNumber==="string"?row.poNumber.trim():"";
    if(!legacyId||legacyId.length>150)errors.push("ID legacy tidak valid");
    if(sourceCounts.get(legacyId)>1)errors.push("ID legacy ganda");
    if(poNumber && counts.get(poNumber.toLowerCase())>1)errors.push("Nomor PO ganda");
    const plantId=knownPlants.get(row?.plant);
    if(!plantId)errors.push("Plant tidak dikenal");
    const validStatus=stage.safeParse(row?.status);
    if(!validStatus.success)errors.push("Status tidak dikenal");
    const rawProgress=typeof row?.progress==="string"&&/^\d+$/.test(row.progress)?Number(row.progress):row?.progress;
    const normalizedProgress=row?.status!=="berjalan"&&validStatus.success?100:rawProgress;
    if(rawProgress!==normalizedProgress)changes.push("Progres tahap non-Berjalan dinormalisasi menjadi 100");
    const value=typeof row?.poValue==="string"?row.poValue:Number.isSafeInteger(row?.poValue)?String(row.poValue):"";
    const result=projectInput.safeParse({
      poNumber,plantId,description:row?.description,poValue:value,pic:row?.pic||null,notes:row?.notes||null,
      poDate:row?.poDate,deadlineDate:row?.deadlineDate,status:row?.status,progress:normalizedProgress,
      bapDate:row?.bapDate||null,invoiceDate:row?.invoiceDate||null,paidDate:row?.paidDate||null,confirmed:true,
    });
    if(!result.success) for(const issue of result.error.issues)errors.push(issue.path.join(".")+": "+issue.message);
    for(const kind of kinds){
      const doc=row?.documents?.[kind];
      if(!doc){missing.push(kind);continue;}
      try{files[kind]=await attachment(doc,root);}
      catch(error){errors.push(kindLabels[kind]+": "+(error.code?"File tidak dapat dibaca":error.message));}
    }
    if(errors.length)rejected.push({row:index+1,legacyId,poNumber,errors});
    else accepted.push({id:mappedId(workspace,legacyId),legacyId,plant:row.plant,payload:result.data,files,missing,changes});
  }
  return {accepted,rejected,count:sourceRows.length};
}

function summarize(result) {
  const groups={};
  let amount=0n;
  for(const item of result.accepted){
    const value=BigInt(item.payload.poValue);
    amount+=value;
    for(const [field,key] of [["status",item.payload.status],["year",item.payload.poDate.slice(0,4)],["plant",item.plant]]){
      groups[field]??={};
      const group=groups[field][key]??{count:0,value:"0"};
      groups[field][key]={count:group.count+1,value:String(BigInt(group.value)+value)};
    }
  }
  return {sourceCount:result.count,acceptedCount:result.accepted.length,rejectedCount:result.rejected.length,subtotal:String(amount),groups,
    mapping:result.accepted.map(item=>({id:item.id,legacyId:item.legacyId,poNumber:item.payload.poNumber,changes:item.changes,missing:item.missing,
      documents:Object.fromEntries(Object.entries(item.files).map(([kind,file])=>[kind,{sha256:file.sha,bytes:file.bytes.length,sourceUploadedAt:file.uploadedAt}]))})),
    rejected:result.rejected};
}

async function importOne(db,item,workspace,actor) {
  const row=await db.rpc("import_legacy_po",{target:workspace,actor,project:item.id,source_id:item.legacyId,payload:item.payload});
  if(row.error)return {legacyId:item.legacyId,error:row.error.code};
  const project=row.data.id;
  let version=row.data.version;
  const outcomes={};
  const bucket=db.storage.from("project-documents");
  for(const [kind,file] of Object.entries(item.files)){
    const existing=await db.from("project_documents").select("object_path").eq("workspace_id",workspace).eq("project_id",project).eq("kind",kind).maybeSingle();
    if(existing.error){outcomes[kind]="metadata_unavailable";continue;}
    if(existing.data){
      const current=await bucket.download(existing.data.object_path);
      outcomes[kind]=!current.error&&hash(Buffer.from(await current.data.arrayBuffer()))===file.sha?"reconciled":"existing_file_review";
      continue;
    }
    const path=workspace+"/"+project+"/"+randomUUID()+"."+file.format.extension;
    const queued=await db.rpc("queue_document_cleanup",{path});
    if(queued.error){outcomes[kind]="cleanup_queue_failed";continue;}
    const uploaded=await bucket.upload(path,file.bytes,{contentType:file.format.mime,upsert:false,cacheControl:"0"});
    if(uploaded.error){outcomes[kind]="upload_failed";continue;}
    const committed=await db.rpc("import_legacy_document",{target:workspace,actor,project,expected:version,doc_kind:kind,path,
      filename:file.format.name,mime:file.format.mime,bytes:file.bytes.length,source_uploaded_at:file.uploadedAt});
    if(committed.error){
      outcomes[kind]=committed.error.code==="PT409"?"existing_file_review":"commit_failed";
      continue;
    }
    version=committed.data.version;
    await db.rpc("complete_document_cleanup",{paths:[path]});
    outcomes[kind]="created";
  }
  return {legacyId:item.legacyId,project,created:row.data.created,documents:outcomes};
}

async function main() {
  const {values}=parseArgs({options:{input:{type:"string"},report:{type:"string"},attachments:{type:"string"},workspace:{type:"string",default:"ajm"},"apply-staging":{type:"boolean"}}});
  if(!values.input||!values.report)throw new Error("Gunakan --input dan --report");
  const root=values.attachments?await realpath(values.attachments):undefined;
  const source=JSON.parse((await readFile(values.input,"utf8")).replace(/^\uFEFF/,""));
  let db;let workspace=values.workspace;let knownPlants=new Map(plants.map(name=>[name,mappedId(workspace,name)]));
  const actor=process.env.AJM_IMPORT_ADMIN_ID;
  if(values["apply-staging"]){
    const ref=process.env.AJM_STAGING_PROJECT_REF;
    const base=process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key=process.env.SUPABASE_SECRET_KEY;
    if(!ref||!base||new URL(base).hostname!==ref+".supabase.co"||!key||!actor)throw new Error("Identitas staging atau Admin belum dikonfigurasi");
    db=createClient(base,key,{auth:{persistSession:false,autoRefreshToken:false}});
    const target=await db.from("workspaces").select("id").eq("slug",values.workspace).single();
    if(target.error)throw new Error("Workspace staging tidak ditemukan");
    workspace=target.data.id;
    const rows=await db.from("plants").select("id,name").eq("workspace_id",workspace);
    if(rows.error)throw new Error("Plant staging tidak dapat dimuat");
    knownPlants=new Map(rows.data.map(p=>[p.name,p.id]));
  }
  const normalized=await normalizeLegacy(source,workspace,knownPlants,root);
  const report={mode:db?"staging":"dry-run",...summarize(normalized)};
  if(db){
    if(normalized.rejected.length)throw new Error("Selesaikan karantina melalui dry run sebelum impor staging");
    const log=await open(values.report,"wx",0o600);
    try {
      report.outcomes=[];
      await log.writeFile(JSON.stringify(report,null,2));
      for(const item of normalized.accepted)report.outcomes.push(await importOne(db,item,workspace,actor));
    } finally {
      await log.close();
      await writeFile(values.report,JSON.stringify(report,null,2));
    }
  } else {
    await writeFile(values.report,JSON.stringify(report,null,2),{flag:"wx",mode:0o600});
  }
  process.stdout.write(JSON.stringify({mode:report.mode,accepted:report.acceptedCount,rejected:report.rejectedCount})+"\n");
  if(report.outcomes?.some(row=>row.error||Object.values(row.documents).some(status=>status!=="reconciled"&&status!=="created")))process.exitCode=2;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  main().catch((error)=>{console.error(error.code?"File atau konfigurasi tidak dapat diakses.":error.message);process.exitCode=1;});
}
