import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCheck,
  MapPin,
  TriangleAlert,
} from "lucide-react";
import { publicWorkspace } from "@/lib/access";
import { formatDate, readFilters, stageLabels, stages, urlFilters, type Search } from "@/lib/domain";
import {
  getPublicDashboard,
  getPublicPlants,
  getPublicYears,
  listPublicProjects,
} from "@/lib/project-queries";
import { PublicProgressState } from "@/components/public-progress-state";
import { V2ProgressShell } from "@/components/cobaadmin2/progress-shell";
import { V2ScopePills } from "@/components/cobaadmin2/scope-pills";
import { V2CapsuleChart } from "@/components/cobaadmin2/capsule-chart";
import { V2PublicProjectsTable } from "@/components/cobaadmin2/public-projects-table";
import { formatPct, fullRupiah, projectStatusMeta, stageMeasure } from "@/components/cobaadmin2/format";
import { V3ProgressShell } from "@/components/cobaadmin3/progress-shell";
import { V3ProgressMobileContent } from "@/components/cobaadmin3/progress-mobile-content";

export const metadata = {
  title: "Portal Progres Proyek",
  description: "Pantau perkembangan pekerjaan, target, dan PO AJM.",
};

export default async function PublicProgressPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const input = await searchParams;
  const ctx = await publicWorkspace();
  if (ctx.status !== "OK") {
    return (
      <PublicProgressState
        status={ctx.status}
        workspaceName={ctx.status === "DISABLED" ? ctx.workspace.name : undefined}
      />
    );
  }

  const basePath = "/progress";
  const loginPath = "/login";
  const raw: Search = input.year ? input : { ...input, year: "all" };
  const filters = readFilters(raw);
  const [dashboard, list, plants, years] = await Promise.all([
    getPublicDashboard(ctx, { year: filters.year, plant: filters.plant }),
    listPublicProjects(ctx, { ...filters, archived: false }),
    getPublicPlants(ctx),
    getPublicYears(ctx),
  ]);

  const running = stageMeasure(dashboard, "berjalan");
  const paid = stageMeasure(dashboard, "terbayar");
  const showFinance = ctx.workspace.public_show_finance;
  const alarmCount = dashboard.critical.count + dashboard.warning.count;
  const spotlight = list.rows.slice(0, 3);
  const progress = dashboard.runningAverage;
  const circumference = 2 * Math.PI * 73;
  const link = (patch: Record<string, string | null>) =>
    basePath + urlFilters(raw, { ...patch, page: null }) + "#proyek";
  const plantName = plants.find((p) => p.id === filters.plant)?.name ?? "Semua lokasi";

  return (
    <>
      {/* MOBILE V3 FIGCRAFT CURVED PORTAL (< md) — isolated IDs via idPrefix="m-" */}
      <div className="md:hidden" data-v3-curved="true">
        <V3ProgressShell
          homeHref={basePath}
          loginHref={loginPath}
          idPrefix="m-"
          workspaceName={ctx.workspace.name}
          slug={ctx.workspace.slug}
          revision={ctx.workspace.revision}
        >
          <V3ProgressMobileContent
            basePath={basePath}
            raw={raw}
            filters={filters}
            dashboard={dashboard}
            list={list}
            plants={plants}
            years={years}
            showFinance={showFinance}
            idPrefix="m-"
          />
        </V3ProgressShell>
      </div>

      {/* DESKTOP PRODUCTION PORTAL (>= md — 100% UNCHANGED ORIGINAL V2ProgressShell + editorial layout) */}
      <div className="hidden md:block">
        <V2ProgressShell
          homeHref={basePath}
          loginHref={loginPath}
          workspaceName={ctx.workspace.name}
          slug={ctx.workspace.slug}
          revision={ctx.workspace.revision}
        >
          <div className="v2-client-content">
            <section id="ringkasan" className="v2-client-introduction">
              <div>
                <span className="v2-client-kicker">PORTAL PEMANTAUAN PROYEK</span>
                <h1>
                  Dari lapangan,
                  <br className="v2-client-heading-break" /> terlihat jelas.
                </h1>
                <p>Perkembangan pekerjaan, target, dan dokumen proyek. Semua dalam satu ruang.</p>
              </div>
              <div className="v2-client-scope-note">
                <span className="v2-client-label">CAKUPAN SAAT INI</span>
                <strong>{filters.year ? `Tahun ${filters.year}` : "Seluruh tahun"}</strong>
                <span>
                  <MapPin size={13} />
                  {plantName}
                </span>
              </div>
            </section>

            <div className="v2-client-overview">
              <section className="v2-client-progress-story" aria-labelledby="v2-story-title">
                <div className="v2-client-story-grid" aria-hidden="true" />
                <div className="v2-client-story-top">
                  <span>
                    <i />
                    PROGRES LAPANGAN
                  </span>
                  <span className="v2-client-story-code">AJM / OVERVIEW</span>
                </div>
                <div className="v2-client-story-body">
                  <div>
                    <h2 id="v2-story-title">
                      Setiap pekerjaan
                      <br />
                      punya perkembangan.
                    </h2>
                    <p>
                      {running.count
                        ? `Rata-rata progres dari ${running.count.toLocaleString("id-ID")} PO berjalan pada cakupan yang Anda pilih.`
                        : "Belum ada PO berjalan pada cakupan ini. Jelajahi daftar untuk melihat pekerjaan lainnya."}
                    </p>
                    <a href="#proyek" className="v2-client-story-link">
                      Jelajahi pekerjaan <ArrowDownRight size={19} />
                    </a>
                  </div>
                  <div className="v2-client-progress-ring">
                    <svg viewBox="0 0 180 180" fill="none" aria-hidden="true">
                      <circle cx="90" cy="90" r="73" stroke="currentColor" strokeOpacity=".13" strokeWidth="7" />
                      <circle
                        cx="90"
                        cy="90"
                        r="73"
                        stroke="currentColor"
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={circumference * (1 - (progress ?? 0) / 100)}
                        transform="rotate(-90 90 90)"
                      />
                      <path d="M90 3V9M177 90H171M90 177V171M3 90H9" stroke="currentColor" strokeOpacity=".35" />
                    </svg>
                    <div>
                      <strong>
                        {progress === null ? (
                          "—"
                        ) : (
                          <>
                            {progress}
                            <small>%</small>
                          </>
                        )}
                      </strong>
                      <span>RATA-RATA PROGRES</span>
                    </div>
                  </div>
                </div>
                <div className="v2-client-story-stats">
                  <Link href={link({ status: null, alarm: null })}>
                    <strong>{dashboard.total.count.toLocaleString("id-ID")}</strong>
                    <span>PO dipantau</span>
                  </Link>
                  <Link href={link({ status: null, alarm: "1" })}>
                    <strong>{alarmCount.toLocaleString("id-ID")}</strong>
                    <span>Perlu perhatian</span>
                  </Link>
                  <Link href={link({ status: "terbayar", alarm: null })}>
                    <strong>{paid.count.toLocaleString("id-ID")}</strong>
                    <span>Sudah terbayar</span>
                  </Link>
                </div>
              </section>
              <aside className="v2-client-context-card">
                <div>
                  <span className="v2-client-label">SESUAI KEBUTUHAN ANDA</span>
                  <h2>Atur sudut pandang.</h2>
                  <p>Pilih tahun dan lokasi untuk melihat pekerjaan yang relevan.</p>
                </div>
                <div className="v2-client-scope">
                  <V2ScopePills basePath={basePath} raw={raw} filters={filters} plants={plants} years={years} />
                </div>
                <div className="v2-client-contract">
                  <span>{showFinance ? "Nilai PO pada cakupan ini" : "PO pada cakupan ini"}</span>
                  <strong>
                    {showFinance
                      ? fullRupiah(dashboard.total.value)
                      : dashboard.total.count.toLocaleString("id-ID") + " PO"}
                  </strong>
                  <small>{showFinance ? "Nominal penuh dalam Rupiah" : "Informasi progres tersedia untuk publik"}</small>
                </div>
                <Link href={link({ alarm: "critical", status: null })} className="v2-client-attention">
                  <TriangleAlert size={18} />
                  <div>
                    <strong>
                      {dashboard.critical.count
                        ? `${dashboard.critical.count} PO melewati target`
                        : "Tidak ada PO melewati target"}
                    </strong>
                    <span>
                      {dashboard.critical.count
                        ? "Lihat pekerjaan yang perlu ditindaklanjuti"
                        : "Tetap pantau jadwal penyelesaian"}
                    </span>
                  </div>
                  <ArrowUpRight size={16} />
                </Link>
              </aside>
            </div>

            <section className="v2-client-stage-distribution" aria-label="Sebaran tahap PO">
              <div className="v2-client-stage-heading">
                <span className="v2-client-label">DARI PO KE PENYELESAIAN</span>
                <h2>Sebaran tahap</h2>
              </div>
              <div className="v2-client-stage-items">
                {stages.map((stage, index) => {
                  const count = stageMeasure(dashboard, stage).count;
                  return (
                    <Link key={stage} href={link({ status: stage, alarm: null })}>
                      <div>
                        <span className="v2-client-step-number">0{index + 1}</span>
                        <span>{stageLabels[stage]}</span>
                        <ArrowUpRight size={13} />
                      </div>
                      <strong>
                        {count.toLocaleString("id-ID")}
                        <small> PO</small>
                      </strong>
                      <div className="v2-client-stage-meter">
                        <span style={{ transform: `scaleX(${dashboard.total.count ? count / dashboard.total.count : 0})` }} />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            {spotlight.length > 0 && (
              <section className="v2-client-spotlights">
                <div className="v2-client-section-heading">
                  <div>
                    <span className="v2-client-label">LEBIH DEKAT DENGAN PEKERJAAN</span>
                    <h2>Sorotan proyek</h2>
                  </div>
                  <a href="#proyek">
                    Semua pekerjaan <ArrowRight size={16} />
                  </a>
                </div>
                <div className="v2-client-spotlight-grid">
                  {spotlight.map((p, index) => {
                    const status = projectStatusMeta(p);
                    const detail = basePath + "/projects/" + p.id + urlFilters(raw);
                    return (
                      <Link key={p.id} href={detail} className="v2-client-project-card">
                        <div className="v2-client-project-eyeline">
                          <span>
                            <Building2 size={14} />
                            {p.plant_name}
                          </span>
                          <span className="v2-client-project-index">0{index + 1}</span>
                        </div>
                        <span className="v2-client-po-code">{p.po_number}</span>
                        <h3>{p.description}</h3>
                        <div className="v2-client-project-progress">
                          <span>Progres pekerjaan</span>
                          <strong>{p.progress}%</strong>
                          <div>
                            <span style={{ transform: `scaleX(${p.progress / 100})`, background: status.barColor }} />
                          </div>
                        </div>
                        <div className="v2-client-project-footer">
                          <div>
                            <span className="v2-client-status-dot" style={{ background: status.dotColor }} />
                            <strong style={{ color: status.textColor }}>{status.label}</strong>
                            <small>
                              <CalendarDays size={12} />
                              {formatDate(p.deadline_date)}
                            </small>
                          </div>
                          <span className="v2-client-open-project">
                            <ArrowUpRight size={19} />
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            <section id="proyek" className="v2-client-work-section">
              <div className="v2-client-section-heading">
                <div>
                  <span className="v2-client-label">TELUSURI DAN PANTAU</span>
                  <h2>Temukan pekerjaan Anda.</h2>
                  <p>Cari nomor PO, pilih tahap, lalu buka detail pekerjaan.</p>
                </div>
                <span className="v2-client-result-count">{list.totalCount.toLocaleString("id-ID")} PO ditemukan</span>
              </div>
              <V2PublicProjectsTable
                key={`${filters.q}-${filters.plant}-${filters.year}`}
                list={list}
                dashboard={dashboard}
                plants={plants}
                base={basePath}
                raw={raw}
                filters={filters}
                showFinance={showFinance}
              />
            </section>

            <div className={"v2-client-location-and-trend" + (showFinance ? " has-finance" : "")}>
              <section id="plant" className="v2-client-location-section">
                <div className="v2-client-section-heading">
                  <div>
                    <span className="v2-client-label">DI MANA PEKERJAAN BERJALAN</span>
                    <h2>Jangkauan proyek</h2>
                  </div>
                  <span className="v2-client-result-count">{dashboard.plants.length} lokasi</span>
                </div>
                <div className="v2-client-location-list">
                  {dashboard.plants.map((plant, index) => (
                    <Link key={plant.id} href={link({ plant: plant.id })}>
                      <span className="v2-client-location-number">0{index + 1}</span>
                      <span className="v2-client-location-icon">
                        <MapPin size={19} />
                      </span>
                      <div>
                        <h3>{plant.name}</h3>
                        <span>
                          {plant.count.toLocaleString("id-ID")} PO
                          {showFinance ? ` · ${formatPct(plant.paid, plant.value, 0)} terbayar` : " dalam pemantauan"}
                        </span>
                      </div>
                      {showFinance && <strong>{fullRupiah(plant.value)}</strong>}
                      <ArrowUpRight size={16} />
                    </Link>
                  ))}
                  {!dashboard.plants.length && (
                    <p className="v2-client-empty-location">Belum ada data lokasi pada cakupan ini.</p>
                  )}
                </div>
              </section>
              {showFinance && (
                <section className="v2-client-financial-trend">
                  <div className="v2-client-section-heading">
                    <div>
                      <span className="v2-client-label">REKAP REALISASI</span>
                      <h2>Nilai yang terealisasi</h2>
                    </div>
                    <CheckCheck size={21} />
                  </div>
                  <V2CapsuleChart
                    title="Invoice & pembayaran"
                    subtitle={
                      filters.year
                        ? `Per bulan, tahun ${filters.year}. Nominal Rupiah penuh.`
                        : "Realisasi bulanan. Nominal Rupiah penuh."
                    }
                    legendTop="Invoice"
                    legendBottom="Terbayar"
                    months={dashboard.months}
                  />
                </section>
              )}
            </div>
          </div>
        </V2ProgressShell>
      </div>
    </>
  );
}
