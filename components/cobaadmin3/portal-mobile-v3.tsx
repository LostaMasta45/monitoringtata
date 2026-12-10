"use client";

import { WorkspaceLink as Link } from "@/components/workspace-link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowUpRight, Check, Copy, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { updatePublicSettings } from "@/lib/project-actions";
import { useOnline } from "@/components/workspace-sync";
import type { Project } from "@/lib/domain-display";
import { plantTag, projectStatusMeta } from "@/components/cobaadmin2/format";

const TAG_PALETTES = [
  { bg: "var(--v2-accent-soft)", ink: "var(--v2-accent-soft-txt)" },
  { bg: "var(--v2-warn-bg)", ink: "var(--v2-warn-txt)" },
  { bg: "rgba(37, 99, 235, 0.12)", ink: "#2563EB" },
  { bg: "rgba(124, 58, 237, 0.12)", ink: "#7C3AED" },
];

export function V3PortalMobile({
  slug,
  base,
  initial,
  ready,
  projects,
  totalCount,
  publicBase = "/cobaadmin3/progress",
}: {
  slug: string;
  base: string;
  initial: {
    public_viewer_enabled: boolean;
    public_show_finance: boolean;
    public_show_documents: boolean;
  };
  ready: boolean;
  projects: Project[];
  totalCount: number;
  publicBase?: string;
}) {
  const router = useRouter();
  const online = useOnline();
  const [state, setState] = useState(initial);
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);

  const avgProgress = projects.length
    ? Math.round(projects.reduce((acc, p) => acc + p.progress, 0) / projects.length)
    : 0;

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
      desc: "Izinkan klien membuka /progress tanpa login",
      value: state.public_viewer_enabled,
      onToggle: () => void save({ ...state, public_viewer_enabled: !state.public_viewer_enabled }),
    },
    {
      key: "public_show_finance" as const,
      title: "Sembunyikan Nilai Rupiah",
      desc: "Tampilkan progres & jadwal tanpa nilai kontrak",
      value: !state.public_show_finance,
      onToggle: () => void save({ ...state, public_show_finance: !state.public_show_finance }),
    },
    {
      key: "public_show_documents" as const,
      title: "Izinkan Pratinjau Dokumen",
      desc: "Klien dapat melihat pratinjau PO, BAP, INV, FP",
      value: state.public_show_documents,
      onToggle: () => void save({ ...state, public_show_documents: !state.public_show_documents }),
    },
  ];

  const activeRows = projects.slice(0, 6);

  return (
    <div className="lg:hidden">
      {/* MOBILE CURVED CANOPY PORTAL HEADER (FigCraft 09 + Admin Mobile Light/Dark Style) */}
      <section className="v3-curved-header px-4 pt-1 pb-11 sm:px-5">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href={`${base}/overview`}
              aria-label="Kembali ke Ringkasan"
              className="v3-header-chip grid size-9 shrink-0 place-items-center rounded-full transition-transform active:scale-95"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <h1
                className="truncate text-[18.5px] leading-tight font-bold tracking-[-0.025em]"
                style={{ color: "var(--v3-header-ink)" }}
              >
                Portal Progres Publik
              </h1>
              <p className="mt-0.5 truncate text-[11.5px]" style={{ color: "var(--v3-header-muted)" }}>
                Akses read-only klien · /progress
              </p>
            </div>
          </div>

          <span className="v3-header-chip inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold">
            <span
              className="size-1.5 rounded-full"
              style={{ backgroundColor: state.public_viewer_enabled ? "#34D399" : "#94A3B8" }}
            />
            {state.public_viewer_enabled ? "Live" : "Off"}
          </span>
        </div>

        {/* Frosted URL Copy Capsule inside Canopy (FigCraft UrlCap09) */}
        <div className="v3-header-chip mt-4 flex items-center justify-between gap-2 rounded-full py-1.5 pr-1.5 pl-3.5">
          <span className="truncate text-[12px] font-medium" style={{ color: "var(--v3-header-ink)" }}>
            app.tatabersama.web.id/progress
          </span>
          <button
            type="button"
            onClick={() => void copyLink()}
            className="v3-header-chip-active inline-flex h-7 shrink-0 items-center gap-1 rounded-full px-3 text-[11px] font-bold transition-opacity active:opacity-85"
          >
            {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
            {copied ? "Disalin" : "Salin"}
          </button>
        </div>

        {/* Compact Status Meta Strip (FigCraft Meta09) */}
        <p className="v2-num mt-3 flex flex-wrap items-center gap-1.5 text-[11.5px]">
          <strong style={{ color: "var(--v3-header-ink)" }}>{totalCount} PO Aktif</strong>
          <span style={{ color: "var(--v3-header-muted)" }}>·</span>
          <span className="font-semibold text-teal-200">
            {state.public_show_finance ? "Nominal Rp Tampil" : "Nominal Rp Disembunyikan"}
          </span>
        </p>
      </section>

      {/* BODY */}
      <div className="space-y-4 px-4 sm:px-5">
        {/* 1. Connected Overlapping Visibility Toggles Card (FigCraft Card_Toggles09) */}
        <section className="v3-hero-surface relative z-10 -mt-7 p-4">
          <div>
            <h2 className="text-[15px] font-bold tracking-[-0.015em]" style={{ color: "var(--v3-hero-ink)" }}>
              Kontrol Visibilitas Portal
            </h2>
            <p className="mt-0.5 text-[11.5px]" style={{ color: "var(--v3-hero-muted)" }}>
              Atur akses, nominal Rupiah, dan pratinjau dokumen klien
            </p>
          </div>

          {!ready && (
            <div
              className="mt-3 flex items-center gap-2 rounded-2xl px-3 py-2 text-xs"
              style={{ backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }}
            >
              <TriangleAlert className="size-4 shrink-0" />
              <span>Migrasi pengaturan portal belum diterapkan di Supabase.</span>
            </div>
          )}

          <div className="mt-3.5 divide-y" style={{ borderColor: "var(--v2-divider)" }}>
            {switches.map((sw) => {
              const disabled =
                pending ||
                !online ||
                !ready ||
                (sw.key !== "public_viewer_enabled" && !state.public_viewer_enabled);
              return (
                <div
                  key={sw.key}
                  className={`flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0.5 ${disabled ? "opacity-50" : ""}`}
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold" style={{ color: "var(--v3-hero-ink)" }}>
                      {sw.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug" style={{ color: "var(--v3-hero-muted)" }}>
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

        {/* 2. Teal Gradient Client Preview Card (FigCraft Card_Preview09 — .v3-bento-emerald) */}
        <section className="v3-bento-emerald p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[14.5px] font-bold tracking-[-0.015em]">
                Pratinjau Tampilan Klien (/progress)
              </p>
              <p className="v3-bento-sub mt-0.5 text-[11.5px]">
                Read-only · {state.public_show_finance ? "Nominal Rp tampil" : "Tanpa nominal Rp"}
              </p>
            </div>
            <Link
              href={publicBase}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-white px-3 text-[11.5px] font-bold text-[#0F766E] shadow-xs transition-opacity active:opacity-85"
            >
              Buka
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-3.5">
            <div className="flex items-center justify-between text-[11.5px] font-semibold">
              <span>Rata-rata Progres Gabungan</span>
              <span className="v2-num">{avgProgress}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-white" style={{ width: `${avgProgress}%` }} />
            </div>
          </div>
        </section>

        {/* 3. Active Projects in Public Portal (FigCraft PortalRow09_1..n) */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold tracking-[-0.015em]" style={{ color: "var(--v2-ink)" }}>
              Proyek Aktif di Portal Publik
            </h2>
            <Link
              href={`${base}/projects`}
              className="text-[11.5px] font-semibold"
              style={{ color: "var(--v2-accent-soft-txt)" }}
            >
              Semua {totalCount} PO →
            </Link>
          </div>

          <div className="space-y-2">
            {activeRows.map((p, idx) => {
              const st = projectStatusMeta(p);
              const palette = TAG_PALETTES[idx % TAG_PALETTES.length];
              return (
                <Link
                  key={p.id}
                  href={`${publicBase}/projects/${p.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="v2-card flex items-center justify-between gap-3 p-3.5 transition-transform active:scale-[0.99]"
                >
                  <span
                    className="grid size-9 shrink-0 place-items-center rounded-xl text-[11px] font-bold"
                    style={{ backgroundColor: palette.bg, color: palette.ink }}
                  >
                    {plantTag(p.plant_name, idx)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold" style={{ color: "var(--v2-ink)" }}>
                      {p.po_number} · {p.description}
                    </p>
                    <p className="v2-num mt-0.5 truncate text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                      {p.plant_name} · {p.progress}% · {st.label}
                    </p>
                  </div>
                  <ArrowUpRight className="size-4 shrink-0" style={{ color: "var(--v2-accent)" }} aria-hidden="true" />
                </Link>
              );
            })}
            {!activeRows.length && (
              <p className="v2-card py-8 text-center text-xs" style={{ color: "var(--v2-ink3)" }}>
                Belum ada PO aktif pada workspace ini.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
