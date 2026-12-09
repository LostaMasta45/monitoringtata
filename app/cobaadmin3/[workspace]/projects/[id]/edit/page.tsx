import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { pageMember } from "@/lib/access";
import { urlFilters, uuid, type Search } from "@/lib/domain";
import { getPlants, projectDetail } from "@/lib/project-queries";
import { POForm } from "@/components/po-form";

export const metadata = { title: "Edit PO" };

export default async function CobaAdmin3EditProject({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string; id: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace, id }, raw] = await Promise.all([params, searchParams]);
  if (!uuid.safeParse(id).success) notFound();

  const base = `/cobaadmin3/${workspace}`;
  const query = urlFilters(raw);
  const m = await pageMember(workspace, `${base}/projects/${id}/edit${query}`, true);
  const [data, plants] = await Promise.all([projectDetail(m, id, 1), getPlants(m)]);
  if (!data || data.project.archived_at) notFound();

  return (
    <div className="lg:space-y-5">
      {/* MOBILE CURVED CANOPY HEADER (< lg) — connects seamlessly to overlapping form card below */}
      <section className="v3-curved-header px-4 pt-1 pb-11 sm:px-5 lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={`${base}/projects/${id}${query}`}
            className="v3-header-chip inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold"
          >
            <ArrowLeft className="size-3.5" />
            Detail PO
          </Link>
          <span className="v3-header-chip inline-flex h-7 items-center rounded-full px-2.5 text-[10.5px] font-semibold">
            Edit PO
          </span>
        </div>
        <h1
          className="mt-3 truncate text-[20px] leading-tight font-bold tracking-[-0.025em]"
          style={{ color: "var(--v3-header-ink)" }}
        >
          Edit {data.project.po_number}
        </h1>
        <p className="mt-1 truncate text-[12px]" style={{ color: "var(--v3-header-muted)" }}>
          {data.project.plant_name} · {data.project.description}
        </p>
      </section>

      <div className="mx-auto max-w-4xl px-4 sm:px-5 lg:space-y-5 lg:px-0">
        <div className="hidden space-y-3 lg:block">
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

        <div className="v2-card relative z-10 -mt-7 p-5 sm:p-7 lg:mt-0">
          <POForm
            slug={workspace}
            project={data.project}
            plants={plants}
            back={`${base}/projects/${id}${query}`}
            query={query}
          />
        </div>
      </div>
    </div>
  );
}
