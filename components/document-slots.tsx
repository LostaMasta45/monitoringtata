"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download,Eye,FileText,Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog,DialogContent,DialogDescription,DialogFooter,DialogHeader,DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatDate,kindLabels,kinds,type DocumentKind,type Project } from "@/lib/domain-display";
import type { Document } from "@/lib/project-queries";
import { useOnline } from "@/components/workspace-sync";

type Preview = { url:string; name:string; mime:string };

export function DocumentSlots({slug,project,docs,admin}: {slug:string;project:Project;docs:Document[];admin:boolean}) {
  const router=useRouter();
  const online=useOnline();
  const [slot,setSlot]=useState<DocumentKind>();
  const [remove,setRemove]=useState(false);
  const [file,setFile]=useState<File>();
  const [preview,setPreview]=useState<Preview>();
  const [error,setError]=useState("");
  const [pending,setPending]=useState(false);
  const api="/api/w/"+slug+"/documents/";
  const query=(kind:DocumentKind)=>"?id="+project.id+"&kind="+kind;
  async function openPreview(kind:DocumentKind) {
    setPending(true);setError("");
    try {
      const res=await fetch(api+"preview"+query(kind),{cache:"no-store"});
      const data=await res.json();
      if(!res.ok || !data.ok){setError(data.error?.message ?? "Pratinjau tidak dapat dibuka.");return;}
      setPreview(data.data);
    } catch {setError("Pratinjau tidak dapat dibuka. Coba lagi.");} finally {setPending(false);}
  }
  async function commit() {
    if (!slot || (!remove && !file)) return;
    setPending(true);setError("");
    const body=new FormData();
    body.set("id",project.id);body.set("kind",slot);body.set("expectedVersion",String(project.version));
    if(file)body.set("file",file);
    try {
      const res=await fetch(api+"upload",{method:remove?"DELETE":"POST",body});
      const data=await res.json();
      if(!res.ok || !data.ok){
        setError(data.error?.message ?? "Dokumen gagal disimpan.");
        if(res.status===409)router.refresh();
        return;
      }
      toast.success(remove?"Dokumen dihapus":"Dokumen tersimpan");
      setSlot(undefined);setFile(undefined);router.refresh();
    } catch {setError("Koneksi terputus. Coba lagi.");} finally {setPending(false);}
  }
  return <>
    <Card className="gap-0 p-4 shadow-none sm:p-6">
      <h2>Dokumen PO</h2>
      {error && !slot && <p role="alert" className="mt-2 text-critical">{error}</p>}
      <ul className="mt-2 divide-y">{kinds.map((kind)=>{
        const doc=docs.find((d)=>d.kind===kind);
        return <li className="flex flex-wrap items-center justify-between gap-3 py-4" key={kind}>
          <div className="flex min-w-0 items-start gap-3"><span className={"grid size-9 shrink-0 place-items-center rounded-md "+(doc?"bg-paid-surface text-paid":"bg-secondary text-muted-foreground")}><FileText className="size-4" aria-hidden="true"/></span>
            <div className="min-w-0"><h3>{kindLabels[kind]}</h3><p className="break-all text-xs text-muted-foreground">{doc?doc.original_name+" · "+Math.ceil(doc.size_bytes/1024)+" KB · "+formatDate(doc.uploaded_at):"Belum diunggah"}</p></div>
          </div>
          <div className="flex flex-wrap gap-1">
            {doc && <><Button variant="ghost" className="min-h-11" disabled={pending} onClick={()=>void openPreview(kind)}><Eye aria-hidden="true"/>Pratinjau</Button>
              <Button variant="ghost" className="min-h-11" asChild><a href={api+"preview"+query(kind)+"&download=1"}><Download aria-hidden="true"/>Unduh</a></Button></>}
            {admin && <Button variant="outline" className="min-h-11" disabled={pending||!online} onClick={()=>{setSlot(kind);setRemove(false);setFile(undefined);setError("");}}><Upload aria-hidden="true"/>{doc?"Ganti":"Unggah"}</Button>}
            {admin && doc && <Button variant="ghost" className="min-h-11 text-critical" disabled={pending||!online} onClick={()=>{setSlot(kind);setRemove(true);setFile(undefined);setError("");}}>Hapus</Button>}
          </div>
        </li>;
      })}</ul>
    </Card>
    <Dialog open={Boolean(slot)} onOpenChange={(open)=>{if(!open&&!pending)setSlot(undefined);}}><DialogContent>
      <DialogHeader><DialogTitle>{remove?"Hapus":"Unggah"} {slot&&kindLabels[slot]}</DialogTitle>
        <DialogDescription>{remove?"Dokumen tidak lagi tersedia setelah dihapus.":"PDF, PNG, JPEG, atau WebP · maksimum 10 MiB."}</DialogDescription></DialogHeader>
      {!remove && <Input type="file" className="h-11" aria-label="Pilih file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={(e)=>setFile(e.currentTarget.files?.[0])}/>}
      {error && <p role="alert" className="text-critical">{error}</p>}
      <DialogFooter><Button variant="outline" disabled={pending} onClick={()=>setSlot(undefined)}>Batalkan</Button>
        <Button disabled={pending||!online||(!remove&&!file)} onClick={()=>void commit()}>{pending?"Memproses…":remove?"Hapus dokumen":"Simpan dokumen"}</Button></DialogFooter>
    </DialogContent></Dialog>
    <Dialog open={Boolean(preview)} onOpenChange={(open)=>{if(!open)setPreview(undefined);}}><DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-3xl">
      <DialogHeader><DialogTitle className="break-all">Pratinjau dokumen</DialogTitle><DialogDescription className="break-all">{preview?.name}</DialogDescription></DialogHeader>
      {preview && (preview.mime==="application/pdf"
        ? <iframe title={preview.name} src={preview.url} sandbox="" referrerPolicy="no-referrer" className="h-[56svh] w-full rounded-md border"/>
        // Signed previews are private and short-lived. Do not route them through an image optimization cache.
        // eslint-disable-next-line @next/next/no-img-element
        : <img src={preview.url} referrerPolicy="no-referrer" alt={preview.name} className="max-h-[56svh] max-w-full object-contain"/>)}
      <DialogFooter>{preview && <Button variant="outline" asChild><a href={preview.url} target="_blank" rel="noreferrer">Buka di tab baru</a></Button>}</DialogFooter>
    </DialogContent></Dialog>
  </>;
}
