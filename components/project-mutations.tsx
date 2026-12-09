"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArchiveRestore, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { kindLabels, kinds, stageLabels, stages, todayWib, type Project, type Stage } from "@/lib/domain-display";
import { saveProject } from "@/lib/project-actions";
import { useOnline } from "@/components/workspace-sync";

export function StageDialog({slug,project,target,close}: {slug:string;project:Project;target:Stage;close:()=>void}) {
  const router=useRouter();
  const online=useOnline();
  const index=stages.indexOf(target);
  const before=stages.indexOf(project.status);
  const [bap,setBap]=useState(index>=1 ? project.bap_date ?? (target==="bap" ? todayWib() : "") : "");
  const [invoice,setInvoice]=useState(index>=2 ? project.invoice_date ?? (target==="invoicing" ? todayWib() : "") : "");
  const [paid,setPaid]=useState(index>=3 ? project.paid_date ?? todayWib() : "");
  const [progress,setProgress]=useState("");
  const [reason,setReason]=useState("");
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  const missing=kinds.filter((kind)=>!project.documents.includes(kind));
  const corrections=before>index || Boolean(project.bap_date && project.bap_date!==bap || project.invoice_date && project.invoice_date!==invoice || project.paid_date && project.paid_date!==paid);
  return <Dialog open onOpenChange={(open)=>{if(!open&&!pending)close();}}>
    <DialogContent className="max-h-[90svh] overflow-y-auto">
      <DialogHeader><DialogTitle>Ubah status PO</DialogTitle><DialogDescription>{project.po_number} · {stageLabels[project.status]} → {stageLabels[target]}</DialogDescription></DialogHeader>
      <form className="grid gap-4" onSubmit={async(e)=>{
        e.preventDefault();setPending(true);setError("");
        try {
          const res=await saveProject(slug,{operation:"stage",id:project.id,expected:project.version,payload:{status:target,progress:index===0?Number(progress):100,bapDate:bap||null,invoiceDate:invoice||null,paidDate:paid||null,reason,confirmed:true}});
          if(!res.ok){setError(res.error.message);if(res.error.code==="CONFLICT")router.refresh();return;}
          toast.success("Status PO diperbarui");close();router.refresh();
        } catch {setError("Koneksi terputus. Coba lagi.");} finally {setPending(false);}
      }}>
        {index>0 && <p className="text-muted-foreground">Progres lapangan akan disimpan sebagai 100%.</p>}
        {index>=1 && <label className="grid gap-1.5">Tanggal BAP aktual<Input className="h-11" required type="date" min={project.po_date} max={todayWib()} value={bap} onChange={(e)=>setBap(e.target.value)}/></label>}
        {index>=2 && <label className="grid gap-1.5">Tanggal invoice aktual<Input className="h-11" required type="date" min={bap} max={todayWib()} value={invoice} onChange={(e)=>setInvoice(e.target.value)}/></label>}
        {index>=3 && <label className="grid gap-1.5">Tanggal pembayaran aktual<Input className="h-11" required type="date" min={invoice} max={todayWib()} value={paid} onChange={(e)=>setPaid(e.target.value)}/></label>}
        {index===0 && <label className="grid gap-1.5">Progres lapangan (%)<Input className="h-11" required type="number" min={0} max={100} value={progress} onChange={(e)=>setProgress(e.target.value)}/></label>}
        {corrections && <label className="grid gap-1.5">Alasan koreksi<Textarea required maxLength={500} value={reason} onChange={(e)=>setReason(e.target.value)}/></label>}
        {before>index && <label className="flex items-center gap-2"><input type="checkbox" required/>Kosongkan tanggal aktual tahap setelah {stageLabels[target]}.</label>}
        {missing.length>0 && <p className="text-xs text-bap">Belum diunggah · {missing.map((k)=>kindLabels[k]).join(", ")}</p>}
        {error && <p role="alert" className="text-critical">{error}</p>}
        <DialogFooter><Button type="button" variant="outline" disabled={pending} onClick={close}>Batalkan</Button><Button disabled={pending||!online}>{pending?"Menyimpan…":"Simpan perubahan"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
export function NextStage({slug,project}: {slug:string;project:Project}) {
  const [open,setOpen]=useState(false);
  const target=stages[stages.indexOf(project.status)+1];
  const online=useOnline();
  if (!target||project.archived_at) return null;
  const label=target==="bap"?"Catat BAP":target==="invoicing"?"Catat invoice":"Catat pembayaran";
  return <><Button variant="outline" className="min-h-11" disabled={!online} onClick={()=>setOpen(true)}>{label}</Button>{open && <StageDialog slug={slug} project={project} target={target} close={()=>setOpen(false)}/>}</>;
}
export function ArchivePO({slug,project,back,compact=false}: {slug:string;project:Project;back:string;compact?:boolean}) {
  const [open,setOpen]=useState(false);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  const online=useOnline();
  const router=useRouter();
  const operation=project.archived_at?"restore":"archive";
  const label=operation==="archive"?"Hapus PO":"Pulihkan PO";
  const Icon=operation==="archive"?Trash2:ArchiveRestore;
  return <AlertDialog open={open} onOpenChange={(value)=>{if(!pending){setOpen(value);setError("");}}}>
    <AlertDialogTrigger asChild><Button type="button" variant="outline" size={compact?"icon":"default"} className={(compact?"size-10 rounded-lg":"min-h-11")+(operation==="archive"?" text-critical hover:bg-critical-surface hover:text-critical":"")} disabled={!online} aria-label={label+" "+project.po_number} title={label}><Icon aria-hidden="true" className="size-4"/>{!compact&&label}</Button></AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{label} {project.po_number}?</AlertDialogTitle><AlertDialogDescription>
        {project.archived_at?"PO kembali ke daftar aktif.":"PO dihapus dari daftar aktif, ringkasan, dan portal publik. Data beserta dokumennya dipindahkan ke arsip dan dapat dipulihkan oleh Admin."}
      </AlertDialogDescription></AlertDialogHeader>
      {error && <p role="alert" className="text-critical">{error}</p>}
      <AlertDialogFooter><Button variant="outline" disabled={pending} onClick={()=>setOpen(false)}>Batalkan</Button>
        <Button disabled={pending||!online} onClick={async()=>{
          setPending(true);setError("");
          try {
            const res=await saveProject(slug,{operation,id:project.id,expected:project.version,payload:{confirmed:true}});
            if(!res.ok){setError(res.error.message);if(res.error.code==="CONFLICT")router.refresh();return;}
            toast.success(operation==="archive"?"PO dihapus dari daftar aktif dan dipindahkan ke arsip":"PO dipulihkan");setOpen(false);router.push(back);router.refresh();
          } catch {setError("Koneksi terputus. Coba lagi.");} finally {setPending(false);}
        }}>{pending?"Menyimpan…":label}</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}
