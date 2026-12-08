import { ChartColumn, ClipboardList, Gauge, Info, LayoutDashboard } from "lucide-react";
import { getPlants } from "@/lib/project-queries";
import type { Member } from "@/lib/access";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ScopeFilters } from "@/components/scope-filters";
import { urlFilters, type Search } from "@/lib/domain";
import Link from "next/link";
import { Plus } from "lucide-react";

const sections = {
  overview: { Icon: LayoutDashboard, tone: "brand" },
  operations: { Icon: Gauge, tone: "berjalan" },
  finance: { Icon: ChartColumn, tone: "terbayar" },
  projects: { Icon: ClipboardList, tone: "invoicing" },
} as const;

export async function WorkspacePageHeader({
  m,
  title,
  description,
  helperText,
  raw,
  section,
  hideCreate,
}: {
  m: Member;
  title: string;
  description?: string;
  helperText?: string;
  raw: Search;
  section: keyof typeof sections;
  hideCreate?: boolean;
}) {
  const [plants, years] = await Promise.all([getPlants(m), m.db.rpc("project_years", { target: m.workspace.id })]);
  if (years.error) throw new Error("Pilihan tahun tidak dapat dimuat.");
  const projects = "/w/" + m.workspace.slug + "/projects";
  const { Icon, tone } = sections[section];
  const createHref = m.admin && !hideCreate ? projects + "/new" + urlFilters(raw) : undefined;

  return (
    <Card className="card-surface min-w-0 gap-0 overflow-hidden p-0">
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span
            data-tone={tone}
            className="tone-chip grid size-10 shrink-0 place-items-center rounded-xl border border-(--tone-border)"
          >
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl leading-tight font-semibold tracking-tight sm:text-2xl">{title}</h1>
              {helperText && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label="Info halaman"
                      className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <Info aria-hidden="true" className="size-3.5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs text-xs leading-relaxed">
                    {helperText}
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
            {description && (
              <Badge variant="secondary" className="mt-1 font-normal text-muted-foreground">
                {description}
              </Badge>
            )}
          </div>
        </div>

        {createHref && (
          <Button asChild size="sm" className="h-9 rounded-lg px-3.5">
            <Link href={createHref}>
              <Plus aria-hidden="true" className="size-4" />
              Tambah PO
            </Link>
          </Button>
        )}
      </div>

      <div className="border-t bg-muted/35 px-5 py-3 sm:px-6">
        <ScopeFilters plants={plants} years={years.data ?? []} />
      </div>
    </Card>
  );
}
