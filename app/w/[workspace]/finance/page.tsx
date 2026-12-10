import { WorkspaceLink as Link } from "@/components/workspace-link";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Plus,
  ReceiptText,
  Wallet,
} from "lucide-react";
import { pageMember } from "@/lib/access";
import { formatDate, readFilters, rupiah, urlFilters, type Search } from "@/lib/domain";
import { getDashboard, getWorkspaceFilters, listProjects } from "@/lib/project-queries";
import { V3CapsuleChart } from "@/components/cobaadmin3/capsule-chart";
import { V3AnimatedBar, V3MoneyCounter, V3NumberCounter } from "@/components/cobaadmin3/motion-kit";
import { V2ScopePills } from "@/components/cobaadmin2/scope-pills";
import {
  fullRupiah,
  formatPct,
  projectStatusMeta,
  ratioNumber,
  stageMeasure,
} from "@/components/cobaadmin2/format";

export const metadata = { title: "Keuangan & Penagihan" };

export default async function CobaAdmin3Finance({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const base = `/w/${workspace}`;
  const m = await pageMember(workspace, `${base}/finance${urlFilters(raw)}`);
  const f = readFilters(raw);

  const [data, billingList, wsFilters] = await Promise.all([
    getDashboard(m, f),
    listProjects(m, { ...f, status: null, sort: "po_date_desc", size: 25, page: 1, archived: false }),
    getWorkspaceFilters(m),
  ]);

  const qStr = urlFilters(raw);
  const running = stageMeasure(data, "berjalan");
  const bap = stageMeasure(data, "bap");
  const invoicing = stageMeasure(data, "invoicing");
  const paid = stageMeasure(data, "terbayar");

  const billedBig = BigInt(invoicing.value) + BigInt(paid.value);
  const billedCount = invoicing.count + paid.count;
  const totalBig = BigInt(data.total.value);
  const paidBig = BigInt(paid.value);
  const paidRatio = ratioNumber(paidBig, totalBig);
  const payoutOfBilled = formatPct(paidBig, billedBig > 0n ? billedBig : totalBig);

  const sortedPlants = [...data.plants].sort((a, b) => (BigInt(b.value) > BigInt(a.value) ? 1 : -1));
  const spotlightPlants = sortedPlants.slice(0, 2);

  const invoiceRows = [...billingList.rows]
    .sort((a, b) => {
      const order = { invoicing: 0, bap: 1, terbayar: 2, berjalan: 3 };
      return order[a.status] - order[b.status];
    })
    .slice(0, 6);

  const exportCsvUrl = `/api/w/${workspace}/exports/csv${urlFilters(raw, { page: null, size: null, view: null })}`;

  return (
    <div className="lg:space-y-5">
      {/* MOBILE CURVED CANOPY FINANCE HEADER (< lg) — connects seamlessly to overlapping cash card below */}
      <section className="v3-curved-header px-4 pt-1 pb-11 sm:px-5 lg:hidden">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1
              className="truncate text-[20px] leading-tight font-bold tracking-[-0.025em]"
              style={{ color: "var(--v3-header-ink)" }}
            >
              Keuangan &amp; Penagihan
            </h1>
            <p className="mt-0.5 truncate text-[12px]" style={{ color: "var(--v3-header-muted)" }}>
              {f.year ? `Tahun ${f.year}` : "Semua Tahun"} · {billedCount} invoice tertagih
            </p>
          </div>
          <span className="v3-header-chip v2-num inline-flex h-7 shrink-0 items-center rounded-full px-2.5 text-[11px] font-semibold">
            {payoutOfBilled} cair
          </span>
        </div>
      </section>

      {/* BODY WRAPPER */}
      <div className="space-y-4 px-4 sm:px-5 lg:space-y-5 lg:px-0">
        {/* MOBILE CONNECTED OVERLAPPING CASH CARD (< lg) */}
        <section className="v3-hero-surface relative z-10 -mt-7 p-4 sm:p-5 lg:hidden">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium" style={{ color: "var(--v3-hero-muted)" }}>
              Total Pembayaran Cair
            </span>
            <span
              className="v2-num inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold"
              style={{
                backgroundColor: "var(--v2-success-bg)",
                color: "var(--v2-success-txt)",
              }}
            >
              {paid.count} Lunas
            </span>
          </div>

          <p
            className="v2-money v2-num mt-1.5 text-[24px] leading-tight font-bold tracking-[-0.03em]"
            style={{ color: "var(--v3-hero-ink)" }}
            title={rupiah(paid.value)}
          >
            <V3MoneyCounter value={paid.value} initialText={fullRupiah(paid.value)} />
          </p>

          <div className="mt-3.5 grid grid-cols-3 gap-2">
            {[
              { label: "Kontrak", val: fullRupiah(data.total.value), sub: `${data.total.count} PO` },
              { label: "Tertagih", val: fullRupiah(billedBig), sub: `${billedCount} INV` },
              { label: "Piutang", val: fullRupiah(invoicing.value), sub: `${invoicing.count} Antre` },
            ].map((item) => (
              <div key={item.label} className="v3-hero-inner p-2.5">
                <p className="text-[10px] font-medium" style={{ color: "var(--v3-hero-muted)" }}>
                  {item.label}
                </p>
                <p className="v2-money v2-num mt-0.5 text-[11px] font-bold" style={{ color: "var(--v3-hero-ink)" }}>
                  {item.val}
                </p>
                <p className="v2-num mt-0.5 text-[9.5px] font-semibold" style={{ color: "var(--v2-accent-soft-txt)" }}>
                  {item.sub}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2.5">
            <Link
              href={`${base}/projects${urlFilters(raw, { status: "invoicing" })}`}
              className="v2-teal-grad inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold text-white"
            >
              <Plus className="size-3.5" />
              Catat Bayar
            </Link>
            <a
              href={exportCsvUrl}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold"
              style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink)" }}
            >
              <Download className="size-3.5" />
              Ekspor CSV
            </a>
          </div>
        </section>

        <div className="space-y-3.5 lg:hidden">
          <V2ScopePills
            basePath={`${base}/finance`}
            raw={raw}
            filters={f}
            plants={wsFilters.plants}
            years={wsFilters.years}
          />

          <div className="grid grid-cols-2 gap-3">
            <Link
              href={`${base}/projects${urlFilters(raw, { status: "terbayar" })}`}
              className="v3-bento-emerald flex min-h-[112px] flex-col justify-between p-3.5 active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className="v3-bento-sub text-[11.5px] font-semibold">Rasio Cair</span>
                <span className="v3-bento-icon grid size-7 place-items-center rounded-full">
                  <CheckCircle2 className="size-3.5" />
                </span>
              </div>
              <div>
                <p className="v2-num text-[24px] leading-none font-bold">{payoutOfBilled}</p>
                <p className="v3-bento-sub v2-num mt-1 text-[10.5px] font-medium">{paid.count} PO Lunas</p>
              </div>
            </Link>

            <Link
              href={`${base}/projects${urlFilters(raw, { status: "bap" })}`}
              className="v3-bento-amber flex min-h-[112px] flex-col justify-between p-3.5 active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span className="v3-bento-sub text-[11.5px] font-semibold">Siap Ditagih</span>
                <span className="v3-bento-icon grid size-7 place-items-center rounded-full">
                  <ReceiptText className="size-3.5" />
                </span>
              </div>
              <div>
                <p className="v2-num text-[24px] leading-none font-bold">
                  <V3NumberCounter value={bap.count} initialText={`${bap.count} PO`} suffix=" PO" delay={0.08} />
                </p>
                <p className="v3-bento-sub v2-money v2-num mt-1 text-[10.5px] font-medium">
                  {fullRupiah(bap.value)}
                </p>
              </div>
            </Link>
          </div>
        </div>

        {/* DESKTOP HEADER ROW (>= lg) */}
        <div className="hidden flex-wrap items-end justify-between gap-4 lg:flex">
          <div className="min-w-0">
            <h1
              className="text-[25px] leading-tight font-semibold tracking-[-0.03em] sm:text-[28px]"
              style={{ color: "var(--v2-ink)" }}
            >
              Keuangan &amp; Penagihan
            </h1>
            <p className="mt-1 text-[13px] leading-relaxed" style={{ color: "var(--v2-ink3)" }}>
              Pantau arus kas kontrak, realisasi invoice, piutang berjalan, dan status lunas.
            </p>
          </div>

          <V2ScopePills
            basePath={`${base}/finance`}
            raw={raw}
            filters={f}
            plants={wsFilters.plants}
            years={wsFilters.years}
          />
        </div>

        {/* Row 1: Shared 12-Column Grid */}
        <div className="grid min-w-0 gap-5 xl:grid-cols-12">
          <section className="v2-card hidden flex-col justify-between p-5 sm:p-6 lg:flex xl:col-span-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium whitespace-nowrap" style={{ color: "var(--v2-ink3)" }}>
                  Total Pembayaran Cair
                </span>
                <span
                  className="inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[11px] font-semibold"
                  style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink)" }}
                >
                  <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: "var(--v2-accent)" }} />
                  IDR
                </span>
              </div>

              <p
                className="v2-money v2-num mt-2 text-[24px] leading-tight font-bold tracking-[-0.03em]"
                style={{ color: "var(--v2-ink)" }}
                title={rupiah(paid.value)}
              >
                <V3MoneyCounter value={paid.value} initialText={fullRupiah(paid.value)} />
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span
                  className="v2-num inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  style={{ backgroundColor: "var(--v2-success-bg)", color: "var(--v2-success-txt)" }}
                >
                  {payoutOfBilled}
                </span>
                <span className="truncate text-xs" style={{ color: "var(--v2-ink3)" }}>
                  dari total invoice tertagih
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                <Link
                  href={`${base}/projects${urlFilters(raw, { status: "invoicing" })}`}
                  className="v2-dark-btn inline-flex h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-opacity hover:opacity-90"
                >
                  <Plus className="size-3.5 shrink-0" />
                  Catat Bayar
                </Link>
                <a
                  href={exportCsvUrl}
                  className="inline-flex h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-opacity hover:opacity-85"
                  style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink)" }}
                >
                  <Download className="size-3.5 shrink-0" style={{ color: "var(--v2-ink2)" }} />
                  Ekspor CSV
                </a>
              </div>
            </div>

            <div className="v2-tile mt-5 p-3">
              <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
                <span className="text-xs font-semibold whitespace-nowrap" style={{ color: "var(--v2-ink)" }}>
                  Ringkasan Kas
                </span>
                <span className="text-[11px] whitespace-nowrap" style={{ color: "var(--v2-ink3)" }}>
                  {f.year ? `Tahun ${f.year}` : "Semua Tahun"}
                </span>
              </div>

              <div className="v2-amount-strip grid grid-cols-1 gap-2">
                {[
                  {
                    l: "Kontrak",
                    v: fullRupiah(data.total.value),
                    full: rupiah(data.total.value),
                    s: `${data.total.count} PO aktif`,
                    tc: "var(--v2-ink3)",
                  },
                  {
                    l: "Tertagih",
                    v: fullRupiah(billedBig),
                    full: rupiah(billedBig),
                    s: `${billedCount} Invoice`,
                    tc: "var(--v2-accent)",
                  },
                  {
                    l: "Piutang",
                    v: fullRupiah(invoicing.value),
                    full: rupiah(invoicing.value),
                    s: `${invoicing.count} antre`,
                    tc: "var(--v2-warn-txt)",
                  },
                ].map((item) => (
                  <div
                    key={item.l}
                    className="min-w-0 rounded-[12px] p-2.5"
                    style={{ backgroundColor: "var(--v2-surface)" }}
                  >
                    <p className="truncate text-[10.5px] font-medium" style={{ color: "var(--v2-ink3)" }}>
                      {item.l}
                    </p>
                    <p className="v2-money v2-num mt-1 text-[12.5px] font-bold" style={{ color: "var(--v2-ink)" }} title={item.full}>
                      {item.v}
                    </p>
                    <p className="v2-num mt-1 truncate text-[10px] font-semibold whitespace-nowrap" style={{ color: item.tc }}>
                      {item.s}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <div className="hidden min-w-0 grid-cols-2 gap-4 lg:grid xl:col-span-4">
            <Link
              href={`${base}/projects${urlFilters(raw, { status: "terbayar" })}`}
              className="v2-hero-card v2-card-hover flex min-h-[164px] min-w-0 flex-col justify-between p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[12.5px] font-medium text-white/90">Rasio Pencairan</span>
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/15">
                  <CheckCircle2 className="size-4 text-white" />
                </span>
              </div>
              <p className="v2-num my-2 text-[28px] leading-none font-bold whitespace-nowrap text-white sm:text-[30px]">
                {payoutOfBilled}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="v2-num shrink-0 whitespace-nowrap rounded-full bg-white/20 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                  {paid.count} Lunas
                </span>
                <span className="whitespace-nowrap text-[10.5px] text-white/85">Terbayar</span>
              </div>
            </Link>

            <Link
              href={`${base}/projects${urlFilters(raw, { status: "invoicing" })}`}
              className="v2-card v2-card-hover flex min-h-[164px] min-w-0 flex-col justify-between p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[12.5px] font-medium" style={{ color: "var(--v2-ink2)" }}>
                  Piutang Berjalan
                </span>
                <span className="grid size-8 shrink-0 place-items-center rounded-full" style={{ backgroundColor: "var(--v2-tile)" }}>
                  <Clock className="size-4" style={{ color: "var(--v2-warn)" }} />
                </span>
              </div>
              <p className="v2-money v2-num my-2 text-[24px] leading-none font-bold" style={{ color: "var(--v2-ink)" }} title={rupiah(invoicing.value)}>
                <V3MoneyCounter value={invoicing.value} initialText={fullRupiah(invoicing.value)} delay={0.06} />
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="v2-num shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                  style={{ backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }}
                >
                  {invoicing.count} INV
                </span>
                <span className="whitespace-nowrap text-[10.5px]" style={{ color: "var(--v2-ink3)" }}>
                  Menunggu
                </span>
              </div>
            </Link>

            <Link
              href={`${base}/projects${urlFilters(raw, { status: "bap" })}`}
              className="v2-card v2-card-hover flex min-h-[164px] min-w-0 flex-col justify-between p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[12.5px] font-medium" style={{ color: "var(--v2-ink2)" }}>
                  Siap Ditagih (BAP)
                </span>
                <span className="grid size-8 shrink-0 place-items-center rounded-full" style={{ backgroundColor: "var(--v2-tile)" }}>
                  <ReceiptText className="size-4" style={{ color: "var(--v2-accent)" }} />
                </span>
              </div>
              <p className="v2-money v2-num my-2 text-[24px] leading-none font-bold" style={{ color: "var(--v2-ink)" }} title={rupiah(bap.value)}>
                <V3MoneyCounter value={bap.value} initialText={fullRupiah(bap.value)} delay={0.1} />
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="v2-num shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                  style={{ backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }}
                >
                  {bap.count} PO
                </span>
                <span className="whitespace-nowrap text-[10.5px]" style={{ color: "var(--v2-ink3)" }}>
                  Perlu INV
                </span>
              </div>
            </Link>

            <Link
              href={`${base}/projects${urlFilters(raw, { status: "berjalan" })}`}
              className="v2-card v2-card-hover flex min-h-[164px] min-w-0 flex-col justify-between p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[12.5px] font-medium" style={{ color: "var(--v2-ink2)" }}>
                  Belum Masuk BAP
                </span>
                <span className="grid size-8 shrink-0 place-items-center rounded-full" style={{ backgroundColor: "var(--v2-tile)" }}>
                  <FileText className="size-4" style={{ color: "var(--v2-ink3)" }} />
                </span>
              </div>
              <p className="v2-money v2-num my-2 text-[24px] leading-none font-bold" style={{ color: "var(--v2-ink)" }} title={rupiah(running.value)}>
                <V3MoneyCounter value={running.value} initialText={fullRupiah(running.value)} delay={0.14} />
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="v2-num shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold"
                  style={{ backgroundColor: "var(--v2-tile-deep)", color: "var(--v2-ink2)" }}
                >
                  {running.count} PO
                </span>
                <span className="whitespace-nowrap text-[10.5px]" style={{ color: "var(--v2-ink3)" }}>
                  Berjalan
                </span>
              </div>
            </Link>
          </div>

          <V3CapsuleChart
            className="xl:col-span-4"
            title="Arus Tagihan & Pencairan"
            subtitle="Nilai invoice terbit vs pembayaran masuk per bulan"
            legendTop="Tertagih"
            legendBottom="Cair"
            months={data.months}
          />
        </div>

        {/* Row 2: Shared 12-Column Grid */}
        <div className="grid min-w-0 gap-5 xl:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-5 xl:col-span-4">
            <section className="v2-card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="truncate text-[14.5px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                  Realisasi Cair vs Total Kontrak
                </h2>
                <span
                  className="v2-num shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  style={{ backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }}
                >
                  {formatPct(paidBig, totalBig)}
                </span>
              </div>

              <V3AnimatedBar
                percent={paidRatio}
                trackClassName="mt-4 h-3"
                trackStyle={{ backgroundColor: "var(--v2-tile-deep)" }}
                barClassName="v2-teal-grad"
              />

              <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="min-w-0">
                  <strong className="v2-money v2-num font-bold" style={{ color: "var(--v2-ink)" }}>
                    {fullRupiah(paidBig)}
                  </strong>{" "}
                  <span style={{ color: "var(--v2-ink3)" }}>cair dari kontrak</span>
                </span>
                <span className="v2-money v2-num shrink-0 font-semibold" style={{ color: "var(--v2-ink)" }}>
                  {fullRupiah(totalBig)}
                </span>
              </div>
            </section>

            <section className="v2-card flex flex-1 flex-col p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-[10px]" style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink)" }}>
                  <Wallet className="size-4" />
                </span>
                <h2 className="truncate text-[15px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                  Sorotan Kas per Plant
                </h2>
              </div>

              <div className="grid flex-1 grid-cols-2 gap-3">
                {spotlightPlants.map((pl, idx) => {
                  const isFirst = idx === 0;
                  const unpaid = BigInt(pl.value) - BigInt(pl.paid);
                  return (
                    <Link
                      key={pl.id}
                      href={`${base}/projects${urlFilters(raw, { plant: pl.id })}`}
                      className={`${isFirst ? "v2-dark-grad" : "v2-teal-grad"} v2-card-hover flex min-h-[164px] min-w-0 flex-col justify-between rounded-[22px] p-4`}
                    >
                      <span className="w-fit whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-[10.5px] font-semibold text-[#111315]">
                        {unpaid <= 0n ? "Lancar" : `Cair ${formatPct(pl.paid, pl.value, 0)}`}
                      </span>

                      <div className="my-3 min-w-0">
                        <p className="truncate text-[13.5px] font-semibold text-white">{pl.name}</p>
                        <p className="v2-money v2-num mt-0.5 text-[11px] text-white/75">
                          Sisa {fullRupiah(unpaid > 0n ? unpaid : 0n)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-1">
                        <span className="v2-money v2-num text-[13.5px] font-bold text-white sm:text-[15px]" title={rupiah(pl.paid)}>
                          {fullRupiah(pl.paid)}
                        </span>
                        <ArrowUpRight className="size-4 shrink-0 text-white/85" />
                      </div>
                    </Link>
                  );
                })}
                {spotlightPlants.length === 0 && (
                  <div className="col-span-2 grid place-items-center rounded-[16px] py-10 text-xs" style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink3)" }}>
                    Belum ada data kas plant pada cakupan ini.
                  </div>
                )}
              </div>
            </section>
          </div>

          <section className="v2-card overflow-hidden p-5 sm:p-6 xl:col-span-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[16px] font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
                  Daftar Penagihan &amp; Pembayaran
                </h2>
                <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
                  PO pada tahap BAP, Invoicing, dan Terbayar beserta nilai kontrak
                </p>
              </div>
              <Link
                href={`${base}/projects${qStr}`}
                className="shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-85"
                style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink)" }}
              >
                Semua PO →
              </Link>
            </div>

            <div className="space-y-2.5 md:hidden">
              {invoiceRows.length === 0 ? (
                <div className="v2-tile py-10 text-center text-xs" style={{ color: "var(--v2-ink3)" }}>
                  Belum ada data penagihan pada cakupan ini.
                </div>
              ) : (
                invoiceRows.map((p) => {
                  const st = projectStatusMeta(p);
                  const stageDate = p.paid_date ?? p.invoice_date ?? p.bap_date ?? p.deadline_date;
                  return (
                    <Link
                      key={p.id}
                      href={`${base}/projects/${p.id}${qStr}`}
                      className="v2-tile block p-3.5 transition-transform active:scale-[0.99]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12.5px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                          {p.po_number}
                        </span>
                        <span
                          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                          style={{ backgroundColor: st.bgColor, color: st.textColor }}
                        >
                          <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: st.dotColor }} />
                          {st.label}
                        </span>
                      </div>

                      <p className="mt-2 line-clamp-2 text-[13px] leading-snug font-semibold" style={{ color: "var(--v2-ink)" }}>
                        {p.description}
                      </p>
                      <p className="mt-0.5 truncate text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                        {p.plant_name}
                      </p>

                      <div
                        className="mt-3 flex items-baseline justify-between gap-2 border-t pt-2.5"
                        style={{ borderColor: "var(--v2-divider)" }}
                      >
                        <span className="v2-money v2-num text-[14px] font-bold" style={{ color: "var(--v2-ink)" }} title={rupiah(p.po_value)}>
                          {fullRupiah(p.po_value)}
                        </span>
                        <span className="v2-num text-[11.5px] whitespace-nowrap" style={{ color: "var(--v2-ink3)" }}>
                          {formatDate(stageDate)}
                        </span>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <div className="min-w-[680px]">
                <div
                  className="grid grid-cols-[132px_minmax(0,1.5fr)_124px_116px_112px] items-center gap-4 rounded-[12px] px-3.5 py-2.5 text-[11.5px] font-medium whitespace-nowrap"
                  style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink3)" }}
                >
                  <span>Nomor PO</span>
                  <span>Pekerjaan &amp; Plant</span>
                  <span className="pr-3 text-right">Nilai Tagihan</span>
                  <span>Status</span>
                  <span className="text-right">Tanggal Tahap</span>
                </div>

                {invoiceRows.length === 0 ? (
                  <div className="py-10 text-center text-xs" style={{ color: "var(--v2-ink3)" }}>
                    Belum ada data penagihan pada cakupan ini.
                  </div>
                ) : (
                  <div className="mt-1.5 divide-y" style={{ borderColor: "var(--v2-divider)" }}>
                    {invoiceRows.map((p) => {
                      const st = projectStatusMeta(p);
                      const stageDate = p.paid_date ?? p.invoice_date ?? p.bap_date ?? p.deadline_date;
                      return (
                        <Link
                          key={p.id}
                          href={`${base}/projects/${p.id}${qStr}`}
                          className="grid grid-cols-[132px_minmax(0,1.5fr)_124px_116px_112px] items-center gap-4 rounded-[10px] px-3.5 py-3.5 transition-colors hover:bg-[var(--v2-tile)]/60"
                        >
                          <span className="truncate whitespace-nowrap text-[12.5px] font-semibold" style={{ color: "var(--v2-ink)" }}>
                            {p.po_number}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[12.5px] font-medium" style={{ color: "var(--v2-ink)" }}>
                              {p.description}
                            </p>
                            <p className="truncate text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                              {p.plant_name}
                            </p>
                          </div>
                          <span className="v2-money v2-num pr-3 text-right text-[13px] font-semibold" style={{ color: "var(--v2-ink)" }} title={rupiah(p.po_value)}>
                            {fullRupiah(p.po_value)}
                          </span>
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold" style={{ color: st.textColor }}>
                            <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: st.dotColor }} />
                            <span className="truncate">{st.label}</span>
                          </span>
                          <span className="v2-num text-right text-xs whitespace-nowrap" style={{ color: "var(--v2-ink3)" }}>
                            {formatDate(stageDate)}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
