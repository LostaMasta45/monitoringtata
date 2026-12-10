"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Check, Download, Eye, Lock } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  alarmLabel,
  formatDate,
  kinds,
  stages,
  type DocumentKind,
  type Project,
} from "@/lib/domain-display";
import type { ActivityItem, Document } from "@/lib/project-queries";
import { fullRupiah, projectStatusMeta } from "@/components/cobaadmin2/format";
import { V3AnimatedBar, V3NumberCounter } from "@/components/cobaadmin3/motion-kit";

const DOC_META: Record<
  DocumentKind,
  { code: string; title: string; bg: string; ink: string }
> = {
  po: { code: "PO", title: "Surat Perintah Kerja / PO", bg: "var(--v2-accent-soft)", ink: "var(--v2-accent-soft-txt)" },
  bap: { code: "BAP", title: "Berita Acara Progres", bg: "var(--v2-warn-bg)", ink: "var(--v2-warn-txt)" },
  invoice: { code: "INV", title: "Invoice Penagihan", bg: "rgba(37, 99, 235, 0.12)", ink: "#2563EB" },
  faktur: { code: "FP", title: "Faktur Pajak", bg: "rgba(124, 58, 237, 0.12)", ink: "#7C3AED" },
};

const EVENTS: Record<string, string> = {
  created: "PO diterbitkan",
  updated: "Data diperbarui",
  progress: "Progres diperbarui",
  stage: "Tahap berubah",
  document_saved: "Dokumen diunggah",
  document_removed: "Dokumen dihapus",
  imported: "PO diimpor",
};

const FIELDS: Record<string, string> = {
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

export function V3ProgressDetailMobile({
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

  const st = projectStatusMeta(project);
  const docMap = new Map(documents.map((d) => [d.kind, d]));
  const currentStageIdx = stages.indexOf(project.status);

  const steps = [
    { key: "po", label: "PO", state: "done" as const },
    {
      key: "berjalan",
      label: "Lapangan",
      state: currentStageIdx === 0 ? ("active" as const) : ("done" as const),
    },
    {
      key: "bap",
      label: "BAP",
      state:
        currentStageIdx > 1
          ? ("done" as const)
          : currentStageIdx === 1
            ? ("active" as const)
            : ("idle" as const),
    },
    {
      key: "invoicing",
      label: "INV & Bayar",
      state:
        currentStageIdx >= 3
          ? ("done" as const)
          : currentStageIdx === 2
            ? ("active" as const)
            : ("idle" as const),
    },
  ];

  async function openPreview(kind: DocumentKind) {
    setLoadingKind(kind);
    try {
      const res = await fetch(`/api/public/${slug}/documents/preview?id=${project.id}&kind=${kind}`);
      const json = (await res.json()) as {
        ok: boolean;
        data?: { url: string; name: string; mime: string };
        error?: { message: string };
      };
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
    <div className="md:hidden">
      {/* MOBILE CURVED CANOPY DETAIL HEADER (FigCraft M6_Hdr + Admin Mobile Light/Dark Style) */}
      <section className="v3-curved-header px-4 pt-2 pb-11">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href={backHref}
              aria-label="Kembali ke portal progres"
              className="v3-header-chip grid size-9 shrink-0 place-items-center rounded-full transition-transform active:scale-95"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <h1
                className="v2-num truncate text-[18px] leading-tight font-bold tracking-[-0.025em]"
                style={{ color: "var(--v3-header-ink)" }}
              >
                {project.po_number}
              </h1>
              <p
                className="mt-0.5 truncate text-[11.5px]"
                style={{ color: "var(--v3-header-muted)" }}
              >
                {project.plant_name}
                {project.pic ? ` · ${project.pic}` : ""}
              </p>
            </div>
          </div>

          <span className="v3-header-chip inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold whitespace-nowrap">
            <span className="size-1.5 rounded-full" style={{ backgroundColor: st.dotColor }} />
            {st.label}
          </span>
        </div>

        {/* Progress Hero inside Canopy */}
        <div className="mt-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-medium" style={{ color: "var(--v3-header-muted)" }}>
              Progres Lapangan
            </span>
            <span className="v3-header-chip inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold">
              {showFinance ? "Hanya Baca" : "Hanya Baca · Tanpa Rp"}
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-3">
            <strong className="v2-num shrink-0 text-[32px] leading-none font-bold tracking-[-0.04em] text-teal-200">
              <V3NumberCounter value={project.progress} initialText={`${project.progress}%`} suffix="%" />
            </strong>
            <p
              className="line-clamp-2 text-[12.5px] leading-snug font-medium"
              style={{ color: "var(--v3-header-ink)" }}
            >
              {project.description}
            </p>
          </div>

          <V3AnimatedBar
            percent={project.progress}
            minVisiblePercent={project.progress > 0 ? 4 : 0}
            trackClassName="mt-3 h-2"
            trackStyle={{ backgroundColor: "rgba(255, 255, 255, 0.16)" }}
            barStyle={{ backgroundColor: "#5EEAD4" }}
          />
        </div>
      </section>

      {/* BODY CARDS */}
      <div className="space-y-3.5 px-4">
        {/* 1. Connected Overlapping Stepper Card (FigCraft M6_Step) */}
        <section className="v3-hero-surface relative z-10 -mt-7 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-bold" style={{ color: "var(--v3-hero-ink)" }}>
              Tahapan Pekerjaan
            </h2>
            <span className="text-[11px] font-semibold" style={{ color: st.textColor }}>
              {alarmLabel(project)}
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {steps.map((step) => (
              <span
                key={step.key}
                className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap"
                style={
                  step.state === "active"
                    ? { backgroundColor: "var(--v2-accent)", color: "#FFFFFF" }
                    : step.state === "done"
                      ? { backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }
                      : { backgroundColor: "var(--v2-tile)", color: "var(--v2-ink3)" }
                }
              >
                {step.state === "done" ? (
                  <Check className="size-3" aria-hidden="true" />
                ) : step.state === "active" ? (
                  <span className="size-1.5 rounded-full bg-white" aria-hidden="true" />
                ) : null}
                {step.label}
              </span>
            ))}
          </div>
        </section>

        {/* 2. Schedule 3-Column Card (FigCraft M6_Sched) */}
        <section className="v2-card space-y-2.5 p-3.5">
          <div className="grid grid-cols-3 gap-2">
            <div className="v2-tile p-2.5">
              <span className="block text-[10px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                Tgl PO
              </span>
              <strong className="v2-num mt-1 block text-[12px] font-bold" style={{ color: "var(--v2-ink)" }}>
                {formatDate(project.po_date)}
              </strong>
            </div>
            <div
              className="rounded-[14px] p-2.5"
              style={{ backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }}
            >
              <span className="block text-[10px] font-semibold opacity-90">Target BAP</span>
              <strong className="v2-num mt-1 block text-[12px] font-bold">
                {formatDate(project.deadline_date)}
              </strong>
            </div>
            <div className="v2-tile p-2.5">
              <span className="block text-[10px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                BAP Aktual
              </span>
              <strong
                className="v2-num mt-1 block text-[12px] font-bold"
                style={{ color: project.bap_date ? "var(--v2-ink)" : "var(--v2-ink4)" }}
              >
                {project.bap_date ? formatDate(project.bap_date) : "Belum ada"}
              </strong>
            </div>
          </div>

          {(project.invoice_date || project.paid_date || showFinance) && (
            <div className="grid grid-cols-2 gap-2">
              {showFinance && (
                <div className="v2-tile col-span-2 flex items-center justify-between gap-2 px-3 py-2">
                  <span className="text-[11px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                    Nilai Kontrak PO
                  </span>
                  <strong className="v2-money v2-num text-[13px] font-bold" style={{ color: "var(--v2-ink)" }}>
                    {fullRupiah(project.po_value)}
                  </strong>
                </div>
              )}
              {project.invoice_date && (
                <div className="v2-tile p-2.5">
                  <span className="block text-[10px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                    Tgl Invoice
                  </span>
                  <strong className="v2-num mt-0.5 block text-[12px] font-bold" style={{ color: "var(--v2-ink)" }}>
                    {formatDate(project.invoice_date)}
                  </strong>
                </div>
              )}
              {project.paid_date && (
                <div className="v2-tile p-2.5">
                  <span className="block text-[10px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                    Tgl Bayar
                  </span>
                  <strong className="v2-num mt-0.5 block text-[12px] font-bold" style={{ color: "var(--v2-success-txt)" }}>
                    {formatDate(project.paid_date)}
                  </strong>
                </div>
              )}
            </div>
          )}

          {project.notes && (
            <div className="v2-tile px-3 py-2.5">
              <span className="block text-[10px] font-semibold uppercase tracking-wide" style={{ color: "var(--v2-ink3)" }}>
                Catatan Lapangan
              </span>
              <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed" style={{ color: "var(--v2-ink2)" }}>
                {project.notes}
              </p>
            </div>
          )}
        </section>

        {/* 3. Documents Card (FigCraft M6_Docs) */}
        <section className="v2-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14.5px] font-bold" style={{ color: "var(--v2-ink)" }}>
              Dokumen Proyek ({documents.length}/4)
            </h2>
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
              style={
                showDocuments
                  ? { backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }
                  : { backgroundColor: "var(--v2-tile)", color: "var(--v2-ink3)" }
              }
            >
              {!showDocuments && <Lock className="size-3" aria-hidden="true" />}
              {showDocuments ? "Pratinjau Aktif" : "Status Saja"}
            </span>
          </div>

          <ul className="mt-3 space-y-2">
            {kinds.map((k) => {
              const doc = docMap.get(k);
              const meta = DOC_META[k];
              return (
                <li
                  key={k}
                  className="v2-tile flex items-center justify-between gap-2.5 p-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="grid h-7 min-w-9 shrink-0 place-items-center rounded-lg px-1.5 text-[10.5px] font-bold"
                      style={
                        doc
                          ? { backgroundColor: meta.bg, color: meta.ink }
                          : { backgroundColor: "var(--v2-tile-deep)", color: "var(--v2-ink4)" }
                      }
                    >
                      {meta.code}
                    </span>
                    <div className="min-w-0">
                      <p
                        className="truncate text-[12.5px] font-semibold"
                        style={{ color: doc ? "var(--v2-ink)" : "var(--v2-ink3)" }}
                      >
                        {meta.title}
                      </p>
                      <p className="v2-num truncate text-[10.5px]" style={{ color: "var(--v2-ink3)" }}>
                        {doc ? `Diunggah ${formatDate(doc.uploaded_at)}` : "Belum tersedia"}
                      </p>
                    </div>
                  </div>

                  {doc && showDocuments && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={loadingKind === k}
                        onClick={() => void openPreview(k)}
                        className="v2-pill inline-flex h-7 items-center gap-1 px-2.5 text-[11px] font-semibold transition-opacity active:opacity-80 disabled:opacity-50"
                        style={{ color: "var(--v2-ink)" }}
                      >
                        <Eye className="size-3" aria-hidden="true" />
                        {loadingKind === k ? "…" : "Lihat"}
                      </button>
                      <a
                        href={`/api/public/${slug}/documents/preview?id=${project.id}&kind=${k}&download=1`}
                        aria-label={`Unduh ${meta.title}`}
                        className="v2-teal-grad grid size-7 place-items-center rounded-lg text-white transition-opacity active:opacity-85"
                      >
                        <Download className="size-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* 4. Activity History Card (FigCraft M6_Hist) */}
        <section className="v2-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14.5px] font-bold" style={{ color: "var(--v2-ink)" }}>
              Riwayat Progres
            </h2>
            <span className="text-[11px] font-medium" style={{ color: "var(--v2-ink4)" }}>
              WIB · Real-time
            </span>
          </div>

          {activity.length === 0 ? (
            <p className="mt-3 text-xs" style={{ color: "var(--v2-ink3)" }}>
              Belum ada riwayat aktivitas.
            </p>
          ) : (
            <ol className="mt-3 space-y-3">
              {activity.slice(0, 10).map((item, idx) => (
                <li key={item.id} className="flex items-start gap-2.5">
                  <span
                    className="mt-1.5 size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: idx === 0 ? "var(--v2-accent)" : "var(--v2-ink4)" }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                      {EVENTS[item.action] ?? item.action}
                    </p>
                    <p className="v2-num mt-0.5 text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                      {item.actor} · {formatDate(item.created_at)} ·{" "}
                      {new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", timeStyle: "short" }).format(
                        new Date(item.created_at),
                      )}{" "}
                      WIB
                    </p>
                    {Object.keys(item.changes).length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {Object.entries(item.changes).map(([key, value]) => {
                          if (!showFinance && key === "po_value") return null;
                          const change =
                            value && typeof value === "object" && "before" in value && "after" in value
                              ? (value as { before: unknown; after: unknown })
                              : null;
                          const fmt = (v: unknown) =>
                            key === "po_value" && typeof v === "string" && /^\d+$/.test(v)
                              ? fullRupiah(v)
                              : key === "progress" && (typeof v === "number" || typeof v === "string")
                                ? `${v}%`
                                : typeof v === "string" || typeof v === "number"
                                  ? String(v)
                                  : "—";
                          return (
                            <span
                              key={key}
                              className="rounded-md px-2 py-0.5 text-[10.5px] font-medium"
                              style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink2)" }}
                            >
                              {FIELDS[key] ?? key}: {change ? `${fmt(change.before)} → ${fmt(change.after)}` : fmt(value)}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {/* Document Preview Modal */}
      <Dialog open={Boolean(preview)} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate">{preview?.name}</DialogTitle>
          </DialogHeader>
          {preview &&
            (preview.mime === "application/pdf" ? (
              <iframe src={preview.url} title={preview.name} className="h-[70vh] w-full rounded-xl border" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview.url} alt={preview.name} className="max-h-[70vh] w-full rounded-xl object-contain" />
            ))}
        </DialogContent>
      </Dialog>
    </div>
  );
}
