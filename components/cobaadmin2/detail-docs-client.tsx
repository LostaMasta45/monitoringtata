"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Download, Eye, FileText, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatDate, kindLabels, kinds, type DocumentKind, type Project } from "@/lib/domain-display";
import type { Document } from "@/lib/project-queries";
import { useOnline } from "@/components/workspace-sync";

type Preview = { url: string; name: string; mime: string };

const DOC_META: Record<DocumentKind, { code: string; sub: string }> = {
  po: { code: "PO", sub: "Surat Perintah Kerja / PO" },
  bap: { code: "BAP", sub: "Berita Acara Progres" },
  invoice: { code: "INV", sub: "Invoice Penagihan" },
  faktur: { code: "FP", sub: "Faktur Pajak Resmi" },
};

export function V2DetailDocs({
  slug,
  project,
  docs,
  admin,
}: {
  slug: string;
  project: Project;
  docs: Document[];
  admin: boolean;
}) {
  const router = useRouter();
  const online = useOnline();
  const [slot, setSlot] = useState<DocumentKind>();
  const [remove, setRemove] = useState(false);
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<Preview>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const api = `/api/w/${slug}/documents/`;
  const query = (kind: DocumentKind) => `?id=${project.id}&kind=${kind}`;
  const uploadedCount = docs.length;

  async function openPreview(kind: DocumentKind) {
    setPending(true);
    setError("");
    try {
      const res = await fetch(`${api}preview${query(kind)}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error?.message ?? "Pratinjau tidak dapat dibuka.");
        return;
      }
      setPreview(data.data);
    } catch {
      setError("Pratinjau tidak dapat dibuka. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function commit() {
    if (!slot || (!remove && !file)) return;
    setPending(true);
    setError("");
    const body = new FormData();
    body.set("id", project.id);
    body.set("kind", slot);
    body.set("expectedVersion", String(project.version));
    if (file) body.set("file", file);
    try {
      const res = await fetch(`${api}upload`, { method: remove ? "DELETE" : "POST", body });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error?.message ?? "Dokumen gagal disimpan.");
        if (res.status === 409) router.refresh();
        return;
      }
      toast.success(remove ? "Dokumen dihapus" : "Dokumen tersimpan");
      setSlot(undefined);
      setFile(undefined);
      router.refresh();
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <section className="v2-card flex h-full flex-col p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
              Checklist 4 Dokumen Penagihan
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
              {uploadedCount} dari 4 dokumen telah terunggah dan terverifikasi
            </p>
          </div>
          {admin && uploadedCount < 4 && (
            <button
              type="button"
              disabled={!online}
              onClick={() => {
                const nextMissing = kinds.find((k) => !docs.some((d) => d.kind === k)) ?? "po";
                setSlot(nextMissing);
                setRemove(false);
                setFile(undefined);
                setError("");
              }}
              className="v2-dark-btn inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <Upload className="size-3.5" />
              Unggah Dokumen
            </button>
          )}
        </div>

        {error && !slot && (
          <p role="alert" className="mb-3 rounded-xl px-3 py-2 text-xs" style={{ backgroundColor: "var(--v2-danger-bg)", color: "var(--v2-danger-txt)" }}>
            {error}
          </p>
        )}

        <div className="grid flex-1 gap-3.5 sm:grid-cols-2">
          {kinds.map((kind) => {
            const doc = docs.find((d) => d.kind === kind);
            const meta = DOC_META[kind];
            const ready = Boolean(doc);
            return (
              <div
                key={kind}
                className="flex flex-col rounded-[16px] p-4"
                style={{
                  backgroundColor: ready ? "var(--v2-tile)" : "var(--v2-accent-soft)",
                }}
              >
                <div className="mb-4 flex items-center justify-between gap-2">
                  <span
                    className="grid size-8 place-items-center rounded-full"
                    style={{ backgroundColor: "var(--v2-surface)" }}
                  >
                    {ready ? (
                      <CheckCircle2 className="size-4" style={{ color: "var(--v2-success)" }} />
                    ) : (
                      <FileText className="size-4" style={{ color: "var(--v2-accent)" }} />
                    )}
                  </span>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                    style={{
                      backgroundColor: ready ? "var(--v2-success-bg)" : "var(--v2-warn-bg)",
                      color: ready ? "var(--v2-success-txt)" : "var(--v2-warn-txt)",
                    }}
                  >
                    {ready ? "Selesai" : "Antre"}
                  </span>
                </div>

                <h3 className="text-[20px] font-bold tracking-tight" style={{ color: "var(--v2-ink)" }}>
                  {meta.code}
                </h3>
                <p className="mt-0.5 text-[11.5px] font-medium" style={{ color: "var(--v2-ink2)" }}>
                  {meta.sub}
                </p>

                <div className="mt-4 space-y-0.5 text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                  {doc ? (
                    <>
                      <p className="v2-num">Diunggah {formatDate(doc.uploaded_at)}</p>
                      <p className="truncate" title={doc.original_name}>
                        {doc.original_name} ({Math.ceil(doc.size_bytes / 1024)} KB)
                      </p>
                    </>
                  ) : (
                    <>
                      <p>Menunggu berkas</p>
                      <p className="font-semibold" style={{ color: "var(--v2-accent)" }}>
                        Siap diunggah
                      </p>
                    </>
                  )}
                </div>

                <div className="mt-auto flex items-center gap-1.5 pt-4">
                  {doc ? (
                    <>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => void openPreview(kind)}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full text-[11px] font-semibold transition-opacity hover:opacity-85"
                        style={{ backgroundColor: "var(--v2-surface)", color: "var(--v2-ink)" }}
                      >
                        <Eye className="size-3.5" />
                        Lihat
                      </button>
                      <a
                        href={`${api}preview${query(kind)}&download=1`}
                        title={`Unduh ${kindLabels[kind]}`}
                        aria-label={`Unduh ${kindLabels[kind]}`}
                        className="grid size-8 shrink-0 place-items-center rounded-full transition-opacity hover:opacity-85"
                        style={{ backgroundColor: "var(--v2-surface)", color: "var(--v2-ink2)" }}
                      >
                        <Download className="size-3.5" />
                      </a>
                      {admin && (
                        <button
                          type="button"
                          disabled={pending || !online}
                          onClick={() => {
                            setSlot(kind);
                            setRemove(true);
                            setFile(undefined);
                            setError("");
                          }}
                          title={`Hapus ${kindLabels[kind]}`}
                          aria-label={`Hapus ${kindLabels[kind]}`}
                          className="grid size-8 shrink-0 place-items-center rounded-full transition-opacity hover:opacity-85"
                          style={{ backgroundColor: "var(--v2-surface)", color: "var(--v2-danger-txt)" }}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </>
                  ) : admin ? (
                    <button
                      type="button"
                      disabled={pending || !online}
                      onClick={() => {
                        setSlot(kind);
                        setRemove(false);
                        setFile(undefined);
                        setError("");
                      }}
                      className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-full text-[11px] font-semibold transition-opacity hover:opacity-85"
                      style={{ backgroundColor: "var(--v2-surface)", color: "var(--v2-ink)" }}
                    >
                      <Upload className="size-3.5" />
                      Upload Berkas
                    </button>
                  ) : (
                    <span
                      className="inline-flex h-8 w-full items-center justify-center rounded-full text-[11px]"
                      style={{ backgroundColor: "var(--v2-surface)", color: "var(--v2-ink3)" }}
                    >
                      Belum tersedia
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Upload / Remove Dialog */}
      <Dialog
        open={Boolean(slot)}
        onOpenChange={(open) => {
          if (!open && !pending) setSlot(undefined);
        }}
      >
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle>
              {remove ? "Hapus" : "Unggah"} {slot && kindLabels[slot]}
            </DialogTitle>
            <DialogDescription>
              {remove
                ? "Dokumen tidak lagi tersedia setelah dihapus."
                : "PDF, PNG, JPEG, atau WebP · maksimum 10 MiB."}
            </DialogDescription>
          </DialogHeader>
          {!remove && (
            <Input
              type="file"
              className="h-11"
              aria-label="Pilih file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={(e) => setFile(e.currentTarget.files?.[0])}
            />
          )}
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={pending} onClick={() => setSlot(undefined)}>
              Batalkan
            </Button>
            <Button disabled={pending || !online || (!remove && !file)} onClick={() => void commit()}>
              {pending ? "Memproses…" : remove ? "Hapus dokumen" : "Simpan dokumen"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog
        open={Boolean(preview)}
        onOpenChange={(open) => {
          if (!open) setPreview(undefined);
        }}
      >
        <DialogContent className="max-h-[90svh] overflow-y-auto rounded-3xl sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="break-all">Pratinjau Dokumen</DialogTitle>
            <DialogDescription className="break-all">{preview?.name}</DialogDescription>
          </DialogHeader>
          {preview &&
            (preview.mime === "application/pdf" ? (
              <iframe
                title={preview.name}
                src={preview.url}
                sandbox=""
                referrerPolicy="no-referrer"
                className="h-[56svh] w-full rounded-xl border"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview.url}
                referrerPolicy="no-referrer"
                alt={preview.name}
                className="max-h-[56svh] max-w-full rounded-xl object-contain"
              />
            ))}
          <DialogFooter>
            {preview && (
              <Button variant="outline" asChild>
                <a href={preview.url} target="_blank" rel="noreferrer">
                  Buka di tab baru
                </a>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
