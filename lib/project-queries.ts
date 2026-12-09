import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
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

export const getPlants = cache(async (m: Member) => {
  const res = await m.db.from("plants").select("id,name,active").eq("workspace_id", m.workspace.id).order("name");
  if (res.error) throw new Error("Data plant tidak dapat dimuat.");
  return z.array(plantSchema).parse(res.data);
});

export const getWorkspaceFilters = cache(async (m: Member) => {
  const [plants, years] = await Promise.all([
    getPlants(m), m.db.rpc("project_years", { target: m.workspace.id }),
  ]);
  if (years.error) throw new Error("Pilihan tahun tidak dapat dimuat.");
  return { plants, years: years.data ?? [] };
});

export const getProfile = cache(async (m: Member) => {
  const result = await m.db.from("profiles").select("display_name").eq("id", m.user.id).maybeSingle();
  return result.data;
});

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

const dashboardForScope = cache(async (m: Member, year: number | null, plant: string | null) => {
  const result = await m.db.rpc("project_dashboard", { target: m.workspace.id, po_year: year, plant });
  if (result.error) throw new Error("Ringkasan PO tidak dapat dimuat.");
  return dashboardSchema.parse(result.data);
});
export async function getDashboard(m: Member, f: Filters) {
  return dashboardForScope(m, f.year, f.plant);
}
export type Dashboard = z.infer<typeof dashboardSchema>;

export async function getAdminNavSummary(m: Member) {
  const data = await dashboardForScope(m, null, null).catch(() => null);
  if (!data) return null;
  const running = data.stages.find((s) => s.status === "berjalan")?.count ?? 0;
  return {
    alarmCount: data.critical.count + data.warning.count,
    criticalCount: data.critical.count,
    runningCount: running,
    totalCount: data.total.count,
  };
}
export type NavSummary = Awaited<ReturnType<typeof getAdminNavSummary>>;

// Public (no-login) read-only queries — strictly scoped to non-archived active POs
// publicWorkspace() still checks access on EVERY request. Only public DTOs enter
// this cache; revision and disclosure flags partition it after every data/policy
// change. Private/admin reads above remain request-scoped only.
function publicRead<T>(ctx: PublicWorkspaceContext, name: string, scope: string[], read: () => Promise<T>) {
  return unstable_cache(read, [
    "ajm-public-v1", process.env.NEXT_PUBLIC_SUPABASE_URL ?? "unconfigured", name, ctx.workspace.id, String(ctx.workspace.revision),
    String(ctx.workspace.public_show_finance), String(ctx.workspace.public_show_documents), ...scope,
  ], { revalidate: 30 })();
}

export async function getPublicPlants(ctx: PublicWorkspaceContext) {
  return publicRead(ctx, "plants", [], async () => {
  const res = await ctx.db.from("plants").select("id,name,active").eq("workspace_id", ctx.workspace.id).order("name");
  if (res.error) throw new Error("Data plant publik tidak dapat dimuat.");
  return z.array(plantSchema).parse(res.data);
  });
}

export async function getPublicYears(ctx: PublicWorkspaceContext) {
  return publicRead(ctx, "years", [], async () => {
  const res = await ctx.db.rpc("public_project_years", { target: ctx.workspace.id });
  if (res.error) throw new Error("Pilihan tahun publik tidak dapat dimuat.");
  return res.data ?? [];
  });
}

export async function getPublicDashboard(ctx: PublicWorkspaceContext, f: Pick<Filters, "year" | "plant">) {
  return publicRead(ctx, "dashboard", [String(f.year), String(f.plant)], async () => {
  const res = await ctx.db.rpc("public_project_dashboard", {
    target: ctx.workspace.id,
    po_year: f.year,
    plant: f.plant,
  });
  if (res.error || !res.data) throw new Error("Ringkasan progres publik tidak dapat dimuat.");
  return dashboardSchema.parse(res.data);
  });
}

export async function listPublicProjects(ctx: PublicWorkspaceContext, f: Filters, all = false) {
  const read = async () => {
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
  };
  // Searches, deep pagination and full exports must not fill shared cache space.
  if (f.q || f.page !== 1 || all) return read();
  return publicRead(ctx, "list", [JSON.stringify([
    f.year, f.plant, f.status, f.alarm, f.sort, f.size,
  ])], read);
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
