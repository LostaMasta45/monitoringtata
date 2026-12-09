import type { Project, Search } from "@/lib/domain";
export type { Project, ProjectList, Plant, Stage, Role, DocumentKind, Search, Filters } from "@/lib/domain";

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

