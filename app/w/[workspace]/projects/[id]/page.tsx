import { WorkspaceLink as Link } from "@/components/workspace-link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  FilePenLine,
  Globe,
  MapPin,
  ReceiptText,
  UserRound,
} from "lucide-react";
import { pageMember } from "@/lib/access";
import { alarmLabel, formatDate, rupiah, urlFilters, uuid, type Search } from "@/lib/domain";
import { projectDetail } from "@/lib/project-queries";
import { ArchivePO, NextStage } from "@/components/project-mutations";
import { QuickProgress } from "@/components/quick-progress";
import { ReportDownload } from "@/components/report-download";
import { V2DetailDocs } from "@/components/cobaadmin2/detail-docs-client";
import { projectStatusMeta } from "@/components/cobaadmin2/format";
import { V3AnimatedBar, V3MoneyCounter, V3NumberCounter } from "@/components/cobaadmin3/motion-kit";

export const metadata = { title: "Detail PO" };

const EVENT_LABELS: Record<string, string> = {
  created: "PO dibuat",
  updated: "Data PO diperbarui",
  progress: "Progres lapangan diperbarui",
  stage: "Status tahap berubah",
  archived: "PO diarsipkan",
  restored: "PO dipulihkan",
  document_saved: "Dokumen diunggah / diperbarui",
  document_removed: "Dokumen dihapus",
  imported: "PO diimpor",
};

const FIELD_LABELS: Record<string, string> = {
  po_number: "Nomor PO",
  plant_id: "Plant",
  description: "Deskripsi",
  po_value: "Nilai PO",
  pic: "PIC",
  po_date: "Tanggal PO",
  deadline_date: "Target BAP",
  status: "Status",
  progress: "Progres",
  bap_date: "BAP aktual",
  invoice_date: "Tanggal invoice",
  paid_date: "Tanggal pembayaran",
  notes: "Catatan",
  archived_at: "Waktu arsip",
  kind: "Jenis dokumen",
};

function formatChangeValue(key: string, val: unknown): string {
  if (key === "po_value" && typeof val === "string" && /^\d+$/.test(val)) {
    return rupiah(val);
  }
  if (typeof val === "string" || typeof val === "number") return String(val);
  return "—";
}

export default async function CobaAdmin3ProjectDetail({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string; id: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace, id }, raw] = await Promise.all([params, searchParams]);
  if (!uuid.safeParse(id).success) notFound();

  const base = `/w/${workspace}`;
  const query = urlFilters(raw);
  const m = await pageMember(workspace, `${base}/projects/${id}${query}`);
  const activityPage =
    typeof raw.activity === "string" && /^[0-9]{1,5}$/.test(raw.activity)
      ? Math.max(1, Number(raw.activity))
      : 1;

  const record = await projectDetail(m, id, activityPage);
  if (!record) notFound();

  const { project: p, documents, activity } = record;
  const st = projectStatusMeta(p);
  const publicVisible = m.workspace.public_viewer_enabled && !p.archived_at;

  const milestones = [
    {
      label: "BAP Aktual",
      date: p.bap_date ? formatDate(p.bap_date) : "Belum dicatat",
      done: Boolean(p.bap_date),
    },
    {
      label: "Invoice Terbit",
      date: p.invoice_date ? formatDate(p.invoice_date) : "Belum dicatat",
      done: Boolean(p.invoice_date),
    },
    {
      label: "Pembayaran Cair",
      date: p.paid_date ? formatDate(p.paid_date) : "Belum dicatat",
      done: Boolean(p.paid_date),
    },
  ];

  return (
    <div className="lg:space-y-5">
      {/* MOBILE CURVED CANOPY DETAIL HEADER (< lg) — connects seamlessly to overlapping progress card below */}
      <section
        className={`${p.archived_at ? "v3-curved-archive" : "v3-curved-header"} px-4 pt-1 pb-11 sm:px-5 lg:hidden`}
      >
        <div className="flex items-center justify-between gap-2">
          <Link
            href={`${base}/projects${query}`}
            className="v3-header-chip inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold"
          >
            <ArrowLeft className="size-3.5" />
            Daftar PO
          </Link>
          <div className="flex items-center gap-1.5">
            <span className="v3-header-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold">
              <span className="size-1.5 rounded-full" style={{ backgroundColor: st.dotColor }} />
              {st.label}
            </span>
            {p.archived_at && (
              <span className="v3-header-chip-active rounded-full px-2.5 py-1 text-[11px] font-semibold">
                Arsip
              </span>
            )}
          </div>
        </div>

        <h1
          className="mt-3 truncate text-[20px] leading-tight font-bold tracking-[-0.025em]"
          style={{ color: p.archived_at ? "#FFFFFF" : "var(--v3-header-ink)" }}
        >
          {p.po_number}
        </h1>
        <p
          className="mt-0.5 truncate text-[12px]"
          style={{ color: p.archived_at ? "rgba(255,255,255,0.82)" : "var(--v3-header-muted)" }}
        >
          {p.plant_name} · PIC {p.pic || "Belum ditentukan"}
        </p>
      </section>

      {/* BODY WRAPPER */}
      <div className="space-y-4 px-4 sm:px-5 lg:space-y-5 lg:px-0">
        {/* MOBILE CONNECTED OVERLAPPING PROGRESS & CONTRACT CARD (< lg) */}
        <section
          className={`${p.archived_at ? "v3-archive-surface" : "v3-hero-surface"} relative z-10 -mt-7 p-4 lg:hidden`}
        >
          <p
            className="text-[13.5px] leading-snug font-semibold"
            style={{ color: p.archived_at ? "var(--v3-archive-ink)" : "var(--v3-hero-ink)" }}
          >
            {p.description}
          </p>

          <div className="v3-hero-inner mt-3 flex items-end justify-between gap-3 p-3.5">
            <div>
              <span className="text-[11px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                Progres Lapangan
              </span>
              <p
                className="v2-num mt-0.5 text-[30px] leading-none font-bold tracking-[-0.04em]"
                style={{ color: "var(--v2-ink)" }}
              >
                <V3NumberCounter value={p.progress} initialText={`${p.progress}%`} suffix="%" />
              </p>
            </div>
            <div className="text-right">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                style={{ backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }}
              >
                <CalendarClock className="size-3" />
                {alarmLabel(p)}
              </span>
              <p
                className="v2-money v2-num mt-1.5 text-[13.5px] font-bold"
                style={{ color: "var(--v2-accent-soft-txt)" }}
              >
                <V3MoneyCounter value={p.po_value} initialText={rupiah(p.po_value)} delay={0.05} />
              </p>
            </div>
          </div>

          <V3AnimatedBar
            percent={p.progress}
            minVisiblePercent={2}
            trackClassName="mt-3 h-2"
            trackStyle={{ backgroundColor: "var(--v2-tile)" }}
            barStyle={{ backgroundColor: "var(--v2-accent)" }}
          />
        </section>

        {/* Mobile Actions Row */}
        <div className="flex flex-wrap items-center gap-2 lg:hidden">
          {m.admin && !p.archived_at && (
            <>
              <NextStage slug={workspace} project={p} />
              <Link
                href={`${base}/projects/${id}/edit${query}`}
                className="v2-teal-grad inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white"
              >
                <FilePenLine className="size-3.5" />
                Edit PO
              </Link>
            </>
          )}
          <ReportDownload base={`/w/${workspace}`} projectId={id} />
          {m.admin && <ArchivePO slug={workspace} project={p} back={`${base}/projects${query}`} />}
        </div>

        {/* DESKTOP TOP BREADCRUMB + TITLE + ACTIONS (>= lg) */}
        <div className="hidden space-y-3 lg:block">
          <Link
            href={`${base}/projects${query}`}
            className="v2-pill inline-flex h-9 items-center gap-2 px-3.5 text-xs font-medium transition-opacity hover:opacity-80"
            style={{ color: "var(--v2-ink2)" }}
          >
            <ArrowLeft className="size-3.5" />
            Kembali ke Daftar PO
          </Link>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1
                  className="text-[24px] leading-tight font-semibold tracking-[-0.03em] sm:text-[26px]"
                  style={{ color: "var(--v2-ink)" }}
                >
                  {p.po_number}
                </h1>
                <span
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold"
                  style={{ backgroundColor: "var(--v2-tile)", color: st.textColor }}
                >
                  <span className="size-1.5 rounded-full" style={{ backgroundColor: st.dotColor }} />
                  {st.label}
                </span>
                {p.archived_at && (
                  <span
                    className="rounded-full px-3 py-1 text-xs font-semibold"
                    style={{ backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }}
                  >
                    Diarsipkan
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-[14px] font-medium" style={{ color: "var(--v2-ink2)" }}>
                {p.description}
              </p>
              <p className="mt-1 text-xs" style={{ color: "var(--v2-ink3)" }}>
                {p.plant_name} · Terbit {formatDate(p.po_date)} · PIC {p.pic || "Belum ditentukan"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {m.admin && !p.archived_at && (
                <>
                  <NextStage slug={workspace} project={p} />
                  <Link
                    href={`${base}/projects/${id}/edit${query}`}
                    className="v2-pill inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap px-4 text-xs font-semibold transition-opacity hover:opacity-85"
                    style={{ color: "var(--v2-ink)" }}
                  >
                    <FilePenLine className="size-3.5" />
                    Edit PO
                  </Link>
                </>
              )}
              {m.admin && <ArchivePO slug={workspace} project={p} back={`${base}/projects${query}`} />}
              <ReportDownload base={`/w/${workspace}`} projectId={id} />
            </div>
          </div>
        </div>

        {/* Row 1: Aligned 50/50 Grid */}
        <div className="grid min-w-0 gap-5 xl:grid-cols-2">
          {/* Left: Progress Hero (Desktop) + 2x2 Metadata */}
          <section className="v2-card flex flex-col gap-4 p-5 sm:p-6">
            <div className="v2-hero-card hidden p-5 lg:block">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-white/85">Progres Lapangan Aktual</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-3 py-1 text-[11px] font-semibold text-white">
                  <CalendarClock className="size-3" />
                  {alarmLabel(p)}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                <p className="v2-num text-[42px] leading-none font-bold tracking-[-0.04em] text-white">
                  {p.progress}%
                </p>
                <div className="text-right">
                  <p className="text-[11px] text-white/75">Target BAP</p>
                  <p className="v2-num text-sm font-semibold text-white">{formatDate(p.deadline_date)}</p>
                </div>
              </div>

              <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/22">
                <div
                  className="h-full rounded-full bg-white transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, p.progress))}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="v2-tile p-4">
                <div className="flex items-center gap-2 text-[11.5px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                  <ReceiptText className="size-3.5" />
                  Nilai Kontrak
                </div>
                <p className="v2-num mt-1.5 text-[15px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                  {rupiah(p.po_value)}
                </p>
              </div>

              <div className="v2-tile p-4">
                <div className="flex items-center gap-2 text-[11.5px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                  <MapPin className="size-3.5" />
                  Lokasi Plant
                </div>
                <p className="mt-1.5 truncate text-[15px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                  {p.plant_name}
                </p>
              </div>

              <div className="v2-tile p-4">
                <div className="flex items-center gap-2 text-[11.5px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                  <UserRound className="size-3.5" />
                  Penanggung Jawab
                </div>
                <p className="mt-1.5 truncate text-[15px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                  {p.pic || "Belum ditentukan"}
                </p>
              </div>

              <div className="v2-tile p-4">
                <div className="flex items-center gap-2 text-[11.5px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                  <Globe className="size-3.5" />
                  Portal Publik
                </div>
                <p
                  className="mt-1.5 text-[14px] font-semibold"
                  style={{ color: publicVisible ? "var(--v2-accent-soft-txt)" : "var(--v2-ink2)" }}
                >
                  {publicVisible ? "Tampil di /progress" : "Internal Only"}
                </p>
              </div>
            </div>

            {p.notes && (
              <div className="v2-tile p-4">
                <p className="text-[11.5px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                  Catatan Lapangan
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-[13px] leading-relaxed" style={{ color: "var(--v2-ink2)" }}>
                  {p.notes}
                </p>
              </div>
            )}
          </section>

          {/* Right: 4-Slot Document Checklist */}
          <V2DetailDocs slug={workspace} project={p} docs={documents} admin={m.admin && !p.archived_at} />
        </div>

        {/* Row 2: Aligned 50/50 Grid */}
        <div className="grid min-w-0 gap-5 xl:grid-cols-2">
          <section className="v2-card flex flex-col gap-4 p-5 sm:p-6">
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
                Ringkasan Pembayaran PO
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
                Tahapan penagihan dari verifikasi BAP hingga pencairan dana.
              </p>
            </div>

            {/* Adaptive Light/Dark Contract Value Card (Mobile) + Original Desktop v2-dark-card */}
            <div className="v3-bento-emerald p-4 sm:p-5 lg:hidden">
              <div className="flex items-center justify-between gap-2">
                <span className="v3-bento-sub text-xs font-medium">Total Nilai Kontrak</span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  style={{ backgroundColor: "var(--v3-bento-teal-icon)", color: "var(--v3-bento-teal-ink)" }}
                >
                  {st.label}
                </span>
              </div>
              <p className="v2-num mt-2.5 text-[24px] leading-tight font-bold tracking-[-0.03em] sm:text-[26px]">
                {rupiah(p.po_value)}
              </p>
              <div
                className="v3-bento-sub mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[11.5px] font-medium"
                style={{ borderColor: "var(--v3-bento-teal-border)" }}
              >
                <span>Terbit PO · {formatDate(p.po_date)}</span>
                <span>Target · {formatDate(p.deadline_date)}</span>
              </div>
            </div>
            <div className="v2-dark-card hidden p-4 sm:p-5 lg:block">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-white/70">Total Nilai Kontrak</span>
                <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  {st.label}
                </span>
              </div>
              <p className="v2-num mt-2.5 text-[24px] leading-tight font-bold tracking-[-0.03em] text-white sm:text-[26px]">
                {rupiah(p.po_value)}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-3 text-[11.5px] text-white/70">
                <span>Terbit PO · {formatDate(p.po_date)}</span>
                <span>Target · {formatDate(p.deadline_date)}</span>
              </div>
            </div>

            <div className="space-y-2.5">
              {milestones.map((ms) => (
                <div
                  key={ms.label}
                  className="v2-tile flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex items-center gap-2.5">
                    {ms.done ? (
                      <CheckCircle2 className="size-4 shrink-0" style={{ color: "var(--v2-success)" }} />
                    ) : (
                      <Clock className="size-4 shrink-0" style={{ color: "var(--v2-ink4)" }} />
                    )}
                    <span className="text-[13px] font-medium" style={{ color: "var(--v2-ink)" }}>
                      {ms.label}
                    </span>
                  </div>
                  <span
                    className="v2-num shrink-0 whitespace-nowrap text-xs font-semibold"
                    style={{ color: ms.done ? "var(--v2-ink)" : "var(--v2-ink3)" }}
                  >
                    {ms.date}
                  </span>
                </div>
              ))}
            </div>

            {m.admin && !p.archived_at && (
              <div className="v2-tile mt-auto p-4">
                <p className="mb-2.5 text-xs font-semibold" style={{ color: "var(--v2-ink2)" }}>
                  Pembaruan Cepat
                </p>
                {p.status === "berjalan" ? (
                  <QuickProgress slug={workspace} project={p} />
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs" style={{ color: "var(--v2-ink3)" }}>
                      {p.status === "terbayar"
                        ? "Seluruh tahapan PO telah selesai dan lunas."
                        : "Lanjutkan PO ke tahap berikutnya saat dokumen siap."}
                    </span>
                    <NextStage slug={workspace} project={p} />
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="v2-card flex flex-col p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
                  Riwayat Progres &amp; Aktivitas
                </h2>
                <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
                  Jejak audit otomatis setiap perubahan progres, status, dan berkas PO.
                </p>
              </div>
              <span
                className="v2-num rounded-full px-3 py-1 text-[11px] font-semibold"
                style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink2)" }}
              >
                Hal. {activityPage}
              </span>
            </div>

            {activity.length === 0 ? (
              <div className="v2-tile flex flex-1 items-center justify-center py-12 text-center text-sm" style={{ color: "var(--v2-ink3)" }}>
                Belum ada aktivitas pada halaman ini.
              </div>
            ) : (
              <ol className="relative space-y-3">
                {activity.slice(0, 20).map((item, idx) => {
                  const timeWib = new Intl.DateTimeFormat("id-ID", {
                    timeZone: "Asia/Jakarta",
                    timeStyle: "short",
                  }).format(new Date(item.created_at));
                  const entries = Object.entries(item.changes);
                  return (
                    <li key={item.id} className="v2-tile flex gap-3.5 px-4 py-3.5">
                      <div className="mt-1 flex flex-col items-center">
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: idx === 0 ? "var(--v2-accent)" : "var(--v2-ink4)",
                          }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-[13px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                            {EVENT_LABELS[item.action] ?? item.action}
                          </p>
                          <span className="v2-num text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                            {formatDate(item.created_at)} · {timeWib} WIB
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
                          Oleh {item.actor}
                        </p>
                        {item.reason && (
                          <p className="mt-1.5 text-xs" style={{ color: "var(--v2-ink2)" }}>
                            Alasan: {item.reason}
                          </p>
                        )}
                        {entries.length > 0 && (
                          <details className="mt-2">
                            <summary
                              className="cursor-pointer text-[11.5px] font-medium select-none"
                              style={{ color: "var(--v2-accent-soft-txt)" }}
                            >
                              Lihat detail perubahan ({entries.length})
                            </summary>
                            <dl className="mt-2 grid gap-1.5 rounded-xl p-3 text-xs" style={{ backgroundColor: "var(--v2-surface)" }}>
                              {entries.map(([key, value]) => {
                                const change =
                                  value && typeof value === "object" && "before" in value && "after" in value
                                    ? (value as { before: unknown; after: unknown })
                                    : null;
                                return (
                                  <div key={key} className="flex flex-wrap justify-between gap-2">
                                    <dt className="font-medium" style={{ color: "var(--v2-ink3)" }}>
                                      {FIELD_LABELS[key] ?? key}
                                    </dt>
                                    <dd className="v2-num break-words font-medium" style={{ color: "var(--v2-ink)" }}>
                                      {change
                                        ? `${formatChangeValue(key, change.before)} → ${formatChangeValue(key, change.after)}`
                                        : formatChangeValue(key, value)}
                                    </dd>
                                  </div>
                                );
                              })}
                            </dl>
                          </details>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            {(activityPage > 1 || activity.length > 20) && (
              <div className="mt-4 flex items-center justify-end gap-2">
                {activityPage > 1 && (
                  <Link
                    href={`${base}/projects/${id}${urlFilters(raw, { activity: String(activityPage - 1) })}`}
                    className="v2-pill inline-flex h-9 items-center px-4 text-xs font-medium"
                    style={{ color: "var(--v2-ink2)" }}
                  >
                    ← Sebelumnya
                  </Link>
                )}
                {activity.length > 20 && (
                  <Link
                    href={`${base}/projects/${id}${urlFilters(raw, { activity: String(activityPage + 1) })}`}
                    className="v2-pill inline-flex h-9 items-center px-4 text-xs font-medium"
                    style={{ color: "var(--v2-ink2)" }}
                  >
                    Berikutnya →
                  </Link>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
