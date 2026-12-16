"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Check, Plus, X } from "lucide-react";
import { useAdminPreviewPath } from "@/components/admin-preview-context";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  formatDate,
  kindLabels,
  kinds,
  projectInput,
  rupiah,
  stageLabels,
  stages,
  todayWib,
  type DocumentKind,
  type Plant,
  type Project,
  type ProjectInput,
} from "@/lib/domain";
import { saveProject } from "@/lib/project-actions";
import { useOnline } from "@/components/workspace-sync";

const SHORT_KIND: Record<DocumentKind, string> = {
  po: "PO",
  bap: "BAP",
  invoice: "Invoice",
  faktur: "Faktur Pajak",
};

function defaults(project?: Project): ProjectInput {
  return {
    poNumber: project?.po_number ?? "",
    plantId: project?.plant_id ?? "",
    description: project?.description ?? "",
    poValue: project?.po_value ?? "",
    pic: project?.pic ?? "",
    poDate: project?.po_date ?? "",
    deadlineDate: project?.deadline_date ?? "",
    status: project?.status ?? "berjalan",
    progress: project?.progress ?? 0,
    bapDate: project?.bap_date ?? null,
    invoiceDate: project?.invoice_date ?? null,
    paidDate: project?.paid_date ?? null,
    notes: project?.notes ?? "",
    confirmed: false,
    reason: "",
  };
}

export function V3POForm({
  slug,
  plants,
  project,
  back,
  query,
}: {
  slug: string;
  plants: Plant[];
  project?: Project;
  back: string;
  query: string;
}) {
  const router = useRouter();
  const online = useOnline();
  const [id, setId] = useState("");
  const [baseVersion, setBaseVersion] = useState(project?.version);
  const [files, setFiles] = useState<Partial<Record<DocumentKind, File>>>({});
  const [saved, setSaved] = useState<{ id: string; version: number }>();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [confirm, setConfirm] = useState<ProjectInput>();
  const [leave, setLeave] = useState<string>();
  const [conflict, setConflict] = useState(false);
  const committedNavigation = useRef(false);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors, isDirty },
  } = useForm<ProjectInput>({
    resolver: zodResolver(projectInput),
    defaultValues: defaults(project),
  });

  const status = useWatch({ control, name: "status" });
  const watchedProgress = useWatch({ control, name: "progress" });
  const index = stages.indexOf(status);
  const safeProgress = Math.max(0, Math.min(100, Number.isFinite(Number(watchedProgress)) ? Number(watchedProgress) : 0));
  const dirty = (!saved && isDirty) || Object.keys(files).length > 0;
  const busy = pending || !online;
  const previewPath = useAdminPreviewPath();
  const detail = (value: string) => previewPath("/w/" + slug + "/projects/" + value + query);
  const backPath = previewPath(back);

  useEffect(() => {
    const guard = (e: BeforeUnloadEvent) => {
      if (dirty && !committedNavigation.current) {
        e.preventDefault();
      }
    };
    const linkGuard = (event: MouseEvent) => {
      if (
        !dirty ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        anchor.origin !== location.origin ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download")
      )
        return;
      if (anchor.pathname === location.pathname && anchor.search === location.search) return;
      event.preventDefault();
      event.stopPropagation();
      setLeave(anchor.pathname + anchor.search + anchor.hash);
    };
    window.addEventListener("beforeunload", guard);
    document.addEventListener("click", linkGuard, true);
    return () => {
      window.removeEventListener("beforeunload", guard);
      document.removeEventListener("click", linkGuard, true);
    };
  }, [dirty]);

  function error(field: keyof ProjectInput) {
    const text = errors[field]?.message;
    return text ? <span className="text-[11px] font-medium text-critical">{text}</span> : null;
  }

  async function upload(ready: { id: string; version: number }) {
    let current = ready;
    const outstanding = { ...files };
    for (const kind of kinds) {
      const file = outstanding[kind];
      if (!file) continue;
      const body = new FormData();
      body.set("id", ready.id);
      body.set("kind", kind);
      body.set("expectedVersion", String(current.version));
      body.set("file", file);
      try {
        const response = await fetch("/api/w/" + slug + "/documents/upload", { method: "POST", body });
        const result = await response.json();
        if (!response.ok || !result.ok) {
          setMessage("PO tersimpan. " + kindLabels[kind] + " gagal diunggah. " + (result.error?.message ?? "Coba lagi."));
          break;
        }
        current = { id: ready.id, version: result.data.version };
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
      committedNavigation.current = true;
      window.location.replace(detail(ready.id));
    }
  }

  async function submit(values: ProjectInput) {
    if (busy) return;
    setPending(true);
    setMessage("");
    setConflict(false);
    try {
      if (saved) {
        await upload(saved);
        return;
      }
      const nextId = project?.id || id || crypto.randomUUID();
      if (!id) setId(nextId);
      const result = await saveProject(slug, {
        operation: project ? "edit" : "create",
        id: nextId,
        expected: baseVersion,
        payload: values,
      });
      if (!result.ok) {
        setMessage(result.error.message + " Referensi: " + result.error.requestId);
        toast.error(result.error.message);
        const allowed = Object.keys(defaults(project));
        for (const [field, messages] of Object.entries(result.error.fieldErrors ?? {})) {
          if (allowed.includes(field)) {
            setError(field as keyof ProjectInput, { message: messages[0] }, { shouldFocus: true });
          }
        }
        if (result.error.code === "CONFLICT") {
          setConflict(true);
          router.refresh();
        }
        return;
      }
      await upload(result.data);
    } catch {
      setMessage("Koneksi terputus. Draf tetap tersedia untuk dicoba lagi.");
    } finally {
      setPending(false);
    }
  }

  function validate(values: ProjectInput) {
    if (values.status !== (project?.status ?? "berjalan")) setConfirm(values);
    else void submit(values);
  }

  return (
    <div className="max-w-3xl">
      <form
        className="grid gap-3.5 lg:gap-5"
        noValidate
        onSubmit={handleSubmit(validate, (invalid) => {
          const first = Object.values(invalid)[0];
          const feedback = "PO belum disimpan. " + (first?.message || "Periksa kembali isian yang ditandai.");
          setMessage(feedback);
          toast.error(feedback);
        })}
      >
        <fieldset disabled={pending || Boolean(saved)} className="grid min-w-0 gap-3.5 lg:gap-5">
          {/* SECTION 1: IDENTITAS PO (Overlaps curved canopy on Mobile via .v3-mobile-sheet) */}
          <section className="v3-mobile-sheet grid gap-3.5 p-4 lg:gap-4 lg:rounded-xl lg:border lg:bg-card lg:p-6 lg:shadow-none">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="grid size-5.5 shrink-0 place-items-center rounded-full text-[11px] font-bold lg:hidden"
                  style={{ backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }}
                >
                  1
                </span>
                <h2 className="text-[14.5px] font-bold tracking-[-0.015em] lg:text-base lg:font-semibold" style={{ color: "var(--v2-ink)" }}>
                  Identitas PO
                </h2>
              </div>
              <span className="text-[11px] font-semibold text-red-600 dark:text-red-400 lg:hidden">
                * Wajib diisi
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:gap-4">
              <Label className="grid gap-1.5 text-[11.5px] font-semibold lg:gap-2 lg:text-sm lg:font-medium">
                Nomor PO *
                <Input
                  className="v3-mobile-field h-10 px-3 text-[13px] lg:h-11 lg:rounded-md"
                  placeholder="PO-2026-..."
                  maxLength={100}
                  {...register("poNumber")}
                />
                {error("poNumber")}
              </Label>

              <Label className="grid gap-1.5 text-[11.5px] font-semibold lg:gap-2 lg:text-sm lg:font-medium">
                Plant *
                <select
                  className="field v3-mobile-field h-10 px-2.5 text-[13px] lg:h-11 lg:rounded-md"
                  {...register("plantId")}
                >
                  <option value="">Pilih plant</option>
                  {plants
                    .filter((p) => p.active || p.id === project?.plant_id)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
                {error("plantId")}
              </Label>

              <Label className="col-span-2 grid gap-1.5 text-[11.5px] font-semibold lg:gap-2 lg:text-sm lg:font-medium">
                Deskripsi pekerjaan *
                <Textarea
                  className="v3-mobile-field min-h-[68px] px-3 py-2 text-[13px] lg:min-h-[80px] lg:rounded-md"
                  placeholder="Contoh: Instalasi Panel LVMDP Line 3 & Testing"
                  maxLength={500}
                  {...register("description")}
                />
                {error("description")}
              </Label>

              <Label className="grid gap-1.5 text-[11.5px] font-semibold lg:gap-2 lg:text-sm lg:font-medium">
                Nilai PO (Rp) *
                <Input
                  className="v3-mobile-field numeric h-10 px-3 text-[13px] lg:h-11 lg:rounded-md"
                  inputMode="numeric"
                  placeholder="420000000"
                  {...register("poValue")}
                />
                {error("poValue")}
              </Label>

              <Label className="grid gap-1.5 text-[11.5px] font-semibold lg:gap-2 lg:text-sm lg:font-medium">
                PIC Lapangan
                <Input
                  className="v3-mobile-field h-10 px-3 text-[13px] lg:h-11 lg:rounded-md"
                  placeholder="Nama PIC"
                  maxLength={150}
                  {...register("pic")}
                />
                {error("pic")}
              </Label>
            </div>
          </section>

          {/* SECTION 2: JADWAL & PROGRES (FigCraft FormSec2_08) */}
          <section className="v2-card grid gap-3.5 p-4 lg:gap-4 lg:rounded-xl lg:border lg:bg-card lg:p-6 lg:shadow-none">
            <div className="flex items-center gap-2">
              <span
                className="grid size-5.5 shrink-0 place-items-center rounded-full text-[11px] font-bold lg:hidden"
                style={{ backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }}
              >
                2
              </span>
              <h2 className="text-[14.5px] font-bold tracking-[-0.015em] lg:text-base lg:font-semibold" style={{ color: "var(--v2-ink)" }}>
                Jadwal &amp; Progres
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:gap-4">
              <Label className="grid gap-1.5 text-[11.5px] font-semibold lg:gap-2 lg:text-sm lg:font-medium">
                Tanggal terbit PO *
                <Input
                  type="date"
                  className="v3-mobile-field h-10 px-2.5 text-[12.5px] lg:h-11 lg:rounded-md lg:px-3"
                  {...register("poDate")}
                />
                {error("poDate")}
              </Label>

              <Label className="grid gap-1.5 text-[11.5px] font-semibold lg:gap-2 lg:text-sm lg:font-medium">
                Target BAP *
                <Input
                  type="date"
                  className="v3-mobile-field h-10 px-2.5 text-[12.5px] lg:h-11 lg:rounded-md lg:px-3"
                  {...register("deadlineDate")}
                />
                {error("deadlineDate")}
              </Label>

              <Label className="grid gap-1.5 text-[11.5px] font-semibold lg:gap-2 lg:text-sm lg:font-medium">
                Status Tahap
                <select
                  className="field v3-mobile-field h-10 px-2.5 text-[13px] font-semibold lg:h-11 lg:rounded-md lg:font-normal"
                  {...register("status", {
                    onChange: (e) => {
                      const next = stages.indexOf(e.target.value);
                      setValue("progress", next === 0 ? (project?.status === "berjalan" ? project.progress : 0) : 100, {
                        shouldDirty: true,
                      });
                      (["bapDate", "invoiceDate", "paidDate"] as const).forEach((key, i) => {
                        if (i >= next) setValue(key, null, { shouldDirty: true });
                      });
                    },
                  })}
                >
                  {stages.map((s) => (
                    <option value={s} key={s}>
                      {stageLabels[s]}
                    </option>
                  ))}
                </select>
              </Label>

              <Label className="grid gap-1.5 text-[11.5px] font-semibold lg:gap-2 lg:text-sm lg:font-medium">
                Progres lapangan (%)
                <Input
                  type="number"
                  min={0}
                  max={100}
                  className="v3-mobile-field numeric h-10 px-3 text-[13px] font-semibold lg:h-11 lg:rounded-md lg:font-normal"
                  readOnly={index > 0}
                  {...register("progress", { valueAsNumber: true })}
                />
                {error("progress")}
              </Label>

              {/* Mobile Live Mini Progress Track Preview (FigCraft PrTrk08) */}
              <div className="col-span-2 flex items-center gap-2.5 lg:hidden">
                <div
                  className="h-1.5 flex-1 overflow-hidden rounded-full"
                  style={{ backgroundColor: "var(--v2-tile-deep)" }}
                >
                  <div
                    className="v2-teal-grad h-full rounded-full transition-all duration-200"
                    style={{ width: `${safeProgress}%` }}
                  />
                </div>
                <span className="v2-num text-[11px] font-bold" style={{ color: "var(--v2-accent-soft-txt)" }}>
                  {safeProgress}%
                </span>
              </div>

              {(["bapDate", "invoiceDate", "paidDate"] as const).slice(0, index).map((key, i) => (
                <Label key={key} className="grid gap-1.5 text-[11.5px] font-semibold lg:gap-2 lg:text-sm lg:font-medium">
                  {["Tanggal BAP aktual", "Tanggal invoice aktual", "Tanggal pembayaran aktual"][i]} *
                  <Input
                    type="date"
                    max={todayWib()}
                    className="v3-mobile-field h-10 px-2.5 text-[12.5px] lg:h-11 lg:rounded-md"
                    {...register(key, { setValueAs: (v) => v || null })}
                  />
                  {error(key)}
                </Label>
              ))}

              {project && (project.status !== "berjalan" || index > 0) && (
                <Label className="col-span-2 grid gap-1.5 text-[11.5px] font-semibold lg:gap-2 lg:text-sm lg:font-medium">
                  Alasan koreksi
                  <Textarea
                    className="v3-mobile-field min-h-[64px] px-3 py-2 text-[13px] lg:rounded-md"
                    placeholder="Wajib jika mengoreksi status sebelumnya atau tanggal aktual"
                    maxLength={500}
                    {...register("reason")}
                  />
                  {error("reason")}
                </Label>
              )}
            </div>

            <p className="text-[11px] lg:hidden" style={{ color: "var(--v2-ink3)" }}>
              Tgl aktual BAP / Invoice / Bayar otomatis muncul sesuai status tahap.
            </p>
          </section>

          {/* SECTION 3: CATATAN & 4 DOKUMEN (FigCraft FormSec3_08) */}
          <section className="v2-card grid gap-3.5 p-4 lg:gap-4 lg:rounded-xl lg:border lg:bg-card lg:p-6 lg:shadow-none">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="grid size-5.5 shrink-0 place-items-center rounded-full text-[11px] font-bold lg:hidden"
                  style={{ backgroundColor: "rgba(37, 99, 235, 0.14)", color: "#2563EB" }}
                >
                  3
                </span>
                <h2 className="text-[14.5px] font-bold tracking-[-0.015em] lg:text-base lg:font-semibold" style={{ color: "var(--v2-ink)" }}>
                  Catatan{!project && " & 4 Dokumen"}
                </h2>
              </div>
              {!project && (
                <span className="text-[10.5px] font-medium lg:hidden" style={{ color: "var(--v2-ink3)" }}>
                  PDF/JPG · Max 10 MiB
                </span>
              )}
            </div>

            <Label className="grid gap-1.5 text-[11.5px] font-semibold lg:gap-2 lg:text-sm lg:font-medium">
              Catatan
              <Textarea
                className="v3-mobile-field min-h-[64px] px-3 py-2 text-[13px] lg:min-h-[80px] lg:rounded-md"
                placeholder="Koordinasi lapangan, catatan shutdown, atau detail penting..."
                maxLength={4000}
                {...register("notes")}
              />
              {error("notes")}
            </Label>

            {/* Mobile 2x2 Tactile Upload Tiles (FigCraft Up08_PO/BAP/INV/FP — < lg) */}
            {!project && (
              <div className="grid grid-cols-2 gap-2.5 lg:hidden">
                {kinds.map((kind) => {
                  const chosen = files[kind];
                  return (
                    <div key={kind} className="relative">
                      <label
                        className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border px-2.5 py-2 text-center text-[11.5px] font-semibold transition-all active:scale-[0.98]"
                        style={
                          chosen
                            ? {
                                backgroundColor: "var(--v2-accent-soft)",
                                borderColor: "var(--v2-accent)",
                                color: "var(--v2-accent-soft-txt)",
                              }
                            : {
                                backgroundColor: "var(--v3-input-bg)",
                                borderColor: "var(--v3-input-border)",
                                color: "var(--v2-ink2)",
                              }
                        }
                      >
                        <input
                          type="file"
                          className="sr-only"
                          accept=".pdf,.png,.jpg,.jpeg,.webp"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            setFiles((before) => {
                              const next = { ...before };
                              if (file) next[kind] = file;
                              else delete next[kind];
                              return next;
                            });
                          }}
                        />
                        {chosen ? (
                          <>
                            <Check className="size-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{SHORT_KIND[kind]} · Siap</span>
                          </>
                        ) : (
                          <>
                            <Plus className="size-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">Upload {SHORT_KIND[kind]}</span>
                          </>
                        )}
                      </label>
                      {chosen && (
                        <button
                          type="button"
                          aria-label={`Hapus file ${SHORT_KIND[kind]}`}
                          onClick={() =>
                            setFiles((before) => {
                              const next = { ...before };
                              delete next[kind];
                              return next;
                            })
                          }
                          className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-slate-800 text-white shadow-xs dark:bg-slate-200 dark:text-slate-900"
                        >
                          <X className="size-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Desktop Standard File Inputs (>= lg — 100% untouched) */}
            {!project && (
              <div className="hidden gap-3 lg:grid lg:grid-cols-2">
                {kinds.map((kind) => (
                  <Label key={kind} className="grid min-w-0 gap-2">
                    {kindLabels[kind]}
                    <Input
                      type="file"
                      className="h-11"
                      accept=".pdf,.png,.jpg,.jpeg,.webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        setFiles((before) => {
                          const next = { ...before };
                          if (file) next[kind] = file;
                          else delete next[kind];
                          return next;
                        });
                      }}
                    />
                  </Label>
                ))}
              </div>
            )}
          </section>
        </fieldset>

        {/* Action Bar — FigCraft StickyBar08 on Mobile (< lg), original sticky bar on Desktop (>= lg) */}
        <div className="v2-card grid gap-2.5 p-3.5 lg:sticky lg:bottom-0 lg:z-10 lg:rounded-none lg:border-0 lg:border-t lg:bg-background lg:p-0 lg:py-3 lg:shadow-none">
          {!online && <p role="alert">Perangkat offline. Sambungkan internet untuk menyimpan PO.</p>}
          {message && (
            <p
              role="alert"
              className="rounded-xl px-3 py-2 text-xs font-medium text-critical"
              style={{ backgroundColor: "var(--v2-danger-bg)" }}
            >
              {message}
            </p>
          )}
          {conflict && project && project.version !== baseVersion && (
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
              <a href={detail(project.id)} target="_blank" rel="noreferrer" className="underline">
                Buka versi terbaru
              </a>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setBaseVersion(project.version);
                  setConflict(false);
                  setMessage("");
                }}
              >
                Gunakan versi terbaru untuk draf ini
              </Button>
            </div>
          )}

          {/* Mobile 2-Button FigCraft Layout (Batalkan | Simpan PO) */}
          <div className="grid grid-cols-[1fr_1.7fr] gap-2.5 lg:hidden">
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                const target = saved ? detail(saved.id) : backPath;
                if (dirty) setLeave(target);
                else router.push(target);
              }}
              className="v2-pill inline-flex h-11.5 items-center justify-center rounded-full px-4 text-xs font-semibold transition-opacity active:opacity-80 disabled:opacity-50"
              style={{ color: "var(--v2-ink2)" }}
            >
              Batalkan
            </button>
            {saved ? (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setPending(true);
                  setMessage("");
                  try {
                    await upload(saved);
                  } finally {
                    setPending(false);
                  }
                }}
                className="v2-teal-grad inline-flex h-11.5 items-center justify-center rounded-full px-5 text-xs font-bold text-white shadow-sm transition-opacity active:opacity-90 disabled:opacity-50"
              >
                {pending ? "Mengunggah…" : "Coba lagi unggahan"}
              </button>
            ) : (
              <button
                type="submit"
                disabled={busy || conflict}
                className="v2-teal-grad inline-flex h-11.5 items-center justify-center rounded-full px-5 text-xs font-bold text-white shadow-sm transition-opacity active:opacity-90 disabled:opacity-50"
              >
                {pending ? "Menyimpan…" : project ? "Simpan perubahan" : "Simpan PO"}
              </button>
            )}
          </div>

          {/* Desktop Action Buttons (>= lg — 100% untouched) */}
          <div className="hidden flex-wrap gap-2 lg:flex">
            {saved ? (
              <Button
                type="button"
                disabled={busy}
                className="min-h-11"
                onClick={async () => {
                  setPending(true);
                  setMessage("");
                  try {
                    await upload(saved);
                  } finally {
                    setPending(false);
                  }
                }}
              >
                {pending ? "Mengunggah…" : "Coba lagi unggahan"}
              </Button>
            ) : (
              <Button type="submit" disabled={busy || conflict} className="min-h-11">
                {pending ? "Menyimpan…" : project ? "Simpan perubahan" : "Simpan PO"}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={pending}
              onClick={() => {
                const target = saved ? detail(saved.id) : backPath;
                if (dirty) setLeave(target);
                else router.push(target);
              }}
            >
              Batalkan
            </Button>
          </div>
        </div>
      </form>

      {/* Confirm Status Change Dialog */}
      <Dialog
        open={Boolean(confirm)}
        onOpenChange={(open) => {
          if (!open) setConfirm(undefined);
        }}
      >
        {confirm && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Konfirmasi status {stageLabels[confirm.status]}</DialogTitle>
              <DialogDescription>
                {confirm.status === "berjalan"
                  ? "Tanggal aktual yang tidak berlaku akan dikosongkan."
                  : "Progres disimpan 100%. Tinjau tanggal aktual sebelum menyimpan."}
              </DialogDescription>
            </DialogHeader>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <dt>Nilai PO</dt>
              <dd>{rupiah(confirm.poValue)}</dd>
              {confirm.bapDate && (
                <>
                  <dt>BAP</dt>
                  <dd>{formatDate(confirm.bapDate)}</dd>
                </>
              )}
              {confirm.invoiceDate && (
                <>
                  <dt>Invoice</dt>
                  <dd>{formatDate(confirm.invoiceDate)}</dd>
                </>
              )}
              {confirm.paidDate && (
                <>
                  <dt>Pembayaran</dt>
                  <dd>{formatDate(confirm.paidDate)}</dd>
                </>
              )}
            </dl>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirm(undefined)}>
                Tinjau lagi
              </Button>
              <Button
                onClick={() => {
                  setConfirm(undefined);
                  void submit({ ...confirm, confirmed: true });
                }}
              >
                Konfirmasi dan simpan
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>

      {/* Unsaved Changes Leave Guard Dialog */}
      <Dialog
        open={Boolean(leave)}
        onOpenChange={(open) => {
          if (!open) setLeave(undefined);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buang perubahan?</DialogTitle>
            <DialogDescription>Draf atau unggahan yang tertunda akan hilang.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLeave(undefined)}>
              Lanjutkan mengedit
            </Button>
            <Button
              onClick={() => {
                if (leave) router.push(leave);
              }}
            >
              Buang draf
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
