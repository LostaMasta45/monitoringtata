import { WorkspaceLink as Link } from "@/components/workspace-link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { pageMember } from "@/lib/access";
import { urlFilters, uuid, type Search } from "@/lib/domain";
import { getPlants, projectDetail } from "@/lib/project-queries";
import { POForm } from "@/components/po-form";

export const metadata = { title: "Edit PO" };

export default async function CobaAdmin2EditProject({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string; id: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace, id }, raw] = await Promise.all([params, searchParams]);
  if (!uuid.safeParse(id).success) notFound();

  const base = `/w/${workspace}`;
  const query = urlFilters(raw);
  const m = await pageMember(workspace, `${base}/projects/${id}/edit${query}`, true);
  const [data, plants] = await Promise.all([projectDetail(m, id, 1), getPlants(m)]);
  if (!data || data.project.archived_at) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="space-y-3">
        <Link
          href={`${base}/projects/${id}${query}`}
          className="v2-pill inline-flex h-9 items-center gap-2 px-3.5 text-xs font-medium transition-opacity hover:opacity-80"
          style={{ color: "var(--v2-ink2)" }}
        >
          <ArrowLeft className="size-3.5" />
          Kembali ke Detail PO
        </Link>
        <div>
          <h1
            className="text-[26px] leading-tight font-semibold tracking-[-0.03em]"
            style={{ color: "var(--v2-ink)" }}
          >
            Edit {data.project.po_number}
          </h1>
          <p className="mt-1 text-[13px]" style={{ color: "var(--v2-ink3)" }}>
            {data.project.plant_name} · {data.project.description}
          </p>
        </div>
      </div>

      <div className="v2-card p-5 sm:p-7">
        <POForm
          slug={workspace}
          project={data.project}
          plants={plants}
          back={`${base}/projects/${id}${query}`}
          query={query}
        />
      </div>
    </div>
  );
}
