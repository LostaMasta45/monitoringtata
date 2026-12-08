import "server-only";
import { z } from "zod";
import type { Member, PublicWorkspaceContext } from "@/lib/access";
import { currency, kind, plantSchema, projectListSchema, projectSchema, stage, uuid, type Filters } from "@/lib/domain";

export async function listProjects(m: Member, f: Filters, all = false) {
  const res = await m.db.rpc("project_list", {
    target: m.workspace.id, po_year: f.year, plant: f.plant, query: f.q, stage: f.status, alarm_filter: f.alarm,
    archived: m.admin && f.archived, sort_by: f.sort, page_number: f.page, page_size: f.size, full_scope: all,
  });
  if (res.error) throw new Error("Daftar PO tidak dapat dimuat.");
  return projectListSchema.parse(res.data);
}

export async function getPlants(m: Member) {
  const res = await m.db.from("plants").select("id,name,active").eq("workspace_id", m.workspace.id).order("name");
  if (res.error) throw new Error("Data plant tidak dapat dimuat.");
  return z.array(plantSchema).parse(res.data);
}

export const documentSchema = z.object({
  kind, original_name: z.string(), content_type: z.string(), uploaded_at: z.string(), size_bytes: z.number().int(),
});
export type Document = z.infer<typeof documentSchema>;
export const activitySchema = z.object({
  id: uuid, actor: z.string(), action: z.string(), reason: z.string().nullable(), created_at: z.string(),
  changes: z.record(z.string(), z.unknown()),
});
export type ActivityItem = z.infer<typeof activitySchema>;

export async function projectDetail(m: Member, id: string, activityPage: number) {
  const result = await m.db.rpc("project_detail", { target: m.workspace.id, project_id: id });
  if (result.error) throw new Error("Detail PO tidak dapat dimuat.");
  if (!result.data) return null;
  const project = projectSchema.parse(result.data);
  const [docs, activity] = await Promise.all([
    m.db.from("project_documents").select("kind,original_name,content_type,uploaded_at,size_bytes").eq("workspace_id", m.workspace.id).eq("project_id", id),
    m.db.rpc("project_activity", { target: m.workspace.id, project_id: id, page_number: activityPage }),
  ]);
  if (docs.error || activity.error) throw new Error("Dokumen atau aktivitas tidak dapat dimuat.");
  return { project, documents: z.array(documentSchema).parse(docs.data), activity: z.array(activitySchema).parse(activity.data) };
}

const measure = z.object({ count: z.number().int(), value: currency });
const dashboardSchema = z.object({
  total: measure,
  stages: z.array(measure.extend({ status: stage })),
  runningAverage: z.number().int().nullable(),
  critical: measure, warning: measure,
  plants: z.array(measure.extend({ id: uuid, name: z.string(), paid: currency })),
  months: z.array(z.object({ month: z.string(), invoiced: currency, paid: currency })),
  missingDates: z.number().int(),
  documents: z.array(z.object({ kind, uploaded: z.number().int() })),
});

export async function getDashboard(m: Member, f: Filters) {
  const result = await m.db.rpc("project_dashboard", { target: m.workspace.id, po_year: f.year, plant: f.plant });
  if (result.error) throw new Error("Ringkasan PO tidak dapat dimuat.");
  return dashboardSchema.parse(result.data);
}
export type Dashboard = z.infer<typeof dashboardSchema>;

export async function getAdminNavSummary(m: Member) {
  const result = await m.db.rpc("project_dashboard", { target: m.workspace.id, po_year: null, plant: null });
  if (result.error || !result.data) return { alarmCount: 0, criticalCount: 0, runningCount: 0, totalCount: 0 };
  const parsed = dashboardSchema.safeParse(result.data);
  if (!parsed.success) return { alarmCount: 0, criticalCount: 0, runningCount: 0, totalCount: 0 };
  const running = parsed.data.stages.find((s) => s.status === "berjalan")?.count ?? 0;
  return {
    alarmCount: parsed.data.critical.count + parsed.data.warning.count,
    criticalCount: parsed.data.critical.count,
    runningCount: running,
    totalCount: parsed.data.total.count,
  };
}
export type NavSummary = Awaited<ReturnType<typeof getAdminNavSummary>>;

// Public (no-login) read-only queries — strictly scoped to non-archived active POs
export async function getPublicPlants(ctx: PublicWorkspaceContext) {
  const res = await ctx.db.from("plants").select("id,name,active").eq("workspace_id", ctx.workspace.id).order("name");
  if (res.error) throw new Error("Data plant publik tidak dapat dimuat.");
  return z.array(plantSchema).parse(res.data);
}

export async function getPublicYears(ctx: PublicWorkspaceContext) {
  const res = await ctx.db.rpc("public_project_years", { target: ctx.workspace.id });
  if (res.error) throw new Error("Pilihan tahun publik tidak dapat dimuat.");
  return res.data ?? [];
}

export async function getPublicDashboard(ctx: PublicWorkspaceContext, f: Pick<Filters, "year" | "plant">) {
  const res = await ctx.db.rpc("public_project_dashboard", {
    target: ctx.workspace.id,
    po_year: f.year,
    plant: f.plant,
  });
  if (res.error || !res.data) throw new Error("Ringkasan progres publik tidak dapat dimuat.");
  return dashboardSchema.parse(res.data);
}

export async function listPublicProjects(ctx: PublicWorkspaceContext, f: Filters, all = false) {
  const res = await ctx.db.rpc("public_project_list", {
    target: ctx.workspace.id,
    po_year: f.year,
    plant: f.plant,
    query: f.q,
    stage: f.status,
    alarm_filter: f.alarm,
    sort_by: f.sort,
    page_number: f.page,
    page_size: f.size,
    full_scope: all,
  });
  if (res.error || !res.data) throw new Error("Daftar progres publik tidak dapat dimuat.");
  return projectListSchema.parse(res.data);
}

export async function getPublicProjectDetail(ctx: PublicWorkspaceContext, id: string, activityPage: number) {
  const result = await ctx.db.rpc("public_project_detail", { target: ctx.workspace.id, project_id: id });
  if (result.error) throw new Error("Detail progres PO tidak dapat dimuat.");
  if (!result.data) return null;
  const project = projectSchema.parse(result.data);
  const [docs, activity] = await Promise.all([
    ctx.db
      .from("project_documents")
      .select("kind,original_name,content_type,uploaded_at,size_bytes")
      .eq("workspace_id", ctx.workspace.id)
      .eq("project_id", id),
    ctx.db.rpc("public_project_activity", { target: ctx.workspace.id, project_id: id, page_number: activityPage }),
  ]);
  if (docs.error || activity.error) throw new Error("Dokumen atau riwayat progres tidak dapat dimuat.");
  return {
    project,
    documents: z.array(documentSchema).parse(docs.data),
    activity: z.array(activitySchema).parse(activity.data),
  };
}
