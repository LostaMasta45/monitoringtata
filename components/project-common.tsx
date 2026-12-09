import { WorkspaceLink as Link } from "@/components/workspace-link";
import { AlertCircle, CalendarClock, CircleCheck, CircleHelp, ClipboardList, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { alarmLabel, rupiah, stageLabels, type Project, type Stage } from "@/lib/domain-display";
import { cn } from "@/lib/utils";

export const stageStyles: Record<Stage, string> = {
  berjalan: "border-running/25 bg-running-surface text-running",
  bap: "border-bap/25 bg-bap-surface text-bap",
  invoicing: "border-invoicing/25 bg-invoicing-surface text-invoicing",
  terbayar: "border-paid/25 bg-paid-surface text-paid",
};

export function StatusBadge({ status }: { status: Stage }) {
  return (
    <Badge variant="outline" className={cn("font-semibold", stageStyles[status])}>
      {stageLabels[status]}
    </Badge>
  );
}

const alarmStyles: Record<Project["alarm"], string> = {
  CRITICAL: "border-critical/25 bg-critical-surface text-critical",
  WARNING: "border-bap/25 bg-bap-surface text-bap",
  COMPLETED_LATE: "border-bap/25 bg-bap-surface text-bap",
  SAFE: "border-paid/25 bg-paid-surface text-paid",
  UNKNOWN: "border-border bg-muted text-muted-foreground",
};

export function Alarm({ project }: { project: Project }) {
  const Icon =
    project.alarm === "CRITICAL"
      ? AlertCircle
      : project.alarm === "SAFE"
        ? CircleCheck
        : project.alarm === "UNKNOWN"
          ? CircleHelp
          : CalendarClock;
  return (
    <Badge
      variant="outline"
      className={cn("numeric shrink-0 gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", alarmStyles[project.alarm])}
    >
      <Icon aria-hidden="true" className="size-3 shrink-0" />
      {alarmLabel(project)}
    </Badge>
  );
}

export function Money({ value, className = "" }: { value: string; className?: string }) {
  return <span className={"numeric break-words [overflow-wrap:anywhere] " + className}>{rupiah(value)}</span>;
}

export function PageHeading({
  title,
  description,
  create,
  icon,
}: {
  title: string;
  description?: string;
  create?: string;
  icon?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 items-center gap-3">
        {icon && <div className="shrink-0">{icon}</div>}
        <div className="min-w-0">
          <h1 className="tracking-tight [overflow-wrap:anywhere]">{title}</h1>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {create && (
        <Button asChild className="h-9 rounded-lg">
          <Link href={create}>
            <Plus aria-hidden="true" className="size-4" />
            Tambah PO
          </Link>
        </Button>
      )}
    </header>
  );
}

export function EmptyPO({ filtered, href, create }: { filtered: boolean; href?: string; create?: string }) {
  return (
    <Card className="card-surface items-center gap-2 px-4 py-12 text-center">
      <ClipboardList aria-hidden="true" className="mb-1 size-6 text-muted-foreground" />
      <h2>{filtered ? "Tidak ada hasil" : "Belum ada PO"}</h2>
      <p className="max-w-sm text-xs text-muted-foreground">
        {filtered ? "Ubah filter untuk melihat PO lain." : "PO tersimpan akan muncul di sini."}
      </p>
      {(href || create) && (
        <Button asChild variant="outline" size="sm" className="mt-2 h-9 rounded-lg">
          <Link href={filtered && href ? href : create!}>{filtered ? "Reset filter" : "Tambah PO"}</Link>
        </Button>
      )}
    </Card>
  );
}