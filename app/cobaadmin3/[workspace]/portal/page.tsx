import Link from "next/link";
import { ArrowUpRight, Globe } from "lucide-react";
import { pageMember } from "@/lib/access";
import { readFilters } from "@/lib/domain";
import { listProjects } from "@/lib/project-queries";
import { V2PortalView } from "@/components/cobaadmin2/portal-client";

export const metadata = { title: "Portal Progres Publik" };

export default async function CobaAdmin3Portal({
  params,
}: {
  params: Promise<{ workspace: string }>;
}) {
  const { workspace } = await params;
  const base = `/cobaadmin3/${workspace}`;
  const m = await pageMember(workspace, `${base}/portal`);
  const list = await listProjects(m, {
    ...readFilters({ year: "all" }),
    archived: false,
    size: 25,
    page: 1,
  });

  const live = m.workspace.public_viewer_enabled;

  return (
    <div className="lg:space-y-5">
      {/* MOBILE CURVED CANOPY PORTAL HEADER (< lg) — connects seamlessly to overlapping portal status card below */}
      <section className="v3-curved-header px-4 pt-1 pb-11 sm:px-5 lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <span className="v3-header-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold">
            <Globe className="size-3.5" />
            Portal Publik
          </span>
          <span className="v3-header-chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold">
            <span
              className="size-1.5 rounded-full"
              style={{ backgroundColor: live ? "#34D399" : "#94A3B8" }}
            />
            {live ? "Live" : "Nonaktif"}
          </span>
        </div>

        <h1
          className="mt-3 text-[20px] leading-tight font-bold tracking-[-0.025em]"
          style={{ color: "var(--v3-header-ink)" }}
        >
          Portal Progres Publik
        </h1>
        <p className="mt-0.5 text-[12px]" style={{ color: "var(--v3-header-muted)" }}>
          Akses read-only klien · /progress
        </p>
      </section>

      <div className="space-y-4 px-4 sm:px-5 lg:space-y-5 lg:px-0">
        {/* MOBILE CONNECTED OVERLAPPING PORTAL CARD (< lg) */}
        <section className="v3-hero-surface relative z-10 -mt-7 p-4 lg:hidden">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11.5px] font-medium" style={{ color: "var(--v3-hero-muted)" }}>
                Proyek Tayang ke Klien
              </p>
              <p
                className="v2-num mt-0.5 text-[22px] leading-tight font-bold tracking-[-0.025em]"
                style={{ color: "var(--v3-hero-ink)" }}
              >
                {list.totalCount} PO Aktif
              </p>
            </div>
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={
                live
                  ? { backgroundColor: "var(--v2-success-bg)", color: "var(--v2-success-txt)" }
                  : { backgroundColor: "var(--v2-tile)", color: "var(--v2-ink3)" }
              }
            >
              {live ? "Terbuka Publik" : "Privat"}
            </span>
          </div>

          <p className="mt-1.5 text-[12px]" style={{ color: "var(--v3-hero-muted)" }}>
            Siap dipantau klien secara transparan tanpa login dengan kontrol privasi nominal &amp; dokumen.
          </p>

          <Link
            href="/cobaadmin3/progress"
            target="_blank"
            rel="noopener noreferrer"
            className="v2-teal-grad mt-3.5 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full px-5 text-xs font-semibold text-white"
          >
            Buka Pratinjau V3
            <ArrowUpRight className="size-3.5" />
          </Link>
        </section>

        {/* Desktop quick banner to open V3 /cobaadmin3/progress preview */}
        <div
          className="hidden items-center justify-between gap-3 rounded-2xl px-4 py-3 lg:flex"
          style={{ backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }}
        >
          <span className="text-xs font-medium">
            Pratinjau halaman publik <strong>/progress</strong> dengan desain V3 Calm Teal tersedia di{" "}
            <code className="font-mono font-semibold">/cobaadmin3/progress</code>.
          </span>
          <Link
            href="/cobaadmin3/progress"
            target="_blank"
            rel="noopener noreferrer"
            className="v2-teal-grad inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3.5 text-xs font-semibold text-white"
          >
            Buka /cobaadmin3/progress
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>

        <V2PortalView
          slug={workspace}
          workspaceName={m.workspace.name}
          initial={{
            public_viewer_enabled: m.workspace.public_viewer_enabled,
            public_show_finance: m.workspace.public_show_finance,
            public_show_documents: m.workspace.public_show_documents,
          }}
          ready={m.workspace.public_settings_ready}
          projects={list.rows}
          totalCount={list.totalCount}
        />
      </div>
    </div>
  );
}
