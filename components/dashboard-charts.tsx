"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { rupiah, stageLabels } from "@/lib/domain-display";
import type { Dashboard } from "@/lib/project-queries";

const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];
const config = {
  invoiced: { label: "Invoice", color: colors[2] },
  paid: { label: "Terbayar", color: colors[3] },
  count: { label: "Jumlah PO", color: colors[0] },
};
const monthLabel = new Intl.DateTimeFormat("id-ID", { month: "short", year: "2-digit", timeZone: "UTC" });
const compactNumber = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
const units = [[1e12, "T"], [1e9, "M"], [1e6, "jt"], [1e3, "rb"]] as const;

function prettyMonth(key: string) {
  return monthLabel.format(new Date(key + "-01T00:00:00Z"));
}

const monthIndex = (key: string) => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1;
const monthKey = (index: number) =>
  String(Math.floor(index / 12)).padStart(4, "0") + "-" + String((index % 12) + 1).padStart(2, "0");

function chartMonths(data: Dashboard["months"], year: number | null) {
  if (!data.length && !year) return [];
  const observed = new Map(data.map((row) => [row.month, row]));
  const yearStart = (year ?? 0) * 12;
  const firstEvent = data.length ? monthIndex(data[0].month) : yearStart;
  const lastEvent = data.length ? monthIndex(data[data.length - 1].month) : yearStart + 11;
  const first = year ? Math.min(yearStart, firstEvent) : firstEvent;
  const last = year ? Math.max(yearStart + 11, lastEvent) : lastEvent;

  return Array.from({ length: last - first + 1 }, (_, offset) => {
    const month = monthKey(first + offset);
    return observed.get(month) ?? { month, invoiced: "0", paid: "0" };
  });
}

function shortIDR(value: number) {
  const unit = units.find(([divisor]) => value >= divisor);
  return unit ? "Rp " + compactNumber.format(value / unit[0]) + " " + unit[1] : "Rp " + compactNumber.format(value);
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
      <span className="size-2.5 shrink-0 rounded-xs" style={{ background: color }} aria-hidden="true" />
      {label}
    </span>
  );
}

export function DashboardCharts({
  data,
  year,
  showFinance = true,
}: {
  data: Dashboard;
  year: number | null;
  showFinance?: boolean;
}) {
  const [back, setBack] = useState(0);
  const all = chartMonths(data.months, year);
  const range = Math.min(back, Math.max(0, Math.ceil(all.length / 12) - 1));
  const start = Math.max(0, all.length - 12 * (range + 1));
  const end = Math.max(0, all.length - 12 * range);
  const displayed = all.slice(start, end);
  const bars = displayed.map((month) => ({ ...month, i: Number(month.invoiced), p: Number(month.paid) }));
  const segments = data.stages.map((stage, index) => ({
    ...stage,
    label: stageLabels[stage.status],
    n: showFinance ? Number(stage.value) : stage.count,
    color: colors[index],
  }));
  const hasEvents = data.months.length > 0;
  const totalInvoicedDisplayed = displayed.reduce((acc, m) => acc + BigInt(m.invoiced), 0n);
  const totalPaidDisplayed = displayed.reduce((acc, m) => acc + BigInt(m.paid), 0n);

  return (
    <section aria-label="Grafik ringkasan" className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      {showFinance ? (
        <Tabs defaultValue="chart" className="min-w-0 gap-0">
          <Card className="card-surface min-w-0 gap-0 overflow-hidden p-0">
            <CardHeader className="items-center gap-1 border-b bg-muted/30 px-5 py-4">
              <CardTitle className="text-base">Invoice vs Terbayar</CardTitle>
              <CardDescription className="text-xs">
                {year ? `Tahun ${year}` : "Semua tahun"} · per bulan aktual
              </CardDescription>
              {displayed.length > 0 && (
                <CardAction>
                  <TabsList className="h-8">
                    <TabsTrigger value="chart" className="px-2.5 text-xs">Grafik</TabsTrigger>
                    <TabsTrigger value="table" className="px-2.5 text-xs">Tabel</TabsTrigger>
                  </TabsList>
                </CardAction>
              )}
            </CardHeader>

            <CardContent className="grid min-w-0 gap-3 px-5 py-4">
              {hasEvents && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    <Legend color={colors[2]} label="Invoice" />
                    <Legend color={colors[3]} label="Terbayar" />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary" className="numeric bg-invoicing-surface text-invoicing">
                      Inv {rupiah(totalInvoicedDisplayed)}
                    </Badge>
                    <Badge variant="secondary" className="numeric bg-paid-surface text-paid">
                      Cair {rupiah(totalPaidDisplayed)}
                    </Badge>
                  </div>
                </div>
              )}

              <TabsContent value="chart" className="mt-0 grid gap-3">
                {displayed.length > 0 ? (
                  <div className="relative min-w-0">
                    {!hasEvents && (
                      <p className="pointer-events-none absolute inset-x-8 top-1/3 z-10 text-center text-xs text-muted-foreground">
                        Belum ada transaksi bertanggal.
                      </p>
                    )}
                    <ChartContainer
                      config={config}
                      className="aspect-auto h-[250px] min-w-0 w-full sm:h-[270px]"
                      aria-label="Grafik nilai invoice dan terbayar bulanan"
                    >
                      <BarChart accessibilityLayer data={bars} margin={{ top: 10, right: 6, left: 0, bottom: 4 }} barGap={4}>
                        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                        <XAxis dataKey="month" tickFormatter={prettyMonth} axisLine={false} tickLine={false} minTickGap={18} />
                        <YAxis
                          tickFormatter={shortIDR}
                          width={72}
                          axisLine={false}
                          tickLine={false}
                          ticks={hasEvents ? undefined : [0]}
                          domain={hasEvents ? undefined : [0, 1]}
                        />
                        <ChartTooltip
                          content={({ active, payload }) => {
                            const point = active ? (payload?.[0]?.payload as (typeof bars)[number] | undefined) : undefined;
                            return point ? (
                              <div className="rounded-lg border bg-popover p-3 text-xs text-popover-foreground shadow-md">
                                <p className="mb-1.5 font-semibold">{prettyMonth(point.month)}</p>
                                <p className="numeric text-invoicing">Invoice · {rupiah(point.invoiced)}</p>
                                <p className="numeric text-paid">Terbayar · {rupiah(point.paid)}</p>
                              </div>
                            ) : null;
                          }}
                        />
                        <Bar dataKey="i" name="Invoice" fill={colors[2]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                        <Bar dataKey="p" name="Terbayar" fill={colors[3]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                      </BarChart>
                    </ChartContainer>
                  </div>
                ) : (
                  <p className="grid min-h-52 place-items-center rounded-lg border border-dashed px-4 text-center text-xs text-muted-foreground">
                    Belum ada transaksi bertanggal pada cakupan ini.
                  </p>
                )}

                {all.length > 12 && displayed.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button size="sm" variant="outline" disabled={start === 0} onClick={() => setBack(range + 1)}>
                      Sebelumnya
                    </Button>
                    <span className="numeric text-xs text-muted-foreground">
                      {prettyMonth(displayed[0].month)} – {prettyMonth(displayed[displayed.length - 1].month)}
                    </span>
                    <Button size="sm" variant="outline" disabled={range === 0} onClick={() => setBack(range - 1)}>
                      Berikutnya
                    </Button>
                  </div>
                )}
              </TabsContent>

              {displayed.length > 0 && (
                <TabsContent value="table" className="mt-0">
                  <div className="overflow-x-auto rounded-lg border">
                    <Table className="numeric text-xs">
                      <TableHeader>
                        <TableRow className="bg-muted/40">
                          <TableHead>Bulan</TableHead>
                          <TableHead className="text-right">Invoice</TableHead>
                          <TableHead className="text-right">Terbayar</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {displayed.map((month) => (
                          <TableRow key={month.month}>
                            <TableCell className="font-medium">{prettyMonth(month.month)}</TableCell>
                            <TableCell className="text-right">{rupiah(month.invoiced)}</TableCell>
                            <TableCell className="text-right text-paid">{rupiah(month.paid)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </TabsContent>
              )}

              {data.missingDates > 0 && (
                <Badge variant="secondary" className="bg-bap-surface text-bap">
                  {data.missingDates} PO belum memiliki tanggal transaksi
                </Badge>
              )}
            </CardContent>
          </Card>
        </Tabs>
      ) : (
        <Card className="card-surface min-w-0 gap-0 overflow-hidden p-0">
          <CardHeader className="gap-1 border-b bg-muted/30 px-5 py-4">
            <CardTitle className="text-base">Volume PO per Tahap</CardTitle>
            <CardDescription className="text-xs">Distribusi jumlah pekerjaan</CardDescription>
          </CardHeader>
          <CardContent className="px-5 py-4">
            <ChartContainer config={config} className="aspect-auto h-[250px] min-w-0 w-full" aria-label="Grafik jumlah PO per tahap">
              <BarChart accessibilityLayer data={segments} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} width={36} axisLine={false} tickLine={false} />
                <ChartTooltip
                  content={({ active, payload }) => {
                    const item = active ? (payload?.[0]?.payload as (typeof segments)[number] | undefined) : undefined;
                    return item ? (
                      <div className="rounded-lg border bg-popover p-3 text-xs text-popover-foreground shadow-md">
                        <p className="font-semibold">{item.label}</p>
                        <p className="numeric mt-0.5 text-muted-foreground">{item.count} PO</p>
                      </div>
                    ) : null;
                  }}
                />
                <Bar dataKey="count" radius={[5, 5, 0, 0]} isAnimationActive={false}>
                  {segments.map((item) => (
                    <Cell key={item.status} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      )}

      <Card className="card-surface min-w-0 gap-0 overflow-hidden p-0">
        <CardHeader className="gap-1 border-b bg-muted/30 px-5 py-4">
          <CardTitle className="text-base">{showFinance ? "Komposisi Nilai" : "Komposisi Tahap"}</CardTitle>
          <CardDescription className="text-xs">Per status PO</CardDescription>
        </CardHeader>
        <CardContent className="grid min-w-0 gap-3 px-5 py-4">
          {data.total.count > 0 ? (
            <ChartContainer config={config} className="aspect-auto h-48 w-full" aria-label="Diagram komposisi PO per status">
              <PieChart accessibilityLayer>
                <ChartTooltip
                  content={({ active, payload }) => {
                    const item = active ? (payload?.[0]?.payload as (typeof segments)[number] | undefined) : undefined;
                    return item ? (
                      <div className="rounded-lg border bg-popover p-3 text-xs text-popover-foreground shadow-md">
                        <p className="font-semibold">
                          {stageLabels[item.status]} · {item.count} PO
                        </p>
                        {showFinance && <p className="numeric mt-0.5 text-muted-foreground">{rupiah(item.value)}</p>}
                      </div>
                    ) : null;
                  }}
                />
                <Pie data={segments} dataKey="n" nameKey="status" innerRadius="62%" outerRadius="92%" paddingAngle={2} isAnimationActive={false}>
                  {segments.map((item) => (
                    <Cell key={item.status} fill={item.color} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
          ) : (
            <p className="grid min-h-44 place-items-center rounded-lg border border-dashed text-xs text-muted-foreground">
              Belum ada data PO.
            </p>
          )}
          <ul className="grid divide-y text-xs" aria-label="Jumlah dan nilai PO per status">
            {segments.map((item) => (
              <li key={item.status} className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 py-2">
                <Legend color={item.color} label={`${stageLabels[item.status]} (${item.count})`} />
                {showFinance && <span className="numeric font-semibold [overflow-wrap:anywhere]">{rupiah(item.value)}</span>}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </section>
  );
}
