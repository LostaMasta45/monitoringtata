import { Plus, SlidersHorizontal, LayoutDashboard, Gauge, ChartColumn, ClipboardList, RotateCcw } from "lucide-react";
import { WorkspaceLink as Link } from "@/components/workspace-link";
import { Button } from "@/components/ui/button";
import { ScopeFilters } from "@/components/scope-filters";
import { getWorkspaceFilters } from "@/lib/project-queries";
import { readFilters, urlFilters, type Search } from "@/lib/domain";
import type { Member } from "@/lib/access";
import { PreviewScopeBar } from "@/components/admin-preview/scope-bar";

const sections = {
  overview: { Icon: LayoutDashboard, help: "Pantau kondisi proyek dan tentukan pekerjaan yang perlu ditindaklanjuti." },
  operations: { Icon: Gauge, help: "Dahulukan alarm kritis, lalu tinjau progres dan tenggat pekerjaan." },
  finance: { Icon: ChartColumn, help: "Lihat posisi nilai PO, antrean penagihan, dan realisasi pembayaran." },
  projects: { Icon: ClipboardList, help: "Cari, tinjau dokumen, dan kelola seluruh PO dalam satu tempat." },
} as const;

export async function WorkspacePageHeader({ m, title, description, raw, section, hideCreate }: {
  m: Member; title: string; description?: string; helperText?: string; raw: Search;
  section: keyof typeof sections; hideCreate?: boolean;
}) {
  const { plants, years } = await getWorkspaceFilters(m);
  const { Icon, help } = sections[section];
  const selection = readFilters(raw);
  const base = "/cobaadmin/" + m.workspace.slug;
  const filtered = Boolean(raw.plant || (raw.year && raw.year !== "all"));
  return (
    <section className="preview-page-heading" aria-label={title}>
      <div className="preview-heading-main">
        <div className="preview-heading-copy">
          <span className="preview-page-icon"><Icon aria-hidden="true" className="size-5" /></span>
          <div><h1>{title}</h1><p>{help}</p></div>
        </div>
        {m.admin && !hideCreate && <Button asChild className="min-h-10"><Link href={base + "/projects/new" + urlFilters(raw)}><Plus aria-hidden="true" className="size-4" />Tambah PO</Link></Button>}
      </div>
      <PreviewScopeBar summary={description ?? "Tahun dan plant"}>
        <span className="preview-scope-label"><SlidersHorizontal aria-hidden="true" className="size-4" />Cakupan data</span>
        <ScopeFilters plants={plants} years={years} selection={selection} />
        {filtered ? <Link className="preview-reset" href={base + "/" + section + urlFilters(raw, { year: "all", plant: null, page: null })}><RotateCcw aria-hidden="true" className="size-3.5" />Reset cakupan</Link> : description && <span className="preview-scope-description">{description}</span>}
      </PreviewScopeBar>
    </section>
  );
}
