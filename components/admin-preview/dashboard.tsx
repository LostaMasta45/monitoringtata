import { ArrowUpRight, ArrowRight, BriefcaseBusiness, Gauge, ReceiptText, Wallet, TriangleAlert, FileCheck2, CheckCircle2 } from "lucide-react";
import { WorkspaceLink as Link } from "@/components/workspace-link";
import { Card } from "@/components/ui/card";
import { Money } from "@/components/project-common";
import { Meter, formatShare, ratioOf, type Tone } from "@/components/metric-display";
import { kindLabels, urlFilters, type Search } from "@/lib/domain-display";
import type { Dashboard } from "@/lib/project-queries";
import { projectLink, stageMeasure } from "@/components/dashboard-components";

export { MeasureCard, DistributionBar, AlarmStrip, projectLink, scopeText, stageMeasure } from "@/components/dashboard-components";

function MetricMoney({ value }: { value: string }) {
  const amount = BigInt(value);
  const scale = ([[1000000000000n, "triliun"], [1000000000n, "miliar"], [1000000n, "juta"]] as const).find(([size]) => amount >= size);
  if (!scale) return <Money value={value} />;
  const rounded = (amount * 100n + scale[0] / 2n) / scale[0];
  const formatted = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(Number(rounded) / 100);
  const full = "Rp " + new Intl.NumberFormat("id-ID").format(amount);
  return <span className="preview-metric-money" title={full}><span aria-hidden="true">Rp {formatted} <small>{scale[1]}</small></span><span className="sr-only">{full}</span></span>;
}

export function SectionPanel({ title, description, action, icon, tone, children }: {
  title: string; description?: string; action?: React.ReactNode; icon?: React.ReactNode;
  tone?: Tone; children: React.ReactNode;
}) {
  return <Card data-tone={tone} className="preview-section-panel min-w-0 gap-0 overflow-hidden p-0">
    <header className="preview-panel-heading">
      <div className="flex min-w-0 items-center gap-3">{icon && <span className="preview-panel-icon">{icon}</span>}<div><h2>{title}</h2>{description && <p>{description}</p>}</div></div>
      {action}
    </header>
    <div className="min-w-0">{children}</div>
  </Card>;
}

export function ExecutiveCards({ base, raw, data }: { base: string; raw: Search; data: Dashboard }) {
  const running = stageMeasure(data, "berjalan");
  const invoicing = stageMeasure(data, "invoicing");
  const paid = stageMeasure(data, "terbayar");
  const metrics = [
    { label: "Nilai portofolio", Icon: BriefcaseBusiness, tone: "brand" as Tone, value: <MetricMoney value={data.total.value} />, detail: `${data.total.count} PO aktif`, href: projectLink(base, raw), foot: "Lihat seluruh PO" },
    { label: "Progres pekerjaan", Icon: Gauge, tone: "berjalan" as Tone, value: data.runningAverage === null ? "—" : data.runningAverage + "%", detail: `${running.count} PO sedang berjalan`, href: projectLink(base, raw, { status: "berjalan" }), foot: "Rata-rata PO berjalan" },
    { label: "Antrean invoicing", Icon: ReceiptText, tone: "invoicing" as Tone, value: <MetricMoney value={invoicing.value} />, detail: `${invoicing.count} PO dalam invoicing`, href: projectLink(base, raw, { status: "invoicing" }), foot: "Tinjau antrean" },
    { label: "Sudah terbayar", Icon: Wallet, tone: "terbayar" as Tone, value: <MetricMoney value={paid.value} />, detail: `${paid.count} PO · ${formatShare(ratioOf(paid.value, data.total.value))} nilai portofolio`, href: projectLink(base, raw, { status: "terbayar" }), foot: "Lihat pembayaran" },
  ];
  return <section className="preview-metric-grid" aria-label="Indikator utama proyek">{metrics.map(({ label, Icon, tone, value, detail, href, foot }) => (
    <Card key={label} data-tone={tone} className="preview-metric-card card-interactive">
      <Link href={href} className="preview-metric-link">
        <div className="preview-metric-label"><span>{label}</span><span className="preview-metric-icon tone-chip"><Icon aria-hidden="true" className="size-4" /></span></div>
        <div className="preview-metric-value numeric">{value}</div>
        <p className="preview-metric-detail">{detail}</p>
        <div className="preview-metric-foot"><span>{foot}</span><ArrowUpRight aria-hidden="true" className="size-4" /></div>
      </Link>
    </Card>
  ))}</section>;
}

export function WorkPriorities({ base, raw, data }: { base: string; raw: Search; data: Dashboard }) {
  const invoices = stageMeasure(data, "invoicing");
  const uploaded = data.documents.reduce((sum, doc) => sum + doc.uploaded, 0);
  const missing = Math.max(0, data.total.count * 4 - uploaded);
  const alarms = data.critical.count + data.warning.count;
  const items = [
    { label: "Jadwal perlu perhatian", count: alarms, detail: `${data.critical.count} kritis · ${data.warning.count} peringatan`, Icon: TriangleAlert, tone: data.critical.count ? "critical" : "bap", href: base + "/operations" + urlFilters({ year: raw.year, plant: raw.plant }), action: "Tinjau alarm" },
    { label: "Dokumen belum lengkap", count: missing, detail: `Dari ${data.total.count * 4} berkas wajib pada PO aktif`, Icon: FileCheck2, tone: "berjalan", href: projectLink(base, raw), action: "Kelola berkas" },
    { label: "PO dalam invoicing", count: invoices.count, detail: "Pantau penagihan sampai pembayaran selesai", Icon: ReceiptText, tone: "invoicing", href: projectLink(base, raw, { status: "invoicing" }), action: "Lihat PO" },
  ];
  return <Card className="preview-priority-panel gap-0 overflow-hidden p-0">
    <div className="preview-panel-heading"><div><h2>Prioritas kerja</h2><p>Tindak lanjut yang bisa Anda mulai sekarang.</p></div></div>
    <div className="preview-priority-list">{items.map(item => <Link key={item.label} href={item.href} data-tone={item.tone} className="preview-priority-row">
      <span className="preview-priority-icon tone-chip"><item.Icon aria-hidden="true" className="size-4" /></span>
      <div className="preview-priority-copy"><span>{item.label}</span><p>{item.count ? item.detail : "Tidak ada tindak lanjut pada cakupan ini"}</p><span className="preview-priority-action">{item.action}<ArrowRight aria-hidden="true" className="size-3.5" /></span></div>
      <span className="preview-priority-count numeric">{item.count || <CheckCircle2 aria-label="Tidak ada item" className="size-5 text-paid" />}</span>
    </Link>)}</div>
    <Link className="preview-priority-footer" href={projectLink(base, raw)}>Buka daftar PO<ArrowUpRight aria-hidden="true" className="size-4" /></Link>
  </Card>;
}

export function DocumentCounts({ data }: { data: Dashboard }) {
  const tones = { po: "berjalan", bap: "bap", invoice: "invoicing", faktur: "terbayar" } as const;
  return <section className="preview-document-summary" aria-label="Kelengkapan dokumen">
    <div className="preview-document-heading"><FileCheck2 aria-hidden="true" className="size-4" /><span>Kelengkapan berkas</span></div>
    <div className="preview-document-grid">{data.documents.map(doc => <div key={doc.kind} className="preview-document-item">
      <div><span>{kindLabels[doc.kind]}</span><span className="numeric">{doc.uploaded}<span className="text-muted-foreground"> / {data.total.count}</span></span></div>
      <Meter tone={tones[doc.kind]} value={ratioOf(doc.uploaded, data.total.count)} label={"Kelengkapan " + kindLabels[doc.kind]} />
    </div>)}</div>
  </section>;
}
