import { alarmLabel, formatDate, kindLabels, rupiah, stageLabels, stages, type Project } from "./domain";

export function reportSummary(projects: Project[], subtotal: string) {
  return [
    { label: "Total nilai PO", value: rupiah(subtotal), detail: projects.length + " PO dalam laporan", color: "#17263D" },
    ...stages.filter((stage) => stage !== "bap").map((stage) => {
      const rows = projects.filter((p) => stage === "invoicing" ? p.status === "bap" || p.status === "invoicing" : p.status === stage);
      return {
        label: stage === "invoicing" ? "BAP & invoicing" : stageLabels[stage],
        value: rupiah(rows.reduce((sum, p) => sum + BigInt(p.po_value), 0n)),
        detail: rows.length + " PO", color: stage === "berjalan" ? "#1D4ED8" : stage === "terbayar" ? "#047857" : "#6D28D9",
      };
    }),
  ];
}

export const reportColumns = ["PO / Plant", "Pekerjaan / PIC / Catatan", "Nilai PO", "Jadwal & realisasi", "Status / Alarm", "Progres / Dokumen"];

export function reportCells(p: Project, today: string, plants: Map<string, string>): string[] {
  const dates = [
    "Terbit: " + formatDate(p.po_date), "Target: " + formatDate(p.deadline_date),
    ...(p.bap_date ? ["BAP: " + formatDate(p.bap_date)] : []),
    ...(p.invoice_date ? ["Invoice: " + formatDate(p.invoice_date)] : []),
    ...(p.paid_date ? ["Bayar: " + formatDate(p.paid_date)] : []),
  ];
  return [
    p.po_number + "\n" + (plants.get(p.plant_id) ?? p.plant_name),
    p.description + (p.pic ? "\nPIC: " + p.pic : "") + (p.notes ? "\nCatatan: " + p.notes : ""),
    rupiah(p.po_value), dates.join("\n"), stageLabels[p.status] + "\n" + alarmLabel(p, today),
    p.progress + "% lapangan\n" + p.documents.length + "/4 dokumen" + (p.documents.length ? "\n" + p.documents.map((kind) => kindLabels[kind]).join(", ") : ""),
  ];
}

export function reportText(value: string) {
  return value.normalize("NFC").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[\u2013\u2014]/g, "-").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
    .replace(/≤/g, "<=").replace(/≥/g, ">=").replace(/…/g, "...");
}
