import { WorkspaceLink as Link } from "@/components/workspace-link";
import { ArrowLeft } from "lucide-react";
import { pageMember } from "@/lib/access";
import { urlFilters, type Search } from "@/lib/domain";
import { getPlants } from "@/lib/project-queries";
import { V3POForm } from "@/components/cobaadmin3/po-form-v3";

export const metadata = { title: "Tambah PO" };

export default async function CobaAdmin3NewProject({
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
    <div className="lg:space-y-5">
      {/* MOBILE CURVED CANOPY HEADER (< lg) — FigCraft 08 · Tambah PO */}
      <section className="v3-curved-header px-4 pt-1 pb-11 sm:px-5 lg:hidden">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href={`${base}/projects${query}`}
              aria-label="Kembali ke Daftar PO"
              className="v3-header-chip grid size-9 shrink-0 place-items-center rounded-full transition-transform active:scale-95"
            >
              <ArrowLeft className="size-4" />
            </Link>
            <div className="min-w-0">
              <h1
                className="truncate text-[18.5px] leading-tight font-bold tracking-[-0.025em]"
                style={{ color: "var(--v3-header-ink)" }}
              >
                Tambah Purchase Order
              </h1>
              <p className="mt-0.5 truncate text-[11.5px]" style={{ color: "var(--v3-header-muted)" }}>
                3 Bagian · Identitas, Jadwal &amp; Dokumen
              </p>
            </div>
          </div>
          <span className="v3-header-chip inline-flex h-6.5 shrink-0 items-center rounded-full px-2.5 text-[10.5px] font-semibold">
            PO Baru
          </span>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 sm:px-5 lg:space-y-5 lg:px-0">
        {/* Desktop Header (>= lg — 100% untouched) */}
        <div className="hidden space-y-3 lg:block">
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

        {/* Overlapping Mobile Sections (no outer double card on < lg; crisp .v2-card wrapper on >= lg) */}
        <div className="relative z-10 -mt-7 lg:mt-0 lg:rounded-[24px] lg:border lg:border-[var(--v2-border)] lg:bg-[var(--v2-surface)] lg:p-7">
          <V3POForm slug={workspace} plants={plants} back={`${base}/projects${query}`} query={query} />
        </div>
      </div>
    </div>
  );
}
