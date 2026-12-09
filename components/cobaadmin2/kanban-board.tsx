"use client";

import { WorkspaceLink as Link } from "@/components/workspace-link";
import { useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, MoreHorizontal, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StageDialog } from "@/components/project-mutations";
import {
  formatDate,
  rupiah,
  stageLabels,
  stages,
  urlFilters,
  type Project,
  type ProjectList,
  type Search,
  type Stage,
} from "@/lib/domain-display";
import { fullRupiah, projectStatusMeta } from "./format";
import { cn } from "@/lib/utils";

type Column = { stage: Stage; list: ProjectList };

const COLUMN_META: Record<Stage, { title: string; dot: string }> = {
  berjalan: { title: "Pengerjaan Lapangan", dot: "var(--v2-accent)" },
  bap: { title: "Verifikasi BAP", dot: "var(--v2-warn)" },
  invoicing: { title: "Invoicing & Tagihan", dot: "var(--v2-info)" },
  terbayar: { title: "Selesai & Terbayar", dot: "var(--v2-success)" },
};

function V2KanbanCard({
  project: p,
  base,
  qStr,
  admin,
  onMove,
}: {
  project: Project;
  base: string;
  qStr: string;
  admin: boolean;
  onMove: (project: Project, target: Stage) => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } = useDraggable({
    id: p.id,
    data: { project: p },
    disabled: !admin,
  });

  const st = projectStatusMeta(p);
  const index = stages.indexOf(p.status);
  const actions = stages.slice(0, index + 2).filter((s) => s !== p.status);
  const detailHref = `${base}/projects/${p.id}${qStr}`;

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        backgroundColor: "var(--v2-surface)",
        boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
      }}
      className={cn(
        "rounded-[18px] p-4 transition-shadow hover:shadow-md",
        isDragging && "z-30 ring-2 ring-[var(--v2-accent)]",
      )}
    >
      {/* Top row: Plant pill + tag / menu */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span
          className="inline-flex max-w-[132px] items-center truncate whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
          style={{
            backgroundColor: "var(--v2-accent-soft)",
            color: "var(--v2-accent-soft-txt)",
          }}
        >
          {p.plant_name}
        </span>

        <div className="flex items-center gap-1">
          {p.alarm === "CRITICAL" || p.alarm === "WARNING" || p.status === "terbayar" ? (
            <span
              className="shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold"
              style={{ backgroundColor: st.bgColor, color: st.textColor }}
            >
              {p.status === "terbayar" ? "Lunas" : st.label}
            </span>
          ) : null}

          {admin && (
            <>
              <button
                type="button"
                ref={setActivatorNodeRef}
                {...listeners}
                {...attributes}
                aria-label={`Seret ${p.po_number}`}
                className="hidden size-6 place-items-center rounded-full hover:bg-[var(--v2-tile)] lg:grid"
                style={{ color: "var(--v2-ink4)" }}
              >
                <GripVertical className="size-3.5" />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Ubah tahap ${p.po_number}`}
                    className="grid size-6 place-items-center rounded-full hover:bg-[var(--v2-tile)]"
                    style={{ color: "var(--v2-ink4)" }}
                  >
                    <MoreHorizontal className="size-3.5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-xl">
                  {actions.map((s) => (
                    <DropdownMenuItem key={s} onClick={() => onMove(p, s)}>
                      Pindah ke {stageLabels[s]}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuItem asChild>
                    <Link href={`${base}/projects/${p.id}/edit${qStr}`}>Edit PO</Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>
      </div>

      {/* PO Number & Description */}
      <Link href={detailHref} className="block group">
        <p className="text-[11px] font-medium" style={{ color: "var(--v2-ink3)" }}>
          {p.po_number}
        </p>
        <p
          className="mt-0.5 line-clamp-2 text-[13px] leading-snug font-semibold group-hover:underline"
          style={{ color: "var(--v2-ink)" }}
        >
          {p.description}
        </p>
      </Link>

      {/* Progress Bar */}
      <div className="mt-3.5 flex items-center gap-2.5">
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full"
          style={{ backgroundColor: "var(--v2-tile-deep)" }}
        >
          <div
            className="h-full rounded-full"
            style={{ width: `${p.progress}%`, backgroundColor: st.barColor }}
          />
        </div>
        <span className="v2-num text-[11px] font-semibold" style={{ color: "var(--v2-ink2)" }}>
          {p.progress}%
        </span>
      </div>

      {/* Footer: Value + Deadline */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <span
          className="v2-money v2-num text-[13px] font-bold"
          style={{ color: "var(--v2-ink)" }}
          title={rupiah(p.po_value)}
        >
          {fullRupiah(p.po_value)}
        </span>
        <span
          className="v2-num whitespace-nowrap text-[11px]"
          style={{
            color: st.isDangerDate ? "var(--v2-danger-txt)" : "var(--v2-ink3)",
            fontWeight: st.isDangerDate ? 600 : 400,
          }}
        >
          {st.deadlineText ?? formatDate(p.status === "terbayar" ? p.paid_date ?? p.deadline_date : p.deadline_date)}
        </span>
      </div>
    </div>
  );
}

function V2KanbanColumn({
  column,
  base,
  qStr,
  admin,
  onMove,
}: {
  column: Column;
  base: string;
  qStr: string;
  admin: boolean;
  onMove: (project: Project, target: Stage) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.stage });
  const meta = COLUMN_META[column.stage];

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-h-[540px] flex-col rounded-[22px] p-3.5 transition-colors",
        isOver && "ring-2 ring-[var(--v2-accent)]",
      )}
      style={{ backgroundColor: "var(--v2-kanban-col)" }}
    >
      {/* Column Header */}
      <div className="mb-3 flex items-start justify-between gap-2 px-1">
        <div>
          <div className="flex items-center gap-2">
            <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: meta.dot }} />
            <h2 className="text-[13.5px] font-semibold" style={{ color: "var(--v2-ink)" }}>
              {meta.title}
            </h2>
          </div>
          <p className="v2-money v2-num mt-0.5 pl-4 text-[11.5px] font-medium" style={{ color: "var(--v2-ink3)" }}>
            {fullRupiah(column.list.subtotal)}
          </p>
        </div>

        <span
          className="v2-num shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          style={{ backgroundColor: "var(--v2-surface)", color: "var(--v2-ink2)" }}
        >
          {column.list.totalCount} PO
        </span>
      </div>

      {/* Cards */}
      <div className="flex flex-1 flex-col gap-3">
        {column.list.rows.map((project) => (
          <V2KanbanCard
            key={project.id}
            project={project}
            base={base}
            qStr={qStr}
            admin={admin}
            onMove={onMove}
          />
        ))}
        {column.list.rows.length === 0 && (
          <div
            className="rounded-[16px] py-8 text-center text-xs"
            style={{ backgroundColor: "var(--v2-surface)", color: "var(--v2-ink3)" }}
          >
            Belum ada PO di tahap ini
          </div>
        )}
      </div>

      {/* Bottom Add Button */}
      {admin && (
        <Link
          href={`${base}/projects/new${qStr}`}
          className="mt-3 flex h-10 items-center justify-center gap-1.5 rounded-[14px] text-xs font-medium transition-colors hover:opacity-90"
          style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink3)" }}
        >
          <Plus className="size-3.5" />
          Tambah PO
        </Link>
      )}
    </div>
  );
}

export function V2KanbanBoard({
  columns,
  slug,
  base,
  raw,
  admin,
}: {
  columns: Column[];
  slug: string;
  base: string;
  raw: Search;
  admin: boolean;
}) {
  const [pendingMove, setPendingMove] = useState<{ project: Project; target: Stage } | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );
  const qStr = urlFilters(raw);

  function handleDragEnd(event: DragEndEvent) {
    const project = event.active.data.current?.project as Project | undefined;
    const target = event.over?.id as Stage | undefined;
    if (!project || !target || project.status === target) return;
    setPendingMove({ project, target });
  }

  return (
    <>
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {columns.map((col) => (
            <V2KanbanColumn
              key={col.stage}
              column={col}
              base={base}
              qStr={qStr}
              admin={admin}
              onMove={(project, target) => setPendingMove({ project, target })}
            />
          ))}
        </div>
      </DndContext>

      {pendingMove && (
        <StageDialog
          slug={slug}
          project={pendingMove.project}
          target={pendingMove.target}
          close={() => setPendingMove(null)}
        />
      )}
    </>
  );
}
