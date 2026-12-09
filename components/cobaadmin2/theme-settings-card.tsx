"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";

type AccentKey = "teal" | "coral" | "blue";

const ACCENTS: { key: AccentKey; name: string; swatch: string }[] = [
  { key: "teal", name: "Calm Teal", swatch: "#0F766E" },
  { key: "coral", name: "Warm Coral", swatch: "#EA580C" },
  { key: "blue", name: "Steel Blue", swatch: "#1D4ED8" },
];

export function V2ThemeSettingsCard() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [accent, setAccent] = useState<AccentKey>("teal");

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem("ajm-v2-accent") as AccentKey | null;
      if (saved && ["teal", "coral", "blue"].includes(saved)) {
        setAccent(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  function applyAccent(next: AccentKey) {
    setAccent(next);
    try {
      localStorage.setItem("ajm-v2-accent", next);
      const root = document.querySelector('[data-admin-preview="calm-teal"]');
      if (root) root.setAttribute("data-v2-accent", next);
      const label = ACCENTS.find((a) => a.key === next)?.name ?? next;
      toast.success(`Palet aksen diubah ke ${label}`);
    } catch {
      // ignore
    }
  }

  const isDark = mounted && resolvedTheme === "dark";
  const activeName = ACCENTS.find((a) => a.key === accent)?.name ?? "Calm Teal";

  return (
    <section className="v2-card p-5 sm:p-6">
      <h2 className="text-[16px] font-semibold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
        Tampilan &amp; Tema Warna
      </h2>
      <p className="mt-0.5 text-xs" style={{ color: "var(--v2-ink3)" }}>
        Tema aktif saat ini: {activeName} (V2)
      </p>

      {/* Light / Dark Segmented Pill */}
      <div
        className="mt-4 grid grid-cols-2 rounded-full p-1"
        style={{ backgroundColor: "var(--v2-tile)" }}
      >
        <button
          type="button"
          onClick={() => setTheme("light")}
          className="h-8 rounded-full text-xs transition-all"
          style={
            !isDark
              ? {
                  backgroundColor: "var(--v2-surface)",
                  color: "var(--v2-ink)",
                  fontWeight: 600,
                  boxShadow: "0 1px 4px rgba(15, 23, 42, 0.08)",
                }
              : { color: "var(--v2-ink3)", fontWeight: 500 }
          }
        >
          Mode Terang
        </button>
        <button
          type="button"
          onClick={() => setTheme("dark")}
          className="h-8 rounded-full text-xs transition-all"
          style={
            isDark
              ? {
                  backgroundColor: "var(--v2-surface)",
                  color: "var(--v2-ink)",
                  fontWeight: 600,
                  boxShadow: "0 1px 4px rgba(0, 0, 0, 0.3)",
                }
              : { color: "var(--v2-ink3)", fontWeight: 500 }
          }
        >
          Mode Gelap
        </button>
      </div>

      {/* Palette Selector */}
      <p className="mt-5 mb-2.5 text-xs font-medium" style={{ color: "var(--v2-ink2)" }}>
        Palet Aksen Dashboard
      </p>
      <div className="grid grid-cols-3 gap-2.5">
        {ACCENTS.map((item) => {
          const selected = accent === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => applyAccent(item.key)}
              className="flex flex-col items-start gap-2.5 rounded-[14px] p-3 text-left transition-all"
              style={{
                backgroundColor: selected ? "var(--v2-accent-soft)" : "var(--v2-tile)",
                boxShadow: selected ? `inset 0 0 0 1.5px ${item.swatch}` : "none",
              }}
            >
              <span
                className="size-4 rounded-full"
                style={{ backgroundColor: item.swatch }}
              />
              <span
                className="text-[11.5px]"
                style={{
                  color: "var(--v2-ink)",
                  fontWeight: selected ? 600 : 500,
                }}
              >
                {item.name}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-[11px]" style={{ color: "var(--v2-ink3)" }}>
        Semua halaman admin di /cobaadmin2 otomatis mengikuti palet terpilih.
      </p>
    </section>
  );
}
