"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useAdminPreviewPath } from "@/components/admin-preview-context";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, kindLabels, kinds, projectInput, rupiah, stageLabels, stages, todayWib, type DocumentKind, type Plant, type Project, type ProjectInput } from "@/lib/domain";
import { saveProject } from "@/lib/project-actions";
import { useOnline } from "@/components/workspace-sync";

function defaults(project?: Project): ProjectInput {
  return {
    poNumber:project?.po_number ?? "", plantId:project?.plant_id ?? "", description:project?.description ?? "",
    poValue:project?.po_value ?? "", pic:project?.pic ?? "", poDate:project?.po_date ?? "",
    deadlineDate:project?.deadline_date ?? "", status:project?.status ?? "berjalan", progress:project?.progress ?? 0,
    bapDate:project?.bap_date ?? null, invoiceDate:project?.invoice_date ?? null, paidDate:project?.paid_date ?? null,
    notes:project?.notes ?? "", confirmed:false, reason:"",
  };
}

export function POForm({slug,plants,project,back,query}: {slug:string;plants:Plant[];project?:Project;back:string;query:string}) {
  const router=useRouter();
  const online=useOnline();
  const [id,setId]=useState("");
  const [baseVersion,setBaseVersion]=useState(project?.version);
  const [files,setFiles]=useState<Partial<Record<DocumentKind,File>>>({});
  const [saved,setSaved]=useState<{id:string;version:number}>();
  const [message,setMessage]=useState("");
  const [pending,setPending]=useState(false);
  const [confirm,setConfirm]=useState<ProjectInput>();
  const [leave,setLeave]=useState<string>();
  const [conflict,setConflict]=useState(false);
  const committedNavigation=useRef(false);
  const { register, handleSubmit, control, setValue, setError, formState:{errors,isDirty} }=useForm<ProjectInput>({
    resolver:zodResolver(projectInput), defaultValues:defaults(project),
  });
  const status=useWatch({control,name:"status"});
  const index=stages.indexOf(status);
  const dirty=(!saved && isDirty) || Object.keys(files).length>0;
  const busy=pending || !online;
  const previewPath=useAdminPreviewPath();
  const detail=(value:string)=>previewPath("/w/"+slug+"/projects/"+value+query);

  useEffect(()=>{
    const guard=(e:BeforeUnloadEvent)=>{if(dirty&&!committedNavigation.current){e.preventDefault();}};
    const linkGuard=(event:MouseEvent)=>{
      if(!dirty || event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
      const anchor=event.target instanceof Element ? event.target.closest("a[href]") : null;
      if(!(anchor instanceof HTMLAnchorElement) || anchor.origin!==location.origin || anchor.target==="_blank" || anchor.hasAttribute("download"))return;
      if(anchor.pathname===location.pathname && anchor.search===location.search)return;
      event.preventDefault();
      event.stopPropagation();
      setLeave(anchor.pathname+anchor.search+anchor.hash);
    };
    window.addEventListener("beforeunload",guard);
    document.addEventListener("click",linkGuard,true);
    return ()=>{
      window.removeEventListener("beforeunload",guard);
      document.removeEventListener("click",linkGuard,true);
    };
  },[dirty]);

  function error(field:keyof ProjectInput) {
    const text=errors[field]?.message;
    return text ? <span className="text-xs text-critical">{text}</span> : null;
  }
  async function upload(ready:{id:string;version:number}) {
    let current=ready;
    const outstanding={...files};
    for (const kind of kinds) {
      const file=outstanding[kind];
      if (!file) continue;
      const body=new FormData();
      body.set("id",ready.id);body.set("kind",kind);body.set("expectedVersion",String(current.version));body.set("file",file);
      try {
        const response=await fetch("/api/w/"+slug+"/documents/upload",{method:"POST",body});
        const result=await response.json();
        if (!response.ok || !result.ok) {
          setMessage("PO tersimpan. "+kindLabels[kind]+" gagal diunggah. "+(result.error?.message ?? "Coba lagi."));
          break;
        }
        current={id:ready.id,version:result.data.version};
        delete outstanding[kind];
      } catch {
        setMessage("PO tersimpan. Unggahan terputus dan dapat dicoba lagi.");
        break;
      }
    }
    setFiles(outstanding);
    setSaved(current);
    if (!Object.keys(outstanding).length) {
      toast.success("PO tersimpan");
      // Finish the edit and intercepted drawer routes in one canonical navigation.
      committedNavigation.current=true;
      window.location.replace(detail(ready.id));
    }
  }
  async function submit(values:ProjectInput) {
    if (busy) return;
    setPending(true); setMessage(""); setConflict(false);
    try {
      if (saved) { await upload(saved); return; }
      const nextId=project?.id || id || crypto.randomUUID();
      if (!id) setId(nextId);
      const result=await saveProject(slug,{operation:project ? "edit" : "create",id:nextId,expected:baseVersion,payload:values});
      if (!result.ok) {
        setMessage(result.error.message);
        const allowed=Object.keys(defaults(project));
        for (const [field, messages] of Object.entries(result.error.fieldErrors ?? {})) {
          if (allowed.includes(field)) setError(field as keyof ProjectInput,{message:messages[0]},{shouldFocus:true});
        }
        if (result.error.code==="CONFLICT") {setConflict(true);router.refresh();}
        return;
      }
      await upload(result.data);
    } catch {
      setMessage("Koneksi terputus. Draf tetap tersedia untuk dicoba lagi.");
    } finally { setPending(false); }
  }
  function validate(values:ProjectInput) {
    if (values.status !== (project?.status ?? "berjalan")) setConfirm(values);
    else void submit(values);
  }

  return <div className="max-w-3xl">
    <form className="grid gap-5" onSubmit={handleSubmit(validate)}>
      <fieldset disabled={pending || Boolean(saved)} className="grid min-w-0 gap-5">
        <Card className="gap-4 p-4 shadow-none sm:p-6">
          <h2>Identitas PO</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Label className="grid gap-2">Nomor PO *<Input className="h-11" maxLength={100} {...register("poNumber")}/>{error("poNumber")}</Label>
            <Label className="grid gap-2">Plant *<select className="field" {...register("plantId")}><option value="">Pilih plant</option>{plants.filter((p)=>p.active||p.id===project?.plant_id).map((p)=><option key={p.id} value={p.id}>{p.name}</option>)}</select>{error("plantId")}</Label>
            <Label className="grid gap-2 sm:col-span-2">Deskripsi pekerjaan *<Textarea maxLength={500} {...register("description")}/>{error("description")}</Label>
            <Label className="grid gap-2">Nilai PO (Rp) *<Input className="h-11 numeric" inputMode="numeric" maxLength={16} {...register("poValue")}/>{error("poValue")}</Label>
            <Label className="grid gap-2">PIC<Input className="h-11" maxLength={150} {...register("pic")}/>{error("pic")}</Label>
          </div>
        </Card>
        <Card className="gap-4 p-4 shadow-none sm:p-6">
          <h2>Jadwal &amp; progres</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Label className="grid gap-2">Tanggal terbit PO *<Input type="date" className="h-11" {...register("poDate")}/>{error("poDate")}</Label>
            <Label className="grid gap-2">Target BAP *<Input type="date" className="h-11" {...register("deadlineDate")}/>{error("deadlineDate")}</Label>
            <Label className="grid gap-2">Status<select className="field" {...register("status",{onChange:(e)=>{
              const next=stages.indexOf(e.target.value);
              setValue("progress",next===0 ? (project?.status==="berjalan" ? project.progress : 0) : 100,{shouldDirty:true});
              (["bapDate","invoiceDate","paidDate"] as const).forEach((key,i)=>{if(i>=next)setValue(key,null,{shouldDirty:true});});
            }})}>{stages.map((s)=><option value={s} key={s}>{stageLabels[s]}</option>)}</select></Label>
            <Label className="grid gap-2">Progres lapangan (%)<Input type="number" min={0} max={100} className="h-11 numeric" readOnly={index>0} {...register("progress",{valueAsNumber:true})}/>{error("progress")}</Label>
            {(["bapDate","invoiceDate","paidDate"] as const).slice(0,index).map((key,i)=><Label key={key} className="grid gap-2">{["Tanggal BAP aktual","Tanggal invoice aktual","Tanggal pembayaran aktual"][i]} *
              <Input type="date" max={todayWib()} className="h-11" {...register(key,{setValueAs:(v)=>v||null})}/>{error(key)}
            </Label>)}
            {project && (project.status!=="berjalan" || index>0) && <Label className="grid gap-2 sm:col-span-2">Alasan koreksi
              <Textarea placeholder="Wajib jika mengoreksi status sebelumnya atau tanggal aktual" maxLength={500} {...register("reason")}/>{error("reason")}
            </Label>}
          </div>
        </Card>
        <Card className="gap-4 p-4 shadow-none sm:p-6">
          <h2>Catatan{!project && " & dokumen"}</h2>
          <Label className="grid gap-2">Catatan<Textarea maxLength={4000} {...register("notes")}/>{error("notes")}</Label>
          {!project && <div className="grid gap-3 sm:grid-cols-2">
            {kinds.map((kind)=><Label key={kind} className="grid min-w-0 gap-2">{kindLabels[kind]}<Input type="file" className="h-11" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={(e)=>{
              const file=e.target.files?.[0];
              setFiles((before)=>{const next={...before};if(file)next[kind]=file;else delete next[kind];return next;});
            }}/></Label>)}
          </div>}
        </Card>
      </fieldset>
      <div className="workspace-form-actions sticky bottom-0 z-10 grid gap-2 border-t bg-background py-3">
        {message && <p role="alert" className="text-critical">{message}</p>}
        {conflict && project && project.version!==baseVersion && <div className="flex flex-wrap items-center gap-3 text-sm">
          <a href={detail(project.id)} target="_blank" rel="noreferrer" className="underline">Buka versi terbaru</a>
          <Button type="button" variant="outline" onClick={()=>{setBaseVersion(project.version);setConflict(false);setMessage("");}}>Gunakan versi terbaru untuk draf ini</Button>
        </div>}
        <div className="flex flex-wrap gap-2">
          {saved ? <Button type="button" disabled={busy} className="min-h-11" onClick={async()=>{setPending(true);setMessage("");try {await upload(saved);} finally {setPending(false);}}}>
            {pending ? "Mengunggah…" : "Coba lagi unggahan"}
          </Button> : <Button disabled={busy||conflict} className="min-h-11">{pending ? "Menyimpan…" : project ? "Simpan perubahan" : "Simpan PO"}</Button>}
          <Button type="button" variant="outline" className="min-h-11" disabled={pending} onClick={()=>{
            const target=saved ? detail(saved.id) : back;
            if(dirty)setLeave(target);else router.push(target);
          }}>Batalkan</Button>
        </div>
      </div>
    </form>
    <Dialog open={Boolean(confirm)} onOpenChange={(open)=>{if(!open)setConfirm(undefined);}}>
      {confirm && <DialogContent>
        <DialogHeader><DialogTitle>Konfirmasi status {stageLabels[confirm.status]}</DialogTitle>
          <DialogDescription>{confirm.status==="berjalan" ? "Tanggal aktual yang tidak berlaku akan dikosongkan." : "Progres disimpan 100%. Tinjau tanggal aktual sebelum menyimpan."}</DialogDescription></DialogHeader>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <dt>Nilai PO</dt><dd>{rupiah(confirm.poValue)}</dd>
          {confirm.bapDate && <><dt>BAP</dt><dd>{formatDate(confirm.bapDate)}</dd></>}
          {confirm.invoiceDate && <><dt>Invoice</dt><dd>{formatDate(confirm.invoiceDate)}</dd></>}
          {confirm.paidDate && <><dt>Pembayaran</dt><dd>{formatDate(confirm.paidDate)}</dd></>}
        </dl>
        <DialogFooter><Button variant="outline" onClick={()=>setConfirm(undefined)}>Tinjau lagi</Button><Button onClick={()=>{setConfirm(undefined);void submit({...confirm,confirmed:true});}}>Konfirmasi dan simpan</Button></DialogFooter>
      </DialogContent>}
    </Dialog>
    <Dialog open={Boolean(leave)} onOpenChange={(open)=>{if(!open)setLeave(undefined);}}><DialogContent>
      <DialogHeader><DialogTitle>Buang perubahan?</DialogTitle><DialogDescription>Draf atau unggahan yang tertunda akan hilang.</DialogDescription></DialogHeader>
      <DialogFooter><Button variant="outline" onClick={()=>setLeave(undefined)}>Lanjutkan mengedit</Button><Button onClick={()=>{if(leave)router.push(leave);}}>Buang draf</Button></DialogFooter>
    </DialogContent></Dialog>
  </div>;
}
