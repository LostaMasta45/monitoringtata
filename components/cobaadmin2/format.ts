import { dayDelta, rupiah, stageLabels, todayWib, type Project, type Stage } from "@/lib/domain-display";
import type { Dashboard } from "@/lib/project-queries";

export function compactRupiah(value: string | bigint | number): string {
  const num = typeof value === "bigint" ? Number(value) : Number(value || 0);
  if (!Number.isFinite(num) || num === 0) return "Rp 0";
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";
  const fmt = (n: number, digits = 2) =>
    new Intl.NumberFormat("id-ID", {
      minimumFractionDigits: n % 1 === 0 ? 0 : digits === 1 ? 1 : 0,
      maximumFractionDigits: digits,
    }).format(n);

  if (abs >= 1_000_000_000_000) return `${sign}Rp ${fmt(abs / 1_000_000_000_000, 2)} T`;
  if (abs >= 1_000_000_000) return `${sign}Rp ${fmt(abs / 1_000_000_000, 2)} M`;
  if (abs >= 1_000_000) return `${sign}Rp ${fmt(abs / 1_000_000, abs >= 100_000_000 ? 0 : 1)} Jt`;
  if (abs >= 1_000) return `${sign}Rp ${fmt(abs / 1_000, 0)} Rb`;
  return rupiah(BigInt(Math.round(num)));
}

export function formatPct(part: string | number | bigint, total: string | number | bigint, decimals = 1): string {
  const p = Number(part || 0);
  const t = Number(total || 0);
  if (!t || !Number.isFinite(p) || !Number.isFinite(t)) return "0%";
  const pct = Math.max(0, Math.min(100, (p / t) * 100));
  return `${new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: pct % 1 === 0 ? 0 : decimals,
    maximumFractionDigits: decimals,
  }).format(pct)}%`;
}

export function ratioNumber(part: string | number | bigint, total: string | number | bigint): number {
  const p = Number(part || 0);
  const t = Number(total || 0);
  if (!t || !Number.isFinite(p) || !Number.isFinite(t)) return 0;
  return Math.max(0, Math.min(100, (p / t) * 100));
}

export function greetingWib(): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Jakarta",
      hour: "numeric",
      hour12: false,
    }).format(new Date()),
  );
  if (hour >= 4 && hour < 11) return "Selamat pagi";
  if (hour >= 11 && hour < 15) return "Selamat siang";
  if (hour >= 15 && hour < 18) return "Selamat sore";
  return "Selamat malam";
}

export function firstName(name: string): string {
  const clean = name.trim();
  if (!clean) return "Admin";
  const first = clean.split(/[\s._-]+/)[0] || clean;
  return first.charAt(0).toUpperCase() + first.slice(1);
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/[\s._-]+/).filter(Boolean);
  if (parts.length === 0) return "AP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function plantTag(plantName: string, fallbackIndex = 0): string {
  const match = plantName.match(/(?:plant|p)\s*([0-9]+)/i);
  if (match) return `P${match[1]}`;
  const words = plantName.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `P${fallbackIndex + 1}`;
}

export function stageMeasure(data: Dashboard, stage: Stage) {
  return data.stages.find((s) => s.status === stage) ?? { count: 0, value: "0", status: stage };
}

export function projectStatusMeta(p: Project, today = todayWib()) {
  if (p.alarm === "CRITICAL") {
    const days = Math.abs(dayDelta(p.deadline_date, today));
    return {
      label: "Terlambat",
      dotColor: "var(--v2-danger)",
      textColor: "var(--v2-danger-txt)",
      bgColor: "var(--v2-danger-bg)",
      barColor: "var(--v2-danger)",
      deadlineText: `Lewat ${days}h`,
      isDangerDate: true,
    };
  }
  if (p.alarm === "WARNING") {
    const days = dayDelta(p.deadline_date, today);
    return {
      label: "Perhatian",
      dotColor: "var(--v2-warn)",
      textColor: "var(--v2-warn-txt)",
      bgColor: "var(--v2-warn-bg)",
      barColor: "var(--v2-warn)",
      deadlineText: days === 0 ? "Hari ini" : days > 0 ? `H-${days}` : "Cek target",
      isDangerDate: false,
    };
  }
  if (p.status === "terbayar") {
    return {
      label: "Terbayar",
      dotColor: "var(--v2-success)",
      textColor: "var(--v2-success-txt)",
      bgColor: "var(--v2-success-bg)",
      barColor: "var(--v2-success)",
      deadlineText: null,
      isDangerDate: false,
    };
  }
  if (p.status === "invoicing") {
    return {
      label: "Invoicing",
      dotColor: "var(--v2-info)",
      textColor: "var(--v2-info-txt)",
      bgColor: "var(--v2-info-bg)",
      barColor: "var(--v2-info)",
      deadlineText: null,
      isDangerDate: false,
    };
  }
  if (p.status === "bap") {
    return {
      label: "BAP",
      dotColor: "var(--v2-warn)",
      textColor: "var(--v2-warn-txt)",
      bgColor: "var(--v2-warn-bg)",
      barColor: "var(--v2-warn)",
      deadlineText: null,
      isDangerDate: false,
    };
  }
  return {
    label: stageLabels[p.status] ?? "Berjalan",
    dotColor: "var(--v2-accent)",
    textColor: "var(--v2-accent)",
    bgColor: "var(--v2-accent-soft)",
    barColor: "var(--v2-accent)",
    deadlineText: null,
    isDangerDate: false,
  };
}
