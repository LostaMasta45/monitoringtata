import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { pageMember } from "@/lib/access";
import { urlFilters, type Search } from "@/lib/domain";
import { getPlants } from "@/lib/project-queries";
import { POForm } from "@/components/po-form";

export const metadata = { title: "Tambah PO" };

export default async function CobaAdmin3NewProject({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const base = `/cobaadmin3/${workspace}`;
  const query = urlFilters(raw);
  const m = await pageMember(workspace, `${base}/projects/new${query}`, true);
  const plants = await getPlants(m);

  return (
    <div className="lg:space-y-5">
      {/* MOBILE CURVED CANOPY HEADER (< lg) — connects seamlessly to overlapping form card below */}
      <section className="v3-curved-header px-4 pt-1 pb-11 sm:px-5 lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={`${base}/projects${query}`}
            className="v3-header-chip inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold"
          >
            <ArrowLeft className="size-3.5" />
            Daftar PO
          </Link>
          <span className="v3-header-chip inline-flex h-7 items-center rounded-full px-2.5 text-[10.5px] font-semibold">
            PO Baru
          </span>
        </div>
        <h1
          className="mt-3 text-[20px] leading-tight font-bold tracking-[-0.025em]"
          style={{ color: "var(--v3-header-ink)" }}
        >
          Tambah Purchase Order
        </h1>
        <p className="mt-1 text-[12px] leading-relaxed" style={{ color: "var(--v3-header-muted)" }}>
          Identitas PO, jadwal target BAP, progres, dan dokumen penagihan.
        </p>
      </section>

      <div className="mx-auto max-w-4xl px-4 sm:px-5 lg:space-y-5 lg:px-0">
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

        <div className="v2-card relative z-10 -mt-7 p-5 sm:p-7 lg:mt-0">
          <POForm slug={workspace} plants={plants} back={`${base}/projects${query}`} query={query} />
        </div>
      </div>
    </div>
  );
}
