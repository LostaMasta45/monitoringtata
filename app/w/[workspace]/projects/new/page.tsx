import { WorkspaceLink as Link } from "@/components/workspace-link";
import { ArrowLeft } from "lucide-react";
import { pageMember } from "@/lib/access";
import { urlFilters, type Search } from "@/lib/domain";
import { getPlants } from "@/lib/project-queries";
import { POForm } from "@/components/po-form";

export const metadata = { title: "Tambah PO" };

export default async function CobaAdmin2NewProject({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const base = `/w/${workspace}`;
  const query = urlFilters(raw);
  const m = await pageMember(workspace, `${base}/projects/new${query}`, true);
  const plants = await getPlants(m);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="space-y-3">
        <Link
          href={`${base}/projects${query}`}
          className="v2-pill inline-flex h-9 items-center gap-2 px-3.5 text-xs font-medium transition-opacity hover:opacity-80"
          style={{ color: "var(--v2-ink2)" }}
        >
          <ArrowLeft className="size-3.5" />
          Kembali ke Daftar PO
        </Link>
        <div>
          <h1
            className="text-[26px] leading-tight font-semibold tracking-[-0.03em]"
            style={{ color: "var(--v2-ink)" }}
          >
            Tambah Purchase Order
          </h1>
          <p className="mt-1 text-[13px]" style={{ color: "var(--v2-ink3)" }}>
            Catat PO baru lengkap dengan lokasi plant, nilai kontrak, target BAP, dan penanggung jawab.
          </p>
        </div>
      </div>

      <div className="v2-card p-5 sm:p-7">
        <POForm slug={workspace} plants={plants} back={`${base}/projects${query}`} query={query} />
      </div>
    </div>
  );
}
