import { notFound } from "next/navigation";
import { publicWorkspace } from "@/lib/access";
import { urlFilters, uuid, type Search } from "@/lib/domain";
import { getPublicProjectDetail } from "@/lib/project-queries";
import { PublicViewerShell } from "@/components/public-viewer-shell";
import { PublicProjectDetail } from "@/components/public-project-detail";
import { PublicProgressState } from "@/components/public-progress-state";

export const metadata = {
  title: "Detail Progres PO",
};

export default async function PublicProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ id }, raw] = await Promise.all([params, searchParams]);
  if (!uuid.safeParse(id).success) notFound();

  const ctx = await publicWorkspace();
  if (ctx.status !== "OK") {
    return <PublicProgressState status={ctx.status} workspaceName={ctx.status === "DISABLED" ? ctx.workspace.name : undefined} />;
  }

  const record = await getPublicProjectDetail(ctx, id, 1);
  if (!record) notFound();

  return (
    <PublicViewerShell
      workspaceName={ctx.workspace.name}
      slug={ctx.workspace.slug}
      revision={ctx.workspace.revision}
      homeHref="/progress"
      showSectionNav={false}
    >
      <PublicProjectDetail
        slug={ctx.workspace.slug}
        backHref={"/progress" + urlFilters(raw)}
        project={record.project}
        documents={record.documents}
        activity={record.activity}
        showFinance={ctx.workspace.public_show_finance}
        showDocuments={ctx.workspace.public_show_documents}
      />
    </PublicViewerShell>
  );
}
