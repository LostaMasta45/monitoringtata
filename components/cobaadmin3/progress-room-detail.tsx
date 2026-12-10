import { notFound } from "next/navigation";
import { publicWorkspace } from "@/lib/access";
import { getPublicProjectDetail } from "@/lib/project-queries";
import { urlFilters, uuid, type Search } from "@/lib/domain";
import { PublicProgressState } from "@/components/public-progress-state";
import { PublicProjectDetail } from "@/components/public-project-detail";
import { V3ProgressShell } from "@/components/cobaadmin3/progress-shell";
import { V3ProgressDetailMobile } from "@/components/cobaadmin3/progress-detail-mobile";

export async function V3ProgressRoomDetail({
  params,
  searchParams,
  basePath = "/cobaadmin3/progress",
  loginPath = "/cobaadmin3/login",
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
  basePath?: string;
  loginPath?: string;
}) {
  const [{ id }, raw] = await Promise.all([params, searchParams]);
  if (!uuid.safeParse(id).success) notFound();

  const ctx = await publicWorkspace();
  if (ctx.status !== "OK") {
    return (
      <PublicProgressState
        status={ctx.status}
        workspaceName={ctx.status === "DISABLED" ? ctx.workspace.name : undefined}
      />
    );
  }

  const record = await getPublicProjectDetail(ctx, id, 1);
  if (!record) notFound();

  const backHref = basePath + urlFilters(raw);

  return (
    <V3ProgressShell
      homeHref={basePath}
      loginHref={loginPath}
      workspaceName={ctx.workspace.name}
      slug={ctx.workspace.slug}
      revision={ctx.workspace.revision}
    >
      {/* Mobile FigCraft M6 Detail View (< md) */}
      <V3ProgressDetailMobile
        slug={ctx.workspace.slug}
        backHref={backHref}
        project={record.project}
        documents={record.documents}
        activity={record.activity}
        showFinance={ctx.workspace.public_show_finance}
        showDocuments={ctx.workspace.public_show_documents}
      />

      {/* Desktop Detail View (>= md — 100% untouched) */}
      <div className="mx-auto hidden max-w-[1280px] px-4 pt-6 sm:px-6 md:block">
        <PublicProjectDetail
          slug={ctx.workspace.slug}
          backHref={backHref}
          project={record.project}
          documents={record.documents}
          activity={record.activity}
          showFinance={ctx.workspace.public_show_finance}
          showDocuments={ctx.workspace.public_show_documents}
        />
      </div>
    </V3ProgressShell>
  );
}
