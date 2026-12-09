import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock } from "lucide-react";
import { publicWorkspace } from "@/lib/access";
import { getPublicProjectDetail } from "@/lib/project-queries";
import { alarmLabel, formatDate, rupiah, urlFilters, uuid, type Search } from "@/lib/domain";
import { PublicProgressState } from "@/components/public-progress-state";
import { PublicProjectDetail } from "@/components/public-project-detail";
import { V3ProgressShell } from "@/components/cobaadmin3/progress-shell";
import { projectStatusMeta } from "@/components/cobaadmin2/format";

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

  const p = record.project;
  const st = projectStatusMeta(p);
  const backHref = basePath + urlFilters(raw);

  return (
    <V3ProgressShell
      homeHref={basePath}
      loginHref={loginPath}
      workspaceName={ctx.workspace.name}
      slug={ctx.workspace.slug}
      revision={ctx.workspace.revision}
    >
      {/* Mobile Curved Obsidian Summary Hero (M6 Detail Proyek Publik) */}
      <section className="v3-obsidian-hero v3-blueprint-grid px-4 pt-3 pb-6 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={backHref}
            className="v3-obsidian-chip inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold"
          >
            <ArrowLeft className="size-3.5" />
            Portal
          </Link>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold"
            style={{ backgroundColor: "rgba(255,255,255,0.12)", color: "#FFFFFF" }}
          >
            <span className="size-1.5 rounded-full" style={{ backgroundColor: st.dotColor }} />
            {st.label}
          </span>
        </div>

        <p className="v2-num mt-3 text-xs font-semibold text-teal-300">{p.po_number}</p>
        <h1 className="mt-1 text-[19px] leading-snug font-bold tracking-[-0.025em] text-white">
          {p.description}
        </h1>
        <p className="mt-1 text-[11.5px] text-white/65">
          {p.plant_name} · Target {formatDate(p.deadline_date)}
        </p>

        <div className="mt-4 flex items-end justify-between gap-3 rounded-[18px] border border-white/10 bg-white/[0.06] p-3.5">
          <div>
            <span className="text-[10.5px] text-white/70">Progres Lapangan</span>
            <p className="v2-num mt-0.5 text-[30px] leading-none font-bold text-white">
              {p.progress}%
            </p>
          </div>
          <div className="text-right">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10.5px] font-semibold text-amber-200">
              <CalendarClock className="size-3" />
              {alarmLabel(p)}
            </span>
            {ctx.workspace.public_show_finance && (
              <p className="v2-money v2-num mt-1.5 text-xs font-bold text-teal-200">
                {rupiah(p.po_value)}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 pt-6 sm:px-6">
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
