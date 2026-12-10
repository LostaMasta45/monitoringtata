import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { pageMember } from "@/lib/access";
import { readFilters } from "@/lib/domain";
import { listProjects } from "@/lib/project-queries";
import { V2PortalView } from "@/components/cobaadmin2/portal-client";
import { V3PortalMobile } from "@/components/cobaadmin3/portal-mobile-v3";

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

  const initialSettings = {
    public_viewer_enabled: m.workspace.public_viewer_enabled,
    public_show_finance: m.workspace.public_show_finance,
    public_show_documents: m.workspace.public_show_documents,
  };

  return (
    <div className="lg:space-y-5">
      {/* MOBILE FIGCRAFT 09 PORTAL VIEW (< lg) */}
      <V3PortalMobile
        slug={workspace}
        base={base}
        initial={initialSettings}
        ready={m.workspace.public_settings_ready}
        projects={list.rows}
        totalCount={list.totalCount}
      />

      {/* DESKTOP PORTAL VIEW (>= lg — 100% untouched) */}
      <div className="hidden space-y-5 lg:block">
        <div
          className="flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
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
          initial={initialSettings}
          ready={m.workspace.public_settings_ready}
          projects={list.rows}
          totalCount={list.totalCount}
        />
      </div>
    </div>
  );
}
