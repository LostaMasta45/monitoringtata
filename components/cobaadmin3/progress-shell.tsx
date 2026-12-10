"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { ArrowUpRight, LockKeyhole, Moon, Sun } from "lucide-react";
import { ThemeToggle } from "@/components/appearance";
import { PublicSyncBadge } from "@/components/public-sync";
import { cn } from "@/lib/utils";

const sections = [
  { id: "ringkasan", label: "Ikhtisar", num: "01" },
  { id: "proyek", label: "Pekerjaan", num: "02" },
  { id: "plant", label: "Lokasi", num: "03" },
];

export function V3ProgressShell({
  children,
  workspaceName,
  slug,
  revision,
  homeHref = "/cobaadmin3/progress",
  loginHref = "/cobaadmin3/login",
  idPrefix = "",
}: {
  children: React.ReactNode;
  workspaceName: string;
  slug: string;
  revision: number;
  homeHref?: string;
  loginHref?: string;
  idPrefix?: string;
}) {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [active, setActive] = useState("ringkasan");
  const detail = pathname.includes("/projects/");
  const selected = detail ? "proyek" : active;
  const mainId = `${idPrefix}v3-public-main`;

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const rawId = entry.target.id;
            const normalized =
              idPrefix && rawId.startsWith(idPrefix) ? rawId.slice(idPrefix.length) : rawId;
            setActive(normalized);
          }
        }
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: 0 },
    );
    sections.forEach((section) => {
      const element = document.getElementById(`${idPrefix}${section.id}`);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [pathname, idPrefix]);

  return (
    <div
      className="min-h-svh w-full"
      style={{ backgroundColor: "var(--v2-canvas)", color: "var(--v2-ink)" }}
    >
      <a
        href={`#${mainId}`}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Lewati ke konten
      </a>

      {/* Sticky Adaptive Header — seamless with .v3-curved-header on Mobile (Light Teal / Dark Obsidian) */}
      <header className="v3-adaptive-topbar sticky top-0 z-30 md:border-b md:border-white/10">
        <div className="mx-auto flex h-15 max-w-[1380px] items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
          <Link href={homeHref} className="flex min-w-0 items-center gap-2.5 transition-opacity hover:opacity-90">
            <span className="v2-teal-grad grid size-9 shrink-0 place-items-center rounded-[12px] border border-white/20 shadow-sm md:rounded-full md:border-none">
              <svg viewBox="0 0 18 18" className="size-4" aria-hidden="true">
                <path d="M9 2L16.5 16H12.6L9 9L5.4 16H1.5Z" fill="#FFFFFF" />
              </svg>
            </span>
            <span className="min-w-0">
              <strong
                className="block truncate text-[14px] leading-tight font-bold tracking-[-0.02em]"
                style={{ color: "var(--v3-header-ink)" }}
              >
                {workspaceName}
              </strong>
              <small
                className="block truncate text-[9.5px] font-semibold tracking-[0.13em] uppercase"
                style={{ color: "var(--v3-header-muted)" }}
              >
                Ruang Progres Publik
              </small>
            </span>
          </Link>

          {/* Desktop 3-Tab Pill Nav (>= md — untouched) */}
          <nav
            aria-label="Bagian portal"
            className="hidden items-center gap-1 rounded-full border border-white/20 bg-black/20 p-1 md:flex"
          >
            {sections.map(({ id, label, num }) => {
              const isCurrent = selected === id;
              const targetId = `${idPrefix}${id}`;
              return (
                <Link
                  key={id}
                  href={detail ? `${homeHref}#${targetId}` : `#${targetId}`}
                  onClick={() => setActive(id)}
                  aria-current={isCurrent ? "location" : undefined}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors",
                    isCurrent
                      ? "bg-white text-[#11161C]"
                      : "text-white hover:bg-white/15 hover:text-white",
                  )}
                >
                  <span className="v2-num text-[10px] opacity-90">{num}</span>
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Header Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Compact Live dot pill on mobile (< sm) — FigCraft M4_Lv */}
            <span className="v3-header-chip inline-flex h-7 items-center gap-1 rounded-full px-2 text-[10.5px] font-semibold sm:hidden">
              <span className="size-1.5 rounded-full bg-emerald-300" aria-hidden="true" />
              Live
            </span>
            <div className="hidden sm:block">
              <PublicSyncBadge slug={slug} initialRevision={revision} />
            </div>
            {/* Crisp adaptive mobile theme button (< md) */}
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              title="Ganti tema terang / gelap"
              aria-label="Ganti tema terang atau gelap"
              className="v3-header-chip grid size-8 shrink-0 place-items-center rounded-full transition-transform active:scale-95 md:hidden"
              style={{ color: "var(--v3-header-ink)" }}
            >
              <Moon aria-hidden="true" className="size-4 dark:hidden" />
              <Sun aria-hidden="true" className="hidden size-4 dark:block" />
            </button>
            {/* Desktop theme toggle (>= md — untouched) */}
            <div className="hidden rounded-full bg-white/10 p-0.5 md:block">
              <ThemeToggle />
            </div>
            {/* Mobile FigCraft white/teal pill "Masuk tim" (M4_Tm) */}
            <Link
              href={loginHref}
              aria-label="Masuk tim"
              title="Masuk tim"
              className="v3-header-chip-active inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold whitespace-nowrap shadow-xs transition-opacity active:opacity-85 md:hidden"
            >
              <LockKeyhole className="size-3" aria-hidden="true" />
              <span>Masuk tim</span>
            </Link>
            {/* Desktop button (>= md — untouched) */}
            <Link
              href={loginHref}
              aria-label="Masuk tim"
              title="Masuk tim"
              className="v2-teal-grad hidden h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap text-white transition-opacity hover:opacity-90 md:inline-flex"
            >
              <LockKeyhole className="size-3.5" aria-hidden="true" />
              <span>Masuk tim</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main id={mainId} tabIndex={-1} className="pb-6 md:pb-12">
        {children}
      </main>

      {/* Footer */}
      <footer
        className="mx-auto mb-20 max-w-[1380px] border-t px-4 py-4 text-xs sm:px-6 md:mb-0 md:py-6"
        style={{ borderColor: "var(--v2-divider)", color: "var(--v2-ink3)" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={homeHref} className="inline-flex items-center gap-2 font-semibold" style={{ color: "var(--v2-ink)" }}>
            <span className="size-2 rounded-full" style={{ backgroundColor: "var(--v2-accent)" }} />
            {workspaceName}
          </Link>
          <span>Ruang progres proyek · Akses hanya baca</span>
          <Link
            href={loginHref}
            className="inline-flex items-center gap-1 font-semibold hover:underline"
            style={{ color: "var(--v2-accent)" }}
          >
            Ruang kerja tim
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </footer>

      {/* Mobile Floating 3-Tab Numbered Pill Bottom Bar (< md — FigCraft M4_Bar / M5_Bar / M6_Bar) */}
      <div className="v3-mobile-pillbar-wrap pointer-events-none fixed inset-x-0 z-30 flex justify-center px-4 md:hidden">
        <nav
          aria-label="Navigasi portal ponsel"
          className="v3-mobile-pillbar pointer-events-auto flex w-full max-w-[350px] items-center justify-between gap-1.5 p-1.5"
        >
          {sections.map(({ id, label, num }) => {
            const isCurrent = selected === id;
            const targetId = `${idPrefix}${id}`;
            return (
              <Link
                key={id}
                href={detail ? `${homeHref}#${targetId}` : `#${targetId}`}
                onClick={() => setActive(id)}
                aria-current={isCurrent ? "location" : undefined}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1 rounded-full px-2 text-[11.5px] font-semibold whitespace-nowrap transition-all active:scale-95"
                style={
                  isCurrent
                    ? {
                        backgroundColor: "var(--v3-pillbar-active-bg)",
                        color: "var(--v3-pillbar-active-ink)",
                      }
                    : {
                        backgroundColor: "var(--v3-pillbar-idle-bg)",
                        color: "var(--v3-pillbar-idle-ink)",
                      }
                }
              >
                <span className="v2-num text-[10px] opacity-85">{num}</span>
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
