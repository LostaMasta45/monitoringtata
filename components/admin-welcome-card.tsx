"use client";

import { WorkspaceLink as Link } from "@/components/workspace-link";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Plus,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { TonedCard, formatShare, ratioOf } from "@/components/metric-display";
import { PipelineBar } from "@/components/progress-bars";
import type { Dashboard } from "@/lib/project-queries";
import { cn } from "@/lib/utils";

function wibGreeting() {
  const hour = (new Date().getUTCHours() + 7) % 24;
  if (hour >= 4 && hour < 11) return "Selamat pagi";
  if (hour >= 11 && hour < 15) return "Selamat siang";
  if (hour >= 15 && hour < 19) return "Selamat sore";
  return "Selamat malam";
}

function wibDateLabel() {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

export function AdminWelcomeCard({
  displayName,
  workspaceName,
  scopeLabel,
  createHref,
  operationsHref,
  data,
  publicEnabled,
}: {
  displayName: string;
  workspaceName: string;
  scopeLabel: string;
  createHref: string;
  operationsHref: string;
  data: Dashboard;
  publicEnabled: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const runningCount = data.stages.find((s) => s.status === "berjalan")?.count ?? 0;
  const paidValue = data.stages.find((s) => s.status === "terbayar")?.value ?? "0";
  const paidShare = ratioOf(paidValue, data.total.value);
  const activeAlarms = data.critical.count + data.warning.count;
  const hasCritical = data.critical.count > 0;

  async function copyPublicLink() {
    try {
      const url = new URL("/progress", window.location.origin).href;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Tautan /progress disalin.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Gagal menyalin tautan.");
    }
  }

  return (
    <TonedCard tone="brand" className="min-w-0 gap-0 p-0">
      <CardContent className="grid gap-5 p-5 sm:p-6">
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)] xl:items-center">
          <div className="grid min-w-0 gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1.5 bg-card font-normal text-muted-foreground">
                <CalendarDays aria-hidden="true" className="size-3" />
                {wibDateLabel()} · WIB
              </Badge>
              <Badge variant="secondary" className="font-medium">
                {scopeLabel}
              </Badge>
              <Badge
                variant="outline"
                className={cn(
                  "gap-1.5",
                  publicEnabled
                    ? "border-paid/25 bg-paid-surface text-paid"
                    : "border-border bg-muted text-muted-foreground",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn("size-1.5 rounded-full", publicEnabled ? "bg-paid" : "bg-muted-foreground")}
                />
                {workspaceName}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[26px]">
                {wibGreeting()}, {displayName}
              </h1>

              <div className="flex flex-wrap items-center gap-2">
                <Button asChild size="sm" className="h-9 rounded-lg px-3.5">
                  <Link href={createHref}>
                    <Plus aria-hidden="true" className="size-4" />
                    Tambah PO
                  </Link>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-9 rounded-lg bg-card px-3"
                  onClick={() => void copyPublicLink()}
                >
                  {copied ? (
                    <Check aria-hidden="true" className="size-3.5 text-paid" />
                  ) : (
                    <Copy aria-hidden="true" className="size-3.5" />
                  )}
                  {copied ? "Disalin" : "Link Viewer"}
                </Button>
              </div>
            </div>
          </div>

          <Link
            href={operationsHref}
            className={cn(
              "group flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors",
              hasCritical
                ? "border-critical/30 bg-critical-surface/80 hover:border-critical/50"
                : activeAlarms > 0
                  ? "border-bap/30 bg-bap-surface/80 hover:border-bap/50"
                  : "border-paid/30 bg-paid-surface/80 hover:border-paid/50",
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-lg",
                  hasCritical
                    ? "bg-critical/15 text-critical"
                    : activeAlarms > 0
                      ? "bg-bap/15 text-bap"
                      : "bg-paid/15 text-paid",
                )}
              >
                {activeAlarms > 0 ? (
                  <TriangleAlert aria-hidden="true" className="size-5" />
                ) : (
                  <CheckCircle2 aria-hidden="true" className="size-5" />
                )}
              </span>
              <div className="min-w-0">
                <div className="flex items-baseline gap-1.5">
                  <span
                    className={cn(
                      "numeric text-2xl leading-none font-bold tracking-tight",
                      hasCritical ? "text-critical" : activeAlarms > 0 ? "text-bap" : "text-paid",
                    )}
                  >
                    {activeAlarms}
                  </span>
                  <span className="text-xs font-semibold text-foreground">Alarm aktif</span>
                </div>
                <p className="numeric mt-1 truncate text-xs text-muted-foreground">
                  {activeAlarms > 0
                    ? `${data.critical.count} kritis · ${data.warning.count} peringatan`
                    : "Semua jadwal aman"}
                </p>
              </div>
            </div>
            <ArrowUpRight
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
            />
          </Link>
        </div>

        <Separator />

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border/80 bg-card px-3.5 py-2.5">
              <dt className="text-[11px] font-medium text-muted-foreground">PO Berjalan</dt>
              <dd className="numeric mt-1 text-lg font-bold tracking-tight text-foreground">
                {runningCount}
                <span className="ml-1 text-xs font-normal text-muted-foreground">PO</span>
              </dd>
            </div>
            <div className="rounded-xl border border-running/20 bg-running-surface/50 px-3.5 py-2.5">
              <dt className="text-[11px] font-medium text-running">Progres Avg</dt>
              <dd className="numeric mt-1 text-lg font-bold tracking-tight text-running">
                {data.runningAverage === null ? "—" : `${data.runningAverage}%`}
              </dd>
            </div>
            <div className="rounded-xl border border-paid/20 bg-paid-surface/50 px-3.5 py-2.5">
              <dt className="text-[11px] font-medium text-paid">Realisasi Cair</dt>
              <dd className="numeric mt-1 text-lg font-bold tracking-tight text-paid">
                {formatShare(paidShare)}
              </dd>
            </div>
            <div className="rounded-xl border border-invoicing/20 bg-invoicing-surface/50 px-3.5 py-2.5">
              <dt className="text-[11px] font-medium text-invoicing">Viewer Publik</dt>
              <dd className="mt-1">
                <Link
                  href="/progress"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-bold text-foreground hover:text-primary hover:underline"
                >
                  <Eye aria-hidden="true" className="size-3.5 text-invoicing" />
                  {publicEnabled ? "Aktif" : "Off"}
                  <ArrowUpRight aria-hidden="true" className="size-3 text-muted-foreground" />
                </Link>
              </dd>
            </div>
          </dl>

          <div className="grid gap-2 lg:border-l lg:pl-5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-foreground">Distribusi Nilai PO</span>
              <span className="numeric text-muted-foreground">{data.total.count} PO</span>
            </div>
            <PipelineBar data={data} basis="value" />
          </div>
        </div>
      </CardContent>
    </TonedCard>
  );
}
