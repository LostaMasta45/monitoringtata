import { notFound } from "next/navigation";
import { publicWorkspace } from "@/lib/access";
import { getPublicProjectDetail } from "@/lib/project-queries";
import { urlFilters, uuid, type Search } from "@/lib/domain";
import { PublicProgressState } from "@/components/public-progress-state";
import { PublicProjectDetail } from "@/components/public-project-detail";
import { V2ProgressShell } from "@/components/cobaadmin2/progress-shell";
import { V3ProgressShell } from "@/components/cobaadmin3/progress-shell";
import { V3ProgressDetailMobile } from "@/components/cobaadmin3/progress-detail-mobile";

export const metadata = { title: "Detail Progres PO" };

export default async function ProgressDetail({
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
    return (
      <PublicProgressState
        status={ctx.status}
        workspaceName={ctx.status === "DISABLED" ? ctx.workspace.name : undefined}
      />
    );
  }
  const record = await getPublicProjectDetail(ctx, id, 1);
  if (!record) notFound();

  const basePath = "/progress";
  const loginPath = "/login";
  const backHref = basePath + urlFilters(raw);

  return (
    <>
      {/* MOBILE V3 FIGCRAFT DETAIL (< md) */}
      <div className="md:hidden" data-v3-curved="true">
        <V3ProgressShell
          homeHref={basePath}
          loginHref={loginPath}
          idPrefix="m-"
          workspaceName={ctx.workspace.name}
          slug={ctx.workspace.slug}
          revision={ctx.workspace.revision}
        >
          <V3ProgressDetailMobile
            slug={ctx.workspace.slug}
            backHref={backHref}
            project={record.project}
            documents={record.documents}
            activity={record.activity}
            showFinance={ctx.workspace.public_show_finance}
            showDocuments={ctx.workspace.public_show_documents}
          />
        </V3ProgressShell>
      </div>

      {/* DESKTOP PRODUCTION DETAIL (>= md — 100% UNCHANGED ORIGINAL V2ProgressShell + PublicProjectDetail) */}
      <div className="hidden md:block">
        <V2ProgressShell
          homeHref={basePath}
          loginHref={loginPath}
          workspaceName={ctx.workspace.name}
          slug={ctx.workspace.slug}
          revision={ctx.workspace.revision}
        >
          <div className="v2-public-detail">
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
        </V2ProgressShell>
      </div>
    </>
  );
}
