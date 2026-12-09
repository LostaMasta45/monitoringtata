"use client";

import { WorkspaceLink as Link } from "@/components/workspace-link";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { flexRender, getCoreRowModel, useReactTable, type ColumnDef, type VisibilityState } from "@tanstack/react-table";
import { ArrowRight, Columns3, Pencil, Search as SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ArchivePO } from "@/components/project-mutations";
import { ReportDownload } from "@/components/report-download";
import { Alarm, EmptyPO, Money, StatusBadge } from "@/components/project-common";
import { Meter } from "@/components/metric-display";
import { DocIndicatorDots } from "@/components/progress-bars";
import { formatDate, kindLabels, sortLabels, sortOptions, stageLabels, stages, urlFilters, type Filters, type Project, type ProjectList, type Search } from "@/lib/domain";
import { cn } from "@/lib/utils";

export function ProjectControls({
  admin,
  base,
  raw,
  f,
  count,
}: {
  admin: boolean;
  base: string;
  raw: Search;
  f: Filters;
  count: number;
}) {
  const path = usePathname();
  const router = useRouter();
  const params = useSearchParams();
  const [draft, setDraft] = useState(f.q);
  const [committed, setCommitted] = useState(f.q);
  if (committed !== f.q) {
    setCommitted(f.q);
    setDraft(f.q);
  }
  useEffect(() => {
    if (draft.trim() === f.q) return;
    const timer = setTimeout(() => {
      const next = new URLSearchParams(params);
      const value = draft.trim();
      if (value) next.set("q", value);
      else next.delete("q");
      next.delete("page");
      stages.forEach((s) => next.delete("board_" + s));
      router.replace(path + (next.size ? "?" + next : ""));
    }, 250);
    return () => clearTimeout(timer);
  }, [draft, f.q, params, path, router]);

  const reset = {
    q: null,
    status: null,
    alarm: null,
    sort: null,
    page: null,
    archived: null,
    ...Object.fromEntries(stages.map((s) => ["board_" + s, null])),
  };
  function set(key: string, value: string) {
    router.push(
      path +
        urlFilters(raw, {
          [key]: value === "all" ? null : value,
          page: null,
          ...Object.fromEntries(stages.map((s) => ["board_" + s, null])),
        }),
    );
  }

  const quickPills = [
    { key: "all", label: "Semua", active: !f.status && !f.alarm, href: path + urlFilters(raw, { status: null, alarm: null, page: null }) },
    ...stages.map((s) => ({
      key: s,
      label: stageLabels[s],
      active: f.status === s,
      href: path + urlFilters(raw, { status: s, page: null }),
    })),
    {
      key: "alarm",
      label: "Alarm Aktif",
      active: f.alarm === "active" || f.alarm === "CRITICAL" || f.alarm === "WARNING",
      href: path + urlFilters(raw, { alarm: f.alarm ? null : "1", page: null }),
    },
  ];

  return (
    <Card className="card-surface grid min-w-0 gap-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2" role="navigation" aria-label="Filter cepat status">
        {quickPills.map((pill) => (
          <Link
            key={pill.key}
            href={pill.href}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center rounded-lg border px-3.5 text-xs font-medium transition-colors",
              pill.active
                ? pill.key === "alarm"
                  ? "border-critical/40 bg-critical-surface font-semibold text-critical"
                  : "border-primary/40 bg-primary-surface font-semibold text-primary"
                : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {pill.label}
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="preview-project-search grid w-full min-w-0 flex-1 basis-full grid-cols-2 gap-3 lg:basis-0 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <label className="col-span-2 grid min-w-0 gap-1 text-xs font-medium lg:col-span-1">
            Cari PO
            <span className="relative block">
              <SearchIcon aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" />
              <Input
                className="h-11 rounded-lg pl-9"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={100}
                placeholder="Nomor PO, deskripsi, PIC, atau plant"
              />
            </span>
          </label>
          <label className="grid gap-1 text-xs font-medium">
            Status
            <select className="field" value={f.status ?? "all"} onChange={(e) => set("status", e.target.value)}>
              <option value="all">Semua status</option>
              {stages.map((s) => (
                <option value={s} key={s}>
                  {stageLabels[s]}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-medium">
            Alarm
            <select
              className="field"
              value={f.alarm === "active" ? "1" : f.alarm?.toLowerCase() ?? "all"}
              onChange={(e) => set("alarm", e.target.value)}
            >
              <option value="all">Semua alarm</option>
              <option value="1">Alarm aktif</option>
              <option value="critical">Kritis</option>
              <option value="warning">Peringatan</option>
            </select>
          </label>
        </div>
        <Button variant="ghost" asChild className="min-h-11">
          <Link href={path + urlFilters(raw, reset)}>Reset filter</Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <div aria-label="Tampilan daftar" className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1">
          <Button variant={f.view === "table" ? "default" : "ghost"} size="sm" className="min-h-9 rounded-md" asChild>
            <Link aria-current={f.view === "table" ? "page" : undefined} href={path + urlFilters(raw, { view: null, page: null })}>
              Tabel
            </Link>
          </Button>
          <Button variant={f.view === "board" ? "default" : "ghost"} size="sm" className="min-h-9 rounded-md" asChild>
            <Link aria-current={f.view === "board" ? "page" : undefined} href={path + urlFilters(raw, { view: "board", page: null, archived: null })}>
              Kanban
            </Link>
          </Button>
          {admin && f.view === "table" && (
            <Button variant={f.archived ? "secondary" : "ghost"} size="sm" className="min-h-9 rounded-md" asChild>
              <Link href={path + urlFilters(raw, { archived: f.archived ? null : "1", page: null })}>
                {f.archived ? "Kembali ke PO aktif" : "Arsip"}
              </Link>
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex min-w-0 items-center gap-2 text-xs">
            <span className="text-muted-foreground">Urutkan</span>
            <select className="field h-10" value={f.sort} onChange={(e) => set("sort", e.target.value)}>
              {sortOptions.map((v) => (
                <option key={v} value={v}>
                  {sortLabels[v]}
                </option>
              ))}
            </select>
          </label>
          <ReportDownload base={base} raw={raw} disabled={count === 0} />
        </div>
      </div>
    </Card>
  );
}

const columnLabels: Record<string, string> = {
  po: "PO / plant",
  description: "Deskripsi / PIC",
  value: "Nilai PO",
  deadline: "Target / aktual BAP",
  alarm: "Alarm",
  status: "Status / progres",
  docs: "Dokumen",
  actions: "Aksi",
};

export function ProjectTable({
  list,
  base,
  raw,
  f,
  admin,
}: {
  list: ProjectList;
  base: string;
  raw: Search;
  f: Filters;
  admin: boolean;
}) {
  const [visibility, setVisibility] = useState<VisibilityState>({});
  const path = base + "/projects";
  const read = (id: string) => path + "/" + id + urlFilters(raw);
  const columns: ColumnDef<Project>[] = [
    {
      id: "po",
      header: columnLabels.po,
      enableHiding: false,
      cell: ({ row: { original: p } }) => (
        <>
          <Link className="block font-semibold text-foreground hover:text-primary hover:underline" href={read(p.id)}>
            {p.po_number}
          </Link>
          <span className="text-xs text-muted-foreground">{p.plant_name}</span>
        </>
      ),
    },
    {
      id: "description",
      header: columnLabels.description,
      cell: ({ row: { original: p } }) => (
        <>
          <div className="max-w-60 whitespace-normal break-words">{p.description}</div>
          <div className="text-xs text-muted-foreground">{p.pic || "—"}</div>
        </>
      ),
    },
    {
      id: "value",
      header: () => <div className="text-right">{columnLabels.value}</div>,
      cell: ({ row: { original: p } }) => (
        <div className="text-right font-semibold">
          <Money value={p.po_value} />
        </div>
      ),
    },
    {
      id: "deadline",
      header: columnLabels.deadline,
      cell: ({ row: { original: p } }) => (
        <>
          <div className="numeric">{formatDate(p.deadline_date)}</div>
          <div className="numeric text-xs text-muted-foreground">{formatDate(p.bap_date)}</div>
        </>
      ),
    },
    { id: "alarm", header: columnLabels.alarm, cell: ({ row: { original: p } }) => <Alarm project={p} /> },
    {
      id: "status",
      header: columnLabels.status,
      cell: ({ row: { original: p } }) => (
        <div className="grid min-w-28 gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <StatusBadge status={p.status} />
            <span className="numeric text-xs font-semibold text-foreground">{p.progress}%</span>
          </div>
          <Meter tone={p.status} value={p.progress} label={"Progres " + p.po_number} />
        </div>
      ),
    },
    {
      id: "docs",
      header: columnLabels.docs,
      cell: ({ row: { original: p } }) => (
        <div title={p.documents.map((kind) => kindLabels[kind]).join(", ") || "Belum diunggah"} className="grid gap-1">
          <DocIndicatorDots uploaded={p.documents} />
          <span className="numeric text-[11px] text-muted-foreground">{p.documents.length}/4 berkas</span>
        </div>
      ),
    },
    {
      id: "actions",
      header: "Aksi",
      enableHiding: false,
      cell: ({ row: { original: p } }) => (
        <div className="flex items-center gap-1">
          {admin && !p.archived_at && <Button asChild variant="outline" size="icon" className="size-10 rounded-lg"><Link href={path+"/"+p.id+"/edit"+urlFilters(raw)} aria-label={"Edit PO "+p.po_number} title="Edit PO"><Pencil aria-hidden="true" className="size-4" /></Link></Button>}
          {admin && <ArchivePO slug={base.split("/")[2]} project={p} back={path+urlFilters(raw)} compact />}
          <Button asChild variant="ghost" size="icon" className="size-10 rounded-lg">
            <Link href={read(p.id)} aria-label={"Lihat detail " + p.po_number}><ArrowRight aria-hidden="true" className="size-4" /></Link>
          </Button>
        </div>
      ),
    },
  ];
  // TanStack Table owns column visibility; SQL owns ordering, filters and pagination.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: list.rows,
    columns,
    state: { columnVisibility: visibility },
    onColumnVisibilityChange: setVisibility,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
  });
  const pages = Math.max(1, Math.ceil(list.totalCount / f.size));
  const reset = path + urlFilters(raw, { q: null, status: null, alarm: null, year: "all", plant: null, page: null, archived: null });

  if (!list.totalCount) {
    return (
      <EmptyPO
        filtered={Boolean(f.q || f.status || f.alarm || f.plant || (raw.year && raw.year !== "all") || f.archived)}
        href={reset}
        create={admin ? path + "/new" + urlFilters(raw) : undefined}
      />
    );
  }

  return (
    <section aria-label="Hasil daftar PO" className="preview-project-results grid min-w-0 gap-3">
      {/* Desktop Table */}
      <Card className="card-surface hidden min-w-0 gap-0 overflow-hidden py-0 md:flex">
        <div className="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-foreground">{f.archived ? "PO Diarsipkan" : "Daftar PO Aktif"}</span>
            <span className="text-muted-foreground">·</span>
            <span className="numeric text-muted-foreground">{list.totalCount} hasil</span>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="min-h-9">
                <Columns3 aria-hidden="true" className="size-4" />
                Kolom
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {table
                .getAllLeafColumns()
                .filter((column) => column.getCanHide())
                .map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    checked={column.getIsVisible()}
                    onCheckedChange={(checked) => column.toggleVisibility(checked)}
                  >
                    {columnLabels[column.id]}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="min-w-0 [&>[data-slot=table-container]]:max-h-[65vh] [&>[data-slot=table-container]]:overflow-auto">
          <Table className="preview-data-table min-w-[920px] text-[13px]">
            <TableHeader className="sticky top-0 z-10 bg-secondary">
              {table.getHeaderGroups().map((group) => (
                <TableRow key={group.id}>
                  {group.headers.map((header) => (
                    <TableHead className={cn("px-4",header.column.id==="actions"&&"sticky right-0 z-20 border-l bg-secondary")} key={header.id}>
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow key={row.original.id} className="transition-colors focus-within:bg-muted hover:bg-muted/50">
                  {row.getVisibleCells().map((cell) => (
                    <TableCell className={cn("px-4 py-3",cell.column.id==="actions"&&"sticky right-0 z-10 border-l bg-card")} key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Native Mobile Card List */}
      <ul className="grid gap-3 md:hidden">
        {list.rows.map((project) => (
          <li key={project.id}>
            <Card className="card-surface card-interactive gap-0 p-0">
              <Link href={read(project.id)} className="grid gap-2.5 rounded-xl p-4">
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block font-semibold text-foreground [overflow-wrap:anywhere]">{project.po_number}</span>
                    <span className="text-xs text-muted-foreground">
                      {project.plant_name}
                      {project.pic ? " · " + project.pic : ""}
                    </span>
                  </div>
                  <StatusBadge status={project.status} />
                </div>
                <p className="line-clamp-2 text-sm text-foreground/90 [overflow-wrap:anywhere]">{project.description}</p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Money value={project.po_value} className="text-base font-bold" />
                  <Alarm project={project} />
                </div>
                <div className="grid gap-1.5 rounded-lg bg-muted/60 p-2.5">
                  <div className="numeric flex justify-between gap-2 text-xs">
                    <span className="text-muted-foreground">Target BAP {formatDate(project.deadline_date)}</span>
                    <span className="font-semibold text-foreground">{project.progress}%</span>
                  </div>
                  <Meter tone={project.status} value={project.progress} label={"Progres " + project.po_number} />
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <DocIndicatorDots uploaded={project.documents} />
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                    Detail <ArrowRight aria-hidden="true" className="size-3.5" />
                  </span>
                </div>
              </Link>
              {admin && <div className="flex flex-wrap items-center gap-2 border-t p-3">
                {!project.archived_at && <Button variant="outline" asChild className="min-h-11"><Link href={path+"/"+project.id+"/edit"+urlFilters(raw)}><Pencil aria-hidden="true" className="size-4" />Edit PO</Link></Button>}
                <ArchivePO slug={base.split("/")[2]} project={project} back={path+urlFilters(raw)} />
                <ReportDownload base={base} projectId={project.id} compact />
              </div>}
            </Card>
          </li>
        ))}
      </ul>

      <Card className="card-surface gap-0 p-0">
        <footer className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="numeric text-sm text-muted-foreground">{list.totalCount} PO · Subtotal</span>
            <Money value={list.subtotal} className="text-base font-bold" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Per halaman</span>
            {[25, 50, 100].map((size) => (
              <Button key={size} asChild variant={size === f.size ? "secondary" : "ghost"} className="min-h-10 px-2.5">
                <Link href={path + urlFilters(raw, { size: String(size), page: null })}>{size}</Link>
              </Button>
            ))}
            {f.page > 1 && (
              <Button asChild variant="outline" className="min-h-10">
                <Link href={path + urlFilters(raw, { page: String(f.page - 1) })}>Sebelumnya</Link>
              </Button>
            )}
            <span className="numeric text-xs font-medium">
              Halaman {f.page} dari {pages}
            </span>
            {f.page < pages && (
              <Button asChild variant="outline" className="min-h-10">
                <Link href={path + urlFilters(raw, { page: String(f.page + 1) })}>Berikutnya</Link>
              </Button>
            )}
          </div>
        </footer>
      </Card>
    </section>
  );
}
