import { WorkspaceLink as Link } from "@/components/workspace-link";
import { ArrowUpRight, BarChart3, Factory, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Money } from "@/components/project-common";
import { pageMember } from "@/lib/access";
import { readFilters, urlFilters, type Search } from "@/lib/domain";
import { getDashboard, getWorkspaceFilters } from "@/lib/project-queries";
import { MeasureCard, SectionPanel, projectLink, scopeText, stageMeasure } from "@/components/admin-preview/dashboard";
import { Meter, TonedCard, formatShare, ratioOf } from "@/components/metric-display";
import { ComparisonBar, PipelineBar } from "@/components/progress-bars";
import { WorkspacePageHeader } from "@/components/admin-preview/page-header";

const financeStages = [
  { stage: "bap", label: "BAP Siap Tagih" },
  { stage: "invoicing", label: "Antrean Invoicing" },
  { stage: "terbayar", label: "Terbayar" },
] as const;

export default async function Finance({
  params,
  searchParams,
}: {
  params: Promise<{ workspace: string }>;
  searchParams: Promise<Search>;
}) {
  const [{ workspace }, raw] = await Promise.all([params, searchParams]);
  const base = "/cobaadmin/" + workspace;
  const member = await pageMember(workspace, base + "/finance" + urlFilters(raw));
  const filters = readFilters(raw);
  const [data] = await Promise.all([getDashboard(member, filters), getWorkspaceFilters(member)]);

  const paidMeasure = stageMeasure(data, "terbayar");
  const totalBig = BigInt(data.total.value);
  const paidBig = BigInt(paidMeasure.value);
  const outstandingBig = totalBig > paidBig ? totalBig - paidBig : 0n;
  const collectionRate = ratioOf(paidMeasure.value, data.total.value);

  const sortedPlants = [...data.plants].sort((a, b) => (BigInt(b.value) > BigInt(a.value) ? 1 : -1));

  return (
    <>
      <WorkspacePageHeader
        section="finance"
        m={member}
        title="Keuangan"
        description={scopeText(filters, data)}
        helperText="Nilai dihitung berdasarkan nilai penuh PO sesuai status tahap saat ini."
        raw={raw}
      />

      <section className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Nilai berdasarkan status">
        <TonedCard tone="brand" className="card-interactive gap-0 p-0">
          <Link href={projectLink(base, raw)} className="flex min-h-full flex-col gap-3 rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="tone-label text-xs font-semibold">Total Portofolio</span>
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            </div>
            <Money value={data.total.value} className="min-w-0 text-xl leading-7 font-bold tracking-tight sm:text-2xl" />
            <div className="mt-auto grid gap-2 pt-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="numeric font-medium text-muted-foreground">{data.total.count} PO</span>
                <Badge variant="secondary" className="tone-chip numeric h-5 px-1.5 text-[11px] font-semibold">
                  100%
                </Badge>
              </div>
              <Meter tone="brand" value={data.total.count > 0 ? 100 : 0} label="Total nilai PO" />
            </div>
          </Link>
        </TonedCard>
        {financeStages.map(({ stage, label }) => (
          <MeasureCard
            key={stage}
            label={label}
            {...stageMeasure(data, stage)}
            tone={stage}
            total={data.total.value}
            href={projectLink(base, raw, { status: stage })}
          />
        ))}
      </section>

      <TonedCard tone="terbayar" className="min-w-0 gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="tone-chip grid size-8 shrink-0 place-items-center rounded-lg">
              <Wallet aria-hidden="true" className="size-4" />
            </span>
            <h2 className="text-sm font-semibold">Realisasi Penagihan</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="numeric bg-card font-medium">
              Belum cair: <Money value={outstandingBig.toString()} className="ml-1 font-semibold" />
            </Badge>
            <Badge variant="secondary" className="tone-chip numeric font-semibold">
              Cair {formatShare(collectionRate)}
            </Badge>
          </div>
        </div>
        <PipelineBar data={data} basis="value" />
      </TonedCard>

      

      {sortedPlants.length > 0 && (
        <SectionPanel
          tone="berjalan"
          icon={<BarChart3 aria-hidden="true" className="size-4" />}
          title="Kontribusi per Plant"
        >
          <div className="grid gap-3.5 px-5 py-4">
            {sortedPlants.map((plant) => {
              const share = ratioOf(plant.value, data.total.value);
              return (
                <ComparisonBar
                  key={plant.id}
                  label={plant.name}
                  sublabel={`${plant.count} PO · ${formatShare(share)}`}
                  valueText={new Intl.NumberFormat("id-ID", {
                    style: "currency",
                    currency: "IDR",
                    maximumFractionDigits: 0,
                  }).format(Number(plant.value))}
                  ratio={share}
                  tone="berjalan"
                />
              );
            })}
          </div>
        </SectionPanel>
      )}

      <section aria-labelledby="plants-heading" className="grid min-w-0 gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 id="plants-heading">Realisasi per Plant</h2>
            <Badge variant="outline" className="numeric border-paid/25 bg-paid-surface text-paid">
              {sortedPlants.length} plant
            </Badge>
          </div>
        </div>
        {sortedPlants.length === 0 && (
          <Card className="card-surface p-5 text-sm text-muted-foreground">Tidak ada plant.</Card>
        )}
        <ul className="grid min-w-0 gap-4 md:grid-cols-2">
          {sortedPlants.map((plant) => {
            const paidShare = ratioOf(plant.paid, plant.value);
            const plantOutstanding = BigInt(plant.value) - BigInt(plant.paid);
            return (
              <li key={plant.id} className="min-w-0">
                <TonedCard tone="terbayar" className="card-interactive h-full gap-0 p-0">
                  <Link
                    href={projectLink(base, { ...raw, plant: plant.id })}
                    className="grid h-full min-w-0 gap-3.5 rounded-xl p-4 sm:p-5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="tone-chip grid size-9 shrink-0 place-items-center rounded-lg">
                        <Factory aria-hidden="true" className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-semibold">{plant.name}</h3>
                        <span className="numeric text-xs text-muted-foreground">
                          {plant.count} PO · {formatShare(ratioOf(plant.value, data.total.value))}
                        </span>
                      </div>
                      <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    </div>
                    <Separator />
                    <dl className="grid gap-3 sm:grid-cols-3">
                      <div className="min-w-0">
                        <dt className="text-[11px] text-muted-foreground">Total PO</dt>
                        <dd>
                          <Money value={plant.value} className="text-sm font-bold" />
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[11px] text-muted-foreground">Terbayar</dt>
                        <dd>
                          <Money value={plant.paid} className="text-sm font-bold text-paid" />
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[11px] text-muted-foreground">Belum cair</dt>
                        <dd>
                          <Money value={(plantOutstanding > 0n ? plantOutstanding : 0n).toString()} className="text-sm font-semibold text-muted-foreground" />
                        </dd>
                      </div>
                    </dl>
                    <div className="grid gap-1.5">
                      <div className="flex justify-between gap-2 text-xs text-muted-foreground">
                        <span>Realisasi</span>
                        <span className="numeric font-bold text-paid">{formatShare(paidShare)}</span>
                      </div>
                      <Meter tone="terbayar" value={paidShare} label={"Porsi terbayar di " + plant.name} className="h-2" />
                    </div>
                  </Link>
                </TonedCard>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
