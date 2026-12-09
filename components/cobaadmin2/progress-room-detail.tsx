import { notFound } from "next/navigation";
import { publicWorkspace } from "@/lib/access";
import { getPublicProjectDetail } from "@/lib/project-queries";
import { urlFilters, uuid, type Search } from "@/lib/domain";
import { PublicProgressState } from "@/components/public-progress-state";
import { PublicProjectDetail } from "@/components/public-project-detail";
import { V2ProgressShell } from "@/components/cobaadmin2/progress-shell";



export default async function ProgressRoomDetail({ params, searchParams, basePath = "/cobaprogress2", loginPath = "/cobalogin2" }: { params: Promise<{ id: string }>; searchParams: Promise<Search>; basePath?: string; loginPath?: string }) {
  const [{ id }, raw] = await Promise.all([params, searchParams]);
  if (!uuid.safeParse(id).success) notFound();
  const ctx = await publicWorkspace();
  if (ctx.status !== "OK") return <PublicProgressState status={ctx.status} workspaceName={ctx.status === "DISABLED" ? ctx.workspace.name : undefined} />;
  const record = await getPublicProjectDetail(ctx, id, 1);
  if (!record) notFound();
  return <V2ProgressShell homeHref={basePath} loginHref={loginPath} workspaceName={ctx.workspace.name} slug={ctx.workspace.slug} revision={ctx.workspace.revision}><div className="v2-public-detail"><PublicProjectDetail slug={ctx.workspace.slug} backHref={basePath + urlFilters(raw)} project={record.project} documents={record.documents} activity={record.activity} showFinance={ctx.workspace.public_show_finance} showDocuments={ctx.workspace.public_show_documents} /></div></V2ProgressShell>;
}
