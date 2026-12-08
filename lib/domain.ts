import { z } from "zod";

export const stages = ["berjalan", "bap", "invoicing", "terbayar"] as const;
export const stageLabels = { berjalan: "Berjalan", bap: "BAP", invoicing: "Invoicing", terbayar: "Terbayar" };
export const kinds = ["po", "bap", "invoice", "faktur"] as const;
export const kindLabels = { po: "PO", bap: "BAP", invoice: "Invoice", faktur: "Faktur Pajak" };
export const sortOptions = ["alarm", "po_date_desc", "po_date_asc", "value_desc", "value_asc"] as const;
export const sortLabels = {
  alarm: "Prioritas alarm", po_date_desc: "PO terbaru", po_date_asc: "PO terlama",
  value_desc: "Nilai tertinggi", value_asc: "Nilai terendah",
};
export const alarmLevels = ["CRITICAL", "WARNING", "COMPLETED_LATE", "UNKNOWN", "SAFE"] as const;
export const stage = z.enum(stages);
export const kind = z.enum(kinds);
export const role = z.enum(["admin", "viewer"]);
export const uuid = z.uuid();
export const version = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
export const isoDate = z.iso.date({error:"Masukkan tanggal yang valid."}).refine((v) => v.slice(0, 4) >= "0001" && v.slice(0, 4) < "9999", "Tanggal tidak valid");
export const currency = z.string().regex(/^(0|[1-9][0-9]*)$/);
export const progress = z.number().int().min(0).max(100);
export const slugSchema = z.string().max(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

export const projectSchema = z.object({
  id: uuid, workspace_id: uuid, legacy_id: z.string().nullable(), po_number: z.string(),
  plant_id: uuid, plant_name: z.string(), description: z.string(), po_value: currency,
  pic: z.string().nullable(), po_date: isoDate, deadline_date: isoDate, status: stage,
  progress, bap_date: isoDate.nullable(), invoice_date: isoDate.nullable(), paid_date: isoDate.nullable(),
  notes: z.string().nullable(), version, archived_at: z.string().nullable(), updated_at: z.string(),
  alarm: z.enum(alarmLevels), documents: z.array(kind),
});
export const projectListSchema = z.object({
  rows: z.array(projectSchema), totalCount: z.number().int().nonnegative(), subtotal: currency,
});
export const plantSchema = z.object({ id: uuid, name: z.string(), active: z.boolean() });
export type Project = z.infer<typeof projectSchema>;
export type ProjectList = z.infer<typeof projectListSchema>;
export type Plant = z.infer<typeof plantSchema>;
export type Stage = z.infer<typeof stage>;
export type Role = z.infer<typeof role>;
export type DocumentKind = z.infer<typeof kind>;
export type Search = Record<string, string | string[] | undefined>;

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: string; message: string; fieldErrors?: Record<string, string[]>; requestId: string } };

const dateWib = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit",
});
const humanDate = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" });
const rupiahInteger = new Intl.NumberFormat("id-ID");
export const todayWib = (now = new Date()) => dateWib.format(now);
export const formatDate = (value: string | null) => value ? humanDate.format(new Date(value)) : "—";
export const rupiah = (value: string | bigint) => "Rp " + rupiahInteger.format(BigInt(value));

function scalar(value: Search[string]) {
  return typeof value === "string" ? value : undefined;
}

export function readFilters(raw: Search) {
  const year = scalar(raw.year);
  const alarm = scalar(raw.alarm);
  const size = scalar(raw.size);
  const page = Number(scalar(raw.page));
  return {
    year: year === "all" ? null : year && /^[0-9]{1,4}$/.test(year) && Number(year) > 0 && Number(year) < 9999 ? Number(year) : Number(todayWib().slice(0, 4)),
    plant: uuid.safeParse(scalar(raw.plant)).data ?? null,
    q: (scalar(raw.q) ?? "").trim().slice(0, 100),
    status: stage.safeParse(scalar(raw.status)).data ?? null,
    alarm: alarm === "critical" ? "CRITICAL" : alarm === "warning" ? "WARNING" : alarm === "1" ? "active" : null,
    archived: scalar(raw.archived) === "1",
    sort: z.enum(sortOptions).safeParse(scalar(raw.sort)).data ?? "alarm",
    page: Number.isSafeInteger(page) && page > 0 ? Math.min(page, 1000000) : 1,
    size: size === "50" ? 50 : size === "100" ? 100 : 25,
    view: scalar(raw.view) === "board" ? "board" : "table",
  } as const;
}
export type Filters = ReturnType<typeof readFilters>;

export function urlFilters(raw: Search, patch: Record<string, string | null> = {}) {
  const values = new URLSearchParams();
  for (const key of ["year", "plant", "q", "status", "alarm", "view", "page", "size", "sort", "archived"]) {
    const value = scalar(raw[key]);
    if (value) values.set(key, value);
  }
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) values.delete(key);
    else values.set(key, value);
  }
  const query = values.toString();
  return query ? "?" + query : "";
}

export function dayDelta(a: string, b: string) {
  return Math.round((Date.parse(a) - Date.parse(b)) / 86_400_000);
}

export function alarmFor(p: { status: Stage; po_date: string | null; deadline_date: string | null; bap_date?: string | null }, today: string) {
  if (!p.po_date || !p.deadline_date || !isoDate.safeParse(p.po_date).success || !isoDate.safeParse(p.deadline_date).success || p.deadline_date < p.po_date) return "UNKNOWN";
  if (p.status !== "berjalan") {
    if (!p.bap_date || !isoDate.safeParse(p.bap_date).success) return "UNKNOWN";
    return p.bap_date > p.deadline_date ? "COMPLETED_LATE" : "SAFE";
  }
  const remaining = dayDelta(p.deadline_date, today);
  if (remaining < 0) return "CRITICAL";
  return remaining <= 7 || dayDelta(p.deadline_date, p.po_date) <= 7 ? "WARNING" : "SAFE";
}

export function alarmLabel(p: Project, today = todayWib()) {
  const days = dayDelta(p.deadline_date, today);
  switch (p.alarm) {
    case "CRITICAL": return "Terlambat " + Math.abs(days) + " hari";
    case "WARNING": return days === 0 ? "Deadline hari ini" : days <= 7 ? "H-" + days : "Durasi PO singkat";
    case "COMPLETED_LATE": return "BAP terlambat";
    case "UNKNOWN": return "Jadwal belum lengkap";
    case "SAFE": return p.status === "berjalan" ? "Aman" : "BAP tepat waktu";
  }
}

const milestoneFields = {
  status: stage, progress, bapDate: isoDate.nullable(), invoiceDate: isoDate.nullable(), paidDate: isoDate.nullable(),
  confirmed: z.boolean(), reason: z.string().trim().max(500).optional(),
};
const milestoneBase = z.object(milestoneFields);

function checkMilestones(value: z.infer<typeof milestoneBase>, ctx: z.RefinementCtx, earliest?: string) {
  const index = stages.indexOf(value.status);
  if (index > 0 && value.progress !== 100) ctx.addIssue({ code: "custom", path: ["progress"], message: "Progres harus 100%." });
  const fields = ["bapDate", "invoiceDate", "paidDate"] as const;
  let last = earliest;
  fields.forEach((key, i) => {
    const date = value[key];
    if (i < index && !date) ctx.addIssue({ code: "custom", path: [key], message: "Tanggal aktual wajib diisi." });
    if (i >= index && date) ctx.addIssue({ code: "custom", path: [key], message: "Kosongkan tanggal untuk tahap berikutnya." });
    if (date && ((last && date < last) || date > todayWib())) {
      ctx.addIssue({ code: "custom", path: [key], message: "Urutkan tanggal aktual dan gunakan tanggal hingga hari ini." });
    }
    if (date) last = date;
  });
}

export const projectInput = milestoneBase.extend({
  poNumber: z.string().trim().min(1, "Nomor PO wajib diisi.").max(100),
  plantId: z.uuid({error:"Pilih plant terlebih dahulu."}),
  description: z.string().trim().min(1, "Deskripsi wajib diisi.").max(500),
  poValue: z.string().regex(/^[1-9][0-9]{0,15}$/, "Masukkan rupiah bulat lebih dari nol.")
    .refine((v) => /^\d+$/.test(v) && BigInt(v) <= 9000000000000000n, "Nilai PO melampaui batas."),
  pic: z.string().trim().max(150).nullable(),
  poDate: isoDate,
  deadlineDate: isoDate,
  notes: z.string().trim().max(4000).nullable(),
}).superRefine((v, ctx) => {
  if (v.deadlineDate < v.poDate) ctx.addIssue({ code: "custom", path: ["deadlineDate"], message: "Target BAP minimal sama dengan tanggal PO." });
  checkMilestones(v, ctx, v.poDate);
});
export const stageInput = milestoneBase.superRefine((v, ctx) => checkMilestones(v, ctx));
export type ProjectInput = z.infer<typeof projectInput>;
export type StageInput = z.infer<typeof stageInput>;

export function safeNext(value: unknown, fallback = "/") {
  return typeof value === "string" && /^\/w\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9-]+)*(?:\?[^\\\s]*)?$/.test(value) ? value : fallback;
}
