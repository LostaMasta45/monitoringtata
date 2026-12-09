"use client";

import { WorkspaceLink as Link } from "@/components/workspace-link";
import { useState } from "react";
import { DndContext, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useInfiniteQuery } from "@tanstack/react-query";
import { GripVertical, MoreHorizontal, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Alarm, Money } from "@/components/project-common";
import { Meter, TonedCard, ratioOf } from "@/components/metric-display";
import { ArchivePO, StageDialog } from "@/components/project-mutations";
import { useOnline } from "@/components/workspace-sync";
import { formatDate, projectListSchema, stageLabels, stages, urlFilters, type Project, type ProjectList, type Search, type Stage } from "@/lib/domain";
import { cn } from "@/lib/utils";

type Move = (project: Project, target: Stage) => void;
type Column = { stage: Stage; list: ProjectList };

const stageLeftAccent: Record<Stage, string> = {
  berjalan: "border-l-running",
  bap: "border-l-bap",
  invoicing: "border-l-invoicing",
  terbayar: "border-l-paid",
};

function BoardCard({ project: p, href, admin, move }: { project: Project; href: string; admin: boolean; move: Move }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } = useDraggable({
    id: p.id,
    data: { project: p },
    disabled: !admin,
  });
  const index = stages.indexOf(p.status);
  const [detailPath, detailQuery] = href.split("?");
  const query = detailQuery ? "?" + detailQuery : "";
  const actions = stages.slice(0, index + 2).filter((s) => s !== p.status);
  return (
    <Card
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn(
        "card-surface card-interactive relative min-w-0 gap-2.5 border-l-[3px] p-3.5",
        stageLeftAccent[p.status],
        isDragging && "z-20 ring-2 ring-ring",
      )}
    >
      <div className="flex min-w-0 items-start gap-1">
        <div className="min-w-0 flex-1">
          <Link href={href} className="block truncate text-sm font-semibold text-foreground hover:text-primary hover:underline">
            {p.po_number}
          </Link>
          <p className="truncate text-xs text-muted-foreground">{p.plant_name}</p>
        </div>
        {admin && (
          <div className="flex shrink-0 items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="hidden size-7 text-muted-foreground lg:inline-flex"
              ref={setActivatorNodeRef}
              {...listeners}
              {...attributes}
              aria-label={"Seret " + p.po_number}
            >
              <GripVertical aria-hidden="true" className="size-3.5" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-7 text-muted-foreground" aria-label={"Ubah status " + p.po_number}>
                  <MoreHorizontal aria-hidden="true" className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {actions.map((stage) => (
                  <DropdownMenuItem key={stage} onClick={() => move(p, stage)}>
                    Pindah ke {stageLabels[stage]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
      <p className="line-clamp-2 text-xs leading-relaxed text-foreground/85 [overflow-wrap:anywhere]">{p.description}</p>
      <div className="flex items-center justify-between gap-2">
        <Money value={p.po_value} className="text-xs font-bold text-foreground" />
        <span className="numeric text-xs font-semibold text-foreground">{p.progress}%</span>
      </div>
      <Meter tone={p.status} value={p.progress} label={"Progres " + p.po_number} />
      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
        <span className="numeric text-[11px] text-muted-foreground">BAP {formatDate(p.deadline_date)}</span>
        {p.alarm !== "SAFE" && <Alarm project={p} />}
      </div>
      {admin && <div className="flex items-center justify-end gap-1 border-t pt-2">
        <Button asChild variant="ghost" size="icon" className="size-10" title="Edit PO"><Link href={detailPath+"/edit"+query} aria-label={"Edit PO "+p.po_number}><Pencil aria-hidden="true" className="size-4" /></Link></Button>
        <ArchivePO slug={href.split("/")[2]} project={p} back={detailPath.split("/projects/")[0]+"/projects"+query} compact />
      </div>}
    </Card>
  );
}

function BoardColumn({
  item,
  slug,
  workspace,
  raw,
  admin,
  visible,
  move,
  total,
}: {
  item: Column;
  slug: string;
  workspace: string;
  raw: Search;
  admin: boolean;
  visible: boolean;
  move: Move;
  total: string;
}) {
  const { stage, list } = item;
  const { isOver, setNodeRef } = useDroppable({ id: stage, disabled: !admin });
  const query = urlFilters(raw, { status: stage, page: null, size: null, view: null });
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage, isError } = useInfiniteQuery({
    queryKey: ["workspace", workspace, "board", query, list.totalCount, list.rows.map((p) => p.id + ":" + p.version).join(",")],
    initialPageParam: 1,
    initialData: { pages: [list], pageParams: [1] },
    staleTime: Infinity,
    queryFn: async ({ pageParam, signal }) => {
      const params = new URLSearchParams(query);
      params.set("page", String(pageParam));
      const res = await fetch("/api/w/" + slug + "/board?" + params, { signal, cache: "no-store" });
      const result = await res.json();
      if (!res.ok || !result.ok) throw new Error("PO gagal dimuat");
      return projectListSchema.parse(result.data);
    },
    getNextPageParam: (last, pages) =>
      pages.reduce((notes, page) => notes + page.rows.length, 0) < last.totalCount && last.rows.length ? pages.length + 1 : undefined,
  });
  const projects = data?.pages.flatMap((page) => page.rows) ?? list.rows;
  return (
    <section
      ref={setNodeRef}
      className={cn(
        visible ? "grid" : "hidden md:grid",
        "min-w-0 content-start gap-3 rounded-xl border bg-muted/50 p-3 md:min-w-[268px]",
        isOver && "ring-2 ring-ring",
      )}
    >
      <TonedCard tone={stage} className="gap-1.5 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="tone-label text-sm font-semibold">{stageLabels[stage]}</h2>
          <span className="tone-chip numeric rounded-full px-2 py-0.5 text-[11px] font-semibold">{list.totalCount}</span>
        </div>
        <Money value={list.subtotal} className="text-xs font-semibold text-foreground" />
        <Meter tone={stage} value={ratioOf(list.subtotal, total)} label={"Porsi nilai " + stageLabels[stage]} />
      </TonedCard>
      {!projects.length && (
        <p className="rounded-lg border border-dashed bg-card/50 px-3 py-5 text-center text-xs text-muted-foreground">Belum ada PO</p>
      )}
      {projects.map((p) => (
        <BoardCard key={p.id} project={p} href={"/w/" + slug + "/projects/" + p.id + urlFilters(raw)} admin={admin} move={move} />
      ))}
      {isError && (
        <p role="alert" className="text-xs text-critical">
          Data gagal dimuat.
        </p>
      )}
      {hasNextPage && (
        <Button variant="outline" size="sm" className="h-9" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
          {isFetchingNextPage ? "Memuat…" : "Muat lagi"}
        </Button>
      )}
    </section>
  );
}

export function POBoard({
  columns,
  slug,
  workspace,
  raw,
  admin,
}: {
  columns: Column[];
  slug: string;
  workspace: string;
  raw: Search;
  admin: boolean;
}) {
  const online = useOnline();
  const enabled = admin && online;
  const [visible, setVisible] = useState<Stage>(columns.find((c) => c.list.totalCount > 0)?.stage ?? "berjalan");
  const [transition, setTransition] = useState<{ project: Project; target: Stage }>();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 7 } }), useSensor(KeyboardSensor));
  const total = String(columns.reduce((sum, column) => sum + BigInt(column.list.subtotal), 0n));

  function move(project: Project, target: Stage) {
    if (!enabled || project.status === target || stages.indexOf(target) > stages.indexOf(project.status) + 1) return;
    setTransition({ project, target });
  }
  function end({ active, over }: DragEndEvent) {
    const target = stages.find((stage) => stage === over?.id);
    const p = active.data.current?.project as Project | undefined;
    if (target && p) move(p, target);
  }
  return (
    <div className="min-w-0 space-y-3">
      <div aria-label="Status Kanban" className="grid grid-cols-2 gap-2 rounded-xl border bg-card p-2 md:hidden">
        {stages.map((stage) => (
          <Button
            key={stage}
            size="sm"
            variant={visible === stage ? "secondary" : "outline"}
            aria-pressed={visible === stage}
            className="h-9"
            onClick={() => setVisible(stage)}
          >
            {stageLabels[stage]}
          </Button>
        ))}
      </div>
      <DndContext id="ajm-po-board" sensors={sensors} onDragEnd={end}>
        <div className="grid min-w-0 gap-3 md:grid-cols-[repeat(4,minmax(268px,1fr))] md:overflow-x-auto md:pb-3">
          {columns.map((item) => (
            <BoardColumn
              key={item.stage}
              item={item}
              slug={slug}
              workspace={workspace}
              raw={raw}
              admin={enabled}
              visible={item.stage === visible}
              move={move}
              total={total}
            />
          ))}
        </div>
      </DndContext>
      {transition && <StageDialog slug={slug} project={transition.project} target={transition.target} close={() => setTransition(undefined)} />}
    </div>
  );
}
