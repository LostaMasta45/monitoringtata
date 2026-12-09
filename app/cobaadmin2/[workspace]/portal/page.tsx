import { pageMember } from "@/lib/access";
import { readFilters } from "@/lib/domain";
import { listProjects } from "@/lib/project-queries";
import { V2PortalView } from "@/components/cobaadmin2/portal-client";

export const metadata = { title: "Portal Progres Publik" };

export default async function CobaAdmin2Portal({
  params,
}: {
  params: Promise<{ workspace: string }>;
}) {
  const { workspace } = await params;
  const base = `/cobaadmin2/${workspace}`;
  const m = await pageMember(workspace, `${base}/portal`);
  const list = await listProjects(m, {
    ...readFilters({ year: "all" }),
    archived: false,
    size: 25,
    page: 1,
  });

  return (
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
  );
}
