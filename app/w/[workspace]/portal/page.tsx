import { pageMember } from "@/lib/access";
import { readFilters } from "@/lib/domain";
import { listProjects } from "@/lib/project-queries";
import { V2PortalView } from "@/components/cobaadmin2/portal-client";
import { V3PortalMobile } from "@/components/cobaadmin3/portal-mobile-v3";

export const metadata = { title: "Portal Progres Publik" };

export default async function AdminPortalPage({
  params,
}: {
  params: Promise<{ workspace: string }>;
}) {
  const { workspace } = await params;
  const base = `/w/${workspace}`;
  const m = await pageMember(workspace, `${base}/portal`, true);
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
        publicBase="/progress"
      />

      {/* DESKTOP PORTAL VIEW (>= lg — 100% untouched) */}
      <div className="hidden lg:block">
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
