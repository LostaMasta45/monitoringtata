import { WorkspaceLink as Link } from "@/components/workspace-link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs,TabsContent,TabsList,TabsTrigger } from "@/components/ui/tabs";
import { Meter } from "@/components/metric-display";
import { pageMember } from "@/lib/access";
import { projectDetail } from "@/lib/project-queries";
import { formatDate,uuid,urlFilters,type Search } from "@/lib/domain";
import { Alarm,Money,PageHeading,StatusBadge } from "@/components/project-common";
import { ArchivePO,NextStage } from "@/components/project-mutations";
import { DocumentSlots } from "@/components/document-slots";
import { ReportDownload } from "@/components/report-download";

const events:Record<string,string>={created:"PO dibuat",updated:"PO diperbarui",progress:"Progres diperbarui",stage:"Status berubah",archived:"PO diarsipkan",restored:"PO dipulihkan",document_saved:"Dokumen disimpan",document_removed:"Dokumen dihapus",imported:"PO diimpor"};
const fields:Record<string,string>={po_number:"Nomor PO",plant_id:"Plant",description:"Deskripsi",po_value:"Nilai PO",pic:"PIC",po_date:"Tanggal PO",deadline_date:"Target BAP",status:"Status",progress:"Progres",bap_date:"BAP aktual",invoice_date:"Tanggal invoice",paid_date:"Tanggal pembayaran",notes:"Catatan",archived_at:"Waktu arsip",kind:"Jenis dokumen"};

export default async function Detail({params,searchParams}: {params:Promise<{workspace:string;id:string}>;searchParams:Promise<Search>}) {
  const [{workspace,id},raw]=await Promise.all([params,searchParams]);
  if(!uuid.safeParse(id).success)notFound();
  const path="/cobaadmin/"+workspace+"/projects";
  const query=urlFilters(raw);
  const m=await pageMember(workspace,path+"/"+id+query);
  const activityPage=typeof raw.activity==="string" && /^[0-9]{1,5}$/.test(raw.activity) ? Math.max(1,Number(raw.activity)) : 1;
  const record=await projectDetail(m,id,activityPage);
  if(!record)notFound();
  const {project:p,documents,activity}=record;
  return <>
    <div>
      <Link href={path+query} className="mb-2 inline-flex min-h-11 items-center gap-2 font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden="true"/>Kembali ke daftar PO</Link>
      <PageHeading title={p.po_number} description={p.plant_name}/>
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <StatusBadge status={p.status}/><Alarm project={p}/>
      {p.archived_at && <span className="text-xs text-muted-foreground">Diarsipkan</span>}
      {m.admin && !p.archived_at && <><NextStage slug={workspace} project={p}/><Button variant="outline" asChild className="min-h-11"><Link href={path+"/"+id+"/edit"+query}>Edit PO</Link></Button></>}
      {m.admin && <ArchivePO slug={workspace} project={p} back={path+query}/>}
      <ReportDownload base={"/cobaadmin/"+workspace} projectId={id} />
    </div>
    <Tabs defaultValue={raw.activity?"activity":"overview"} className="min-w-0 gap-4">
      <TabsList className="h-11 w-fit max-w-full"><TabsTrigger value="overview">Ringkasan</TabsTrigger><TabsTrigger value="docs">Dokumen</TabsTrigger><TabsTrigger value="activity">Aktivitas</TabsTrigger></TabsList>
      <TabsContent value="overview">
        <Card className="gap-5 p-4 shadow-none sm:p-6">
          <div><h2>Deskripsi pekerjaan</h2><p className="mt-1 whitespace-pre-wrap break-words">{p.description}</p></div>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div><dt className="text-muted-foreground">Nilai PO</dt><dd><Money value={p.po_value} className="font-semibold"/></dd></div>
            {[["PIC",p.pic||"—"],["Tanggal terbit PO",formatDate(p.po_date)],["Target BAP",formatDate(p.deadline_date)],["BAP aktual",formatDate(p.bap_date)],["Tanggal invoice",formatDate(p.invoice_date)],["Tanggal pembayaran",formatDate(p.paid_date)]].map(([key,val])=><div key={key}><dt className="text-muted-foreground">{key}</dt><dd className="numeric font-medium">{val}</dd></div>)}
          </dl>
          <div className="max-w-lg rounded-lg bg-muted p-3"><div className="mb-2 flex justify-between gap-2"><h3>Progres lapangan</h3><span className="numeric font-semibold">{p.progress}%</span></div><Meter value={p.progress} tone={p.status} label="Progres lapangan"/></div>
          {p.notes && <div><h3>Catatan</h3><p className="whitespace-pre-wrap break-words">{p.notes}</p></div>}
        </Card>
      </TabsContent>
      <TabsContent value="docs"><DocumentSlots slug={workspace} project={p} docs={documents} admin={m.admin&&!p.archived_at}/></TabsContent>
      <TabsContent value="activity">
        <Card className="gap-0 p-4 shadow-none sm:p-6">
          <h2>Riwayat perubahan</h2>
          {activity.length===0 && <p className="mt-2 text-muted-foreground">Belum ada aktivitas pada halaman ini.</p>}
          <ol className="divide-y">{activity.slice(0,20).map((item)=><li className="grid gap-1.5 py-3" key={item.id}>
            <p className="font-medium">{events[item.action]??item.action}</p>
            <p className="text-xs text-muted-foreground">{item.actor} · {formatDate(item.created_at)} · {new Intl.DateTimeFormat("id-ID",{timeZone:"Asia/Jakarta",timeStyle:"short"}).format(new Date(item.created_at))} WIB</p>
            {item.reason && <p>Alasan · {item.reason}</p>}
            {Object.entries(item.changes).length>0 && <details><summary className="min-h-8 text-xs text-muted-foreground">Lihat perubahan</summary><dl className="grid gap-2 text-xs">
              {Object.entries(item.changes).map(([key,value])=>{
                const change=value && typeof value==="object" && "before" in value && "after" in value ? value : null;
                const format=(text:unknown)=>key==="po_value" && typeof text==="string" && /^\d+$/.test(text) ? <Money value={text}/> : typeof text==="string" || typeof text==="number" ? String(text) : "—";
                return <div key={key}><dt className="font-medium">{fields[key]??key}</dt><dd className="break-words">{change?<>{format(change.before)} → {format(change.after)}</>:format(value)}</dd></div>;
              })}
            </dl></details>}
          </li>)}</ol>
          <div className="mt-2 flex gap-2">
            {activityPage>1 && <Button variant="outline" asChild><Link href={path+"/"+id+urlFilters(raw,{activity:String(activityPage-1)})}>Sebelumnya</Link></Button>}
            {activity.length>20 && <Button variant="outline" asChild><Link href={path+"/"+id+urlFilters(raw,{activity:String(activityPage+1)})}>Berikutnya</Link></Button>}
          </div>
        </Card>
      </TabsContent>
    </Tabs>
  </>;
}
