"use client";

import { WorkspaceLink as Link } from "@/components/workspace-link";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Clock3, Download, Eye, FileText, History, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alarm, Money, StatusBadge } from "@/components/project-common";
import { Meter, TonedCard } from "@/components/metric-display";
import { SectionPanel } from "@/components/dashboard-components";
import { MilestoneStepper } from "@/components/progress-bars";
import { formatDate, kindLabels, kinds, type DocumentKind, type Project } from "@/lib/domain-display";
import type { ActivityItem, Document } from "@/lib/project-queries";

const events: Record<string, string> = {
  created: "PO diterbitkan",
  updated: "Data diperbarui",
  progress: "Progres diperbarui",
  stage: "Tahap berubah",
  document_saved: "Dokumen diunggah",
  document_removed: "Dokumen dihapus",
  imported: "PO diimpor",
};

const fields: Record<string, string> = {
  po_number: "No. PO",
  description: "Deskripsi",
  po_value: "Nilai PO",
  pic: "PIC",
  po_date: "Tgl PO",
  deadline_date: "Target BAP",
  status: "Status",
  progress: "Progres",
  bap_date: "BAP Aktual",
  invoice_date: "Tgl Invoice",
  paid_date: "Tgl Bayar",
  notes: "Catatan",
  kind: "Dokumen",
};

export function PublicProjectDetail({
  slug,
  backHref,
  project,
  documents,
  activity,
  showFinance,
  showDocuments,
}: {
  slug: string;
  backHref: string;
  project: Project;
  documents: Document[];
  activity: ActivityItem[];
  showFinance: boolean;
  showDocuments: boolean;
}) {
  const [preview, setPreview] = useState<{ url: string; name: string; mime: string } | null>(null);
  const [loadingKind, setLoadingKind] = useState<DocumentKind | null>(null);
  const docMap = new Map(documents.map((d) => [d.kind, d]));
  const cardTone = project.alarm === "CRITICAL" ? "critical" : project.status;

  async function openPreview(kind: DocumentKind) {
    setLoadingKind(kind);
    try {
      const res = await fetch(`/api/public/${slug}/documents/preview?id=${project.id}&kind=${kind}`);
      const json = (await res.json()) as { ok: boolean; data?: { url: string; name: string; mime: string }; error?: { message: string } };
      if (!json.ok || !json.data) {
        toast.error(json.error?.message ?? "Dokumen tidak tersedia.");
        return;
      }
      setPreview(json.data);
    } catch {
      toast.error("Gagal memuat pratinjau.");
    } finally {
      setLoadingKind(null);
    }
  }

  return (
    <>
      <div className="grid gap-3">
        <Link
          href={backHref}
          className="inline-flex h-9 w-fit items-center gap-1.5 rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Kembali
        </Link>

        <TonedCard tone={cardTone} className="gap-0 p-0">
          <CardContent className="grid gap-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight sm:text-2xl [overflow-wrap:anywhere]">{project.po_number}</h1>
                  <StatusBadge status={project.status} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                  {project.plant_name}
                  {project.pic ? ` · ${project.pic}` : ""}
                </p>
              </div>
              <Alarm project={project} />
            </div>

            <div className="rounded-xl bg-muted/45 px-4 py-3">
              <MilestoneStepper status={project.status} />
            </div>

            <div className="grid gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Progres Lapangan</span>
                <span className="tone-label numeric text-xl font-bold">{project.progress}%</span>
              </div>
              <Meter tone={cardTone} value={project.progress} label="Progres lapangan" className="h-2.5" />
            </div>

            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90 [overflow-wrap:anywhere]">
              {project.description}
            </p>

            <Separator />

            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {showFinance && (
                <div>
                  <dt className="text-[11px] text-muted-foreground">Nilai PO</dt>
                  <dd className="mt-0.5">
                    <Money value={project.po_value} className="text-base font-bold" />
                  </dd>
                </div>
              )}
              {[
                ["Tgl PO", formatDate(project.po_date)],
                ["Target BAP", formatDate(project.deadline_date)],
                ["BAP Aktual", formatDate(project.bap_date)],
                ["Tgl Invoice", formatDate(project.invoice_date)],
                ["Tgl Bayar", formatDate(project.paid_date)],
              ].map(([label, val]) => (
                <div key={label}>
                  <dt className="text-[11px] text-muted-foreground">{label}</dt>
                  <dd className="numeric mt-0.5 text-sm font-semibold">{val}</dd>
                </div>
              ))}
            </dl>

            {project.notes && (
              <div className="rounded-xl bg-muted/50 px-4 py-3">
                <p className="text-[11px] font-medium text-muted-foreground">Catatan</p>
                <p className="mt-1 whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{project.notes}</p>
              </div>
            )}
          </CardContent>
        </TonedCard>
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <SectionPanel
          tone="invoicing"
          icon={<FileText aria-hidden="true" className="size-4" />}
          title={`Dokumen (${documents.length}/4)`}
          action={
            !showDocuments && (
              <Badge variant="outline" className="gap-1 bg-card text-[11px]">
                <Lock aria-hidden="true" className="size-3" />
                Status saja
              </Badge>
            )
          }
        >
          <ul className="grid gap-2.5 p-5">
            {kinds.map((k) => {
              const doc = docMap.get(k);
              return (
                <li
                  key={k}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/30 px-3.5 py-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {doc ? (
                      <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-paid" />
                    ) : (
                      <Clock3 aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{kindLabels[k]}</p>
                      <p className="numeric text-xs text-muted-foreground">
                        {doc ? formatDate(doc.uploaded_at) : "Belum ada"}
                      </p>
                    </div>
                  </div>
                  {doc && showDocuments && (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 rounded-lg text-xs"
                        disabled={loadingKind === k}
                        onClick={() => void openPreview(k)}
                      >
                        <Eye aria-hidden="true" className="size-3.5" />
                        {loadingKind === k ? "…" : "Lihat"}
                      </Button>
                      <Button asChild variant="ghost" size="icon" className="size-8 rounded-lg">
                        <a
                          href={`/api/public/${slug}/documents/preview?id=${project.id}&kind=${k}&download=1`}
                          aria-label={`Unduh ${kindLabels[k]}`}
                        >
                          <Download aria-hidden="true" className="size-4" />
                        </a>
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </SectionPanel>

        <SectionPanel
          tone="berjalan"
          icon={<History aria-hidden="true" className="size-4" />}
          title="Riwayat Progres"
        >
          {activity.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">Belum ada riwayat.</p>
          ) : (
            <ol className="divide-y divide-border/70 px-5 py-2">
              {activity.slice(0, 12).map((item) => (
                <li key={item.id} className="grid gap-1 py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold">{events[item.action] ?? item.action}</span>
                    <span className="numeric text-[11px] text-muted-foreground">
                      {formatDate(item.created_at)} ·{" "}
                      {new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", timeStyle: "short" }).format(
                        new Date(item.created_at),
                      )}{" "}
                      WIB
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{item.actor}</p>
                  {Object.keys(item.changes).length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {Object.entries(item.changes).map(([key, value]) => {
                        if (!showFinance && key === "po_value") return null;
                        const change =
                          value && typeof value === "object" && "before" in value && "after" in value
                            ? (value as { before: unknown; after: unknown })
                            : null;
                        const fmt = (v: unknown) =>
                          key === "po_value" && typeof v === "string" && /^\d+$/.test(v)
                            ? new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(v))
                            : key === "progress" && (typeof v === "number" || typeof v === "string")
                              ? `${v}%`
                              : typeof v === "string" || typeof v === "number"
                                ? String(v)
                                : "—";
                        return (
                          <span key={key} className="rounded-md bg-muted px-2 py-0.5 text-[11px] text-foreground">
                            <span className="text-muted-foreground">{fields[key] ?? key}: </span>
                            {change ? `${fmt(change.before)} → ${fmt(change.after)}` : fmt(value)}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </SectionPanel>
      </div>

      <Dialog open={Boolean(preview)} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate">{preview?.name}</DialogTitle>
          </DialogHeader>
          {preview &&
            (preview.mime === "application/pdf" ? (
              <iframe src={preview.url} title={preview.name} className="h-[70vh] w-full rounded-lg border" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview.url} alt={preview.name} className="max-h-[70vh] w-full rounded-lg object-contain" />
            ))}
        </DialogContent>
      </Dialog>
    </>
  );
}
