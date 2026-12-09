"use client";

import { WorkspaceLink as Link } from "@/components/workspace-link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Check, Copy, Globe, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { updatePublicSettings } from "@/lib/project-actions";
import { useOnline } from "@/components/workspace-sync";
import { formatDate, type Project } from "@/lib/domain-display";
import { fullRupiah, projectStatusMeta } from "./format";

export function V2PortalView({
  slug,
  workspaceName,
  initial,
  ready,
  projects,
  totalCount,
}: {
  slug: string;
  workspaceName: string;
  initial: {
    public_viewer_enabled: boolean;
    public_show_finance: boolean;
    public_show_documents: boolean;
  };
  ready: boolean;
  projects: Project[];
  totalCount: number;
}) {
  const router = useRouter();
  const online = useOnline();
  const [state, setState] = useState(initial);
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);

  async function save(next: typeof state) {
    const prev = state;
    setState(next);
    setPending(true);
    try {
      const res = await updatePublicSettings(slug, next);
      if (!res.ok) {
        setState(prev);
        toast.error(res.error.message);
        return;
      }
      toast.success("Pengaturan Portal Publik diperbarui");
      router.refresh();
    } catch {
      setState(prev);
      toast.error("Koneksi terputus. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  async function copyLink() {
    try {
      const url = typeof window !== "undefined" ? `${window.location.origin}/progress` : "/progress";
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Tautan /progress disalin");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Gagal menyalin tautan");
    }
  }

  const switches = [
    {
      key: "public_viewer_enabled" as const,
      title: "Publikasikan Portal Klien",
      desc: `${totalCount} PO aktif tampil di halaman publik tanpa login`,
      value: state.public_viewer_enabled,
      onToggle: () => void save({ ...state, public_viewer_enabled: !state.public_viewer_enabled }),
    },
    {
      key: "public_show_finance" as const,
      title: "Sembunyikan Nilai Rupiah",
      desc: "Hanya tampilkan progres lapangan & status proyek",
      value: !state.public_show_finance,
      onToggle: () => void save({ ...state, public_show_finance: !state.public_show_finance }),
    },
    {
      key: "public_show_documents" as const,
      title: "Izinkan Pratinjau Dokumen",
      desc: "Klien dapat membuka pratinjau file dokumen terunggah",
      value: state.public_show_documents,
      onToggle: () => void save({ ...state, public_show_documents: !state.public_show_documents }),
    },
  ];

  const previewProjects = projects.slice(0, 3);
  const activeRows = projects.slice(0, 6);

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[25px] leading-tight font-semibold tracking-[-0.03em] sm:text-[28px]" style={{ color: "var(--v2-ink)" }}>
            Portal Progres Publik
          </h1>
          <p className="mt-1 text-[13px] leading-relaxed" style={{ color: "var(--v2-ink3)" }}>
            Bagikan progres pengerjaan lapangan secara transparan kepada klien tanpa perlu login.
          </p>
        </div>

        <div className="grid w-full grid-cols-2 items-center gap-2.5 sm:flex sm:w-auto">
          <button
            type="button"
            onClick={() => void copyLink()}
            className="v2-pill inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap px-4 text-xs font-semibold transition-opacity hover:opacity-90"
            style={{ color: "var(--v2-ink)" }}
          >
            {copied ? <Check className="size-3.5" style={{ color: "var(--v2-success)" }} /> : <Copy className="size-3.5" />}
            {copied ? "Tersalin" : "Salin Link"}
          </button>
          <Link
            href="/progress"
            target="_blank"
            rel="noopener noreferrer"
            className="v2-dark-btn inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 text-xs font-semibold transition-opacity hover:opacity-90"
          >
            Buka Portal
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </div>

      {/* Top Row: Shared 12-Column Grid (4 + 8) */}
      <div className="grid min-w-0 gap-5 xl:grid-cols-12">
        {/* Controls Card */}
        <section className="v2-card flex flex-col p-5 sm:p-6 xl:col-span-4">
          <h2 className="text-[16px] font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
            Kontrol Portal Publik
          </h2>
          <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
            {state.public_viewer_enabled
              ? "Tautan publik aktif tanpa perlu login klien"
              : "Portal publik sedang dinonaktifkan"}
          </p>

          {!ready && (
            <div
              className="mt-3 flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs"
              style={{ backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }}
            >
              <TriangleAlert className="size-4 shrink-0" />
              <span>Migrasi pengaturan portal belum diterapkan di Supabase.</span>
            </div>
          )}

          {/* URL Bar */}
          <div
            className="mt-4 flex items-center justify-between gap-2 rounded-full py-1.5 pr-1.5 pl-3.5"
            style={{ backgroundColor: "var(--v2-tile)" }}
          >
            <div className="flex min-w-0 items-center gap-2">
              <Globe className="size-4 shrink-0" style={{ color: "var(--v2-accent)" }} />
              <span className="truncate text-xs font-medium" style={{ color: "var(--v2-ink)" }}>
                /progress
              </span>
            </div>
            <button
              type="button"
              onClick={() => void copyLink()}
              className="shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-opacity hover:opacity-85"
              style={{ backgroundColor: "var(--v2-surface)", color: "var(--v2-ink)" }}
            >
              {copied ? "Disalin" : "Salin"}
            </button>
          </div>

          {/* Toggle Rows */}
          <div className="mt-5 space-y-5">
            {switches.map((sw) => {
              const disabled =
                pending ||
                !online ||
                !ready ||
                (sw.key !== "public_viewer_enabled" && !state.public_viewer_enabled);
              return (
                <div
                  key={sw.key}
                  className={`flex items-center justify-between gap-4 ${disabled ? "opacity-50" : ""}`}
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                      {sw.title}
                    </p>
                    <p className="mt-0.5 text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                      {sw.desc}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={sw.value}
                    disabled={disabled}
                    onClick={sw.onToggle}
                    className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors"
                    style={{
                      backgroundColor: sw.value ? "var(--v2-accent)" : "var(--v2-tile-deep)",
                    }}
                  >
                    <span
                      className={`inline-block size-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                        sw.value ? "translate-x-5.5" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Live Client Preview Card */}
        <section className="v2-card flex flex-col p-5 sm:p-6 xl:col-span-8">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
              Pratinjau Tampilan Klien (/progress)
            </h2>
            <span
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: state.public_viewer_enabled ? "var(--v2-success-bg)" : "var(--v2-tile)",
                color: state.public_viewer_enabled ? "var(--v2-success-txt)" : "var(--v2-ink3)",
              }}
            >
              <span
                className="size-1.5 rounded-full"
                style={{
                  backgroundColor: state.public_viewer_enabled ? "var(--v2-success)" : "var(--v2-ink4)",
                }}
              />
              {state.public_viewer_enabled ? "Live" : "Nonaktif"}
            </span>
          </div>

          <div className="v2-tile flex flex-1 flex-col gap-3.5 p-4">
            {/* Banner Preview */}
            <div className="v2-teal-grad rounded-[14px] px-4 py-3.5">
              <p className="text-[14.5px] font-bold text-white">
                {workspaceName} · Portal Progres Proyek
              </p>
              <p className="mt-0.5 text-[11.5px] text-white/85">
                Pembaruan real-time pengerjaan lapangan · {totalCount} Proyek Aktif
              </p>
            </div>

            {/* 3 Mini Client Cards */}
            <div className="grid flex-1 gap-3 sm:grid-cols-3">
              {previewProjects.map((p) => {
                const st = projectStatusMeta(p);
                return (
                  <div
                    key={p.id}
                    className="flex flex-col rounded-[14px] p-3.5"
                    style={{ backgroundColor: "var(--v2-surface)" }}
                  >
                    <span
                      className="inline-flex w-fit max-w-full truncate rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: "var(--v2-accent-soft)",
                        color: "var(--v2-accent-soft-txt)",
                      }}
                    >
                      {p.plant_name}
                    </span>
                    <p
                      className="mt-2.5 line-clamp-2 text-[12.5px] leading-snug font-semibold"
                      style={{ color: "var(--v2-ink)" }}
                    >
                      {p.description}
                    </p>

                    <div className="mt-auto pt-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="v2-num text-[20px] font-bold" style={{ color: "var(--v2-ink)" }}>
                          {p.progress}%
                        </span>
                        <span className="text-[11px] font-semibold" style={{ color: st.textColor }}>
                          {st.label}
                        </span>
                      </div>
                      <div
                        className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
                        style={{ backgroundColor: "var(--v2-tile-deep)" }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${p.progress}%`, backgroundColor: st.barColor }}
                        />
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[10.5px]" style={{ color: "var(--v2-ink3)" }}>
                        <span>Target {formatDate(p.deadline_date)}</span>
                        {state.public_show_finance && (
                          <span className="v2-money v2-num font-semibold" style={{ color: "var(--v2-ink2)" }}>
                            {fullRupiah(p.po_value)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {previewProjects.length === 0 && (
                <div
                  className="col-span-3 rounded-[14px] py-8 text-center text-xs"
                  style={{ backgroundColor: "var(--v2-surface)", color: "var(--v2-ink3)" }}
                >
                  Belum ada PO aktif untuk dipratinjau di portal publik.
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Table: Active Projects in Public Portal */}
      <section className="v2-card overflow-hidden p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-[16px] font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
            Proyek Aktif di Portal Publik
          </h2>
          <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
            Seluruh PO non-arsip otomatis tersinkronisasi ke halaman /progress saat portal aktif
          </p>
        </div>

        {/* Native Mobile Card List */}
        <div className="space-y-2.5 md:hidden">
          {activeRows.length === 0 ? (
            <div className="v2-tile py-10 text-center text-xs" style={{ color: "var(--v2-ink3)" }}>
              Belum ada PO aktif yang tersinkronisasi ke portal publik.
            </div>
          ) : (
            activeRows.map((p) => {
              const st = projectStatusMeta(p);
              return (
                <Link
                  key={p.id}
                  href={`/progress/projects/${p.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="v2-tile block p-3.5 transition-transform active:scale-[0.99]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12.5px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                      {p.po_number}
                    </span>
                    <span
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                      style={{
                        backgroundColor: state.public_viewer_enabled ? st.bgColor : "var(--v2-surface)",
                        color: state.public_viewer_enabled ? st.textColor : "var(--v2-ink3)",
                      }}
                    >
                      <span
                        className="size-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: state.public_viewer_enabled ? st.dotColor : "var(--v2-ink4)" }}
                      />
                      {state.public_viewer_enabled ? `Tampil · ${st.label}` : "Disembunyikan"}
                    </span>
                  </div>

                  <p className="mt-2 line-clamp-2 text-[13px] leading-snug font-semibold" style={{ color: "var(--v2-ink)" }}>
                    {p.description}
                  </p>

                  <div className="mt-2.5 flex items-center gap-2.5">
                    <div
                      className="h-1.5 flex-1 overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--v2-tile-deep)" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${p.progress}%`, backgroundColor: st.barColor }}
                      />
                    </div>
                    <span className="v2-num text-[11.5px] font-bold whitespace-nowrap" style={{ color: "var(--v2-ink)" }}>
                      {p.progress}%
                    </span>
                  </div>

                  <div
                    className="mt-3 flex items-center justify-between gap-2 border-t pt-2.5"
                    style={{ borderColor: "var(--v2-divider)" }}
                  >
                    <span
                      className="inline-flex max-w-[60%] truncate rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                      style={{
                        backgroundColor: "var(--v2-accent-soft)",
                        color: "var(--v2-accent-soft-txt)",
                      }}
                    >
                      {p.plant_name}
                    </span>
                    <span
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold"
                      style={{ color: "var(--v2-accent)" }}
                    >
                      Pratinjau <ArrowUpRight className="size-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <div className="min-w-[760px]">
            <div
              className="grid grid-cols-[140px_minmax(0,1.6fr)_150px_96px_150px_110px] items-center gap-4 rounded-[12px] px-4 py-2.5 text-[11.5px] font-medium whitespace-nowrap"
              style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink3)" }}
            >
              <span>Nomor PO</span>
              <span>Pekerjaan</span>
              <span>Plant</span>
              <span>Progres</span>
              <span>Status Publik</span>
              <span className="text-right">Pratinjau</span>
            </div>

            <div className="mt-1.5 divide-y" style={{ borderColor: "var(--v2-divider)" }}>
              {activeRows.map((p) => {
                const st = projectStatusMeta(p);
                return (
                  <div
                    key={p.id}
                    className="grid grid-cols-[140px_minmax(0,1.6fr)_150px_96px_150px_110px] items-center gap-4 px-4 py-3.5"
                  >
                    <span className="truncate text-[12.5px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                      {p.po_number}
                    </span>
                    <span className="truncate text-[12.5px] font-medium" style={{ color: "var(--v2-ink)" }}>
                      {p.description}
                    </span>
                    <div>
                      <span
                        className="inline-flex max-w-full truncate rounded-full px-3 py-1 text-[11px] font-semibold"
                        style={{
                          backgroundColor: "var(--v2-accent-soft)",
                          color: "var(--v2-accent-soft-txt)",
                        }}
                      >
                        {p.plant_name}
                      </span>
                    </div>
                    <span className="v2-num text-[12.5px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                      {p.progress}%
                    </span>
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium" style={{ color: state.public_viewer_enabled ? st.textColor : "var(--v2-ink3)" }}>
                      <span
                        className="size-1.5 rounded-full"
                        style={{ backgroundColor: state.public_viewer_enabled ? st.dotColor : "var(--v2-ink4)" }}
                      />
                      {state.public_viewer_enabled ? `Tampil · ${st.label}` : "Disembunyikan"}
                    </span>
                    <div className="text-right">
                      <Link
                        href={`/progress/projects/${p.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                        style={{ color: "var(--v2-accent)" }}
                      >
                        Lihat <ArrowUpRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
