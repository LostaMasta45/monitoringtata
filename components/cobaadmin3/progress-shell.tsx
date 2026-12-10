"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Compass, ListChecks, LockKeyhole, MapPin } from "lucide-react";
import { ThemeToggle } from "@/components/appearance";
import { PublicSyncBadge } from "@/components/public-sync";
import { cn } from "@/lib/utils";

const sections = [
  { id: "ringkasan", label: "Ikhtisar", num: "01", icon: Compass },
  { id: "proyek", label: "Pekerjaan", num: "02", icon: ListChecks },
  { id: "plant", label: "Lokasi", num: "03", icon: MapPin },
];

export function V3ProgressShell({
  children,
  workspaceName,
  slug,
  revision,
  homeHref = "/cobaadmin3/progress",
  loginHref = "/cobaadmin3/login",
}: {
  children: React.ReactNode;
  workspaceName: string;
  slug: string;
  revision: number;
  homeHref?: string;
  loginHref?: string;
}) {
  const pathname = usePathname();
  const [active, setActive] = useState("ringkasan");
  const detail = pathname.includes("/projects/");
  const selected = detail ? "proyek" : active;

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: 0 },
    );
    sections.forEach((section) => {
      const element = document.getElementById(section.id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <div
      className="min-h-svh w-full"
      style={{ backgroundColor: "var(--v2-canvas)", color: "var(--v2-ink)" }}
    >
      <a
        href="#v3-public-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-teal-700 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Lewati ke konten
      </a>

      {/* Sticky Adaptive Header */}
      <header className="v3-adaptive-topbar sticky top-0 z-30 md:border-b md:border-white/10">
        <div className="mx-auto flex h-15 max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link href={homeHref} className="flex min-w-0 items-center gap-2.5 transition-opacity hover:opacity-90">
            <span className="v2-teal-grad grid size-9 shrink-0 place-items-center rounded-full shadow-sm">
              <svg viewBox="0 0 18 18" className="size-4" aria-hidden="true">
                <path d="M9 2L16.5 16H12.6L9 9L5.4 16H1.5Z" fill="#FFFFFF" />
              </svg>
            </span>
            <span className="min-w-0">
              <strong className="block truncate text-[14px] leading-tight font-bold tracking-[-0.02em] text-white">
                {workspaceName}
              </strong>
              <small className="block text-[9.5px] font-semibold tracking-[0.14em] text-teal-100 uppercase">
                Ruang Progres
              </small>
            </span>
          </Link>

          {/* Desktop 3-Tab Pill Nav */}
          <nav
            aria-label="Bagian portal"
            className="hidden items-center gap-1 rounded-full border border-white/20 bg-black/20 p-1 md:flex"
          >
            {sections.map(({ id, label, num }) => {
              const isCurrent = selected === id;
              return (
                <Link
                  key={id}
                  href={detail ? `${homeHref}#${id}` : `#${id}`}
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
          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden sm:block">
              <PublicSyncBadge slug={slug} initialRevision={revision} />
            </div>
            <div className="rounded-full bg-white/10 p-0.5 text-white">
              <ThemeToggle />
            </div>
            <Link
              href={loginHref}
              aria-label="Masuk tim"
              title="Masuk tim"
              className="v2-teal-grad inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap text-white transition-opacity hover:opacity-90"
            >
              <LockKeyhole className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Masuk tim</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main id="v3-public-main" tabIndex={-1} className="pb-28 md:pb-12">
        {children}
      </main>

      {/* Footer */}
      <footer
        className="mx-auto mb-24 max-w-[1380px] border-t px-4 py-6 text-xs sm:px-6 md:mb-0"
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

      {/* Mobile Floating 3-Tab Dark Pill Bottom Bar (< md) */}
      <div className="v3-mobile-pillbar-wrap pointer-events-none fixed inset-x-0 z-30 flex justify-center px-4 md:hidden">
        <nav
          aria-label="Navigasi portal ponsel"
          className="v3-mobile-pillbar pointer-events-auto flex w-full max-w-[320px] items-center justify-between p-1.5"
        >
          {sections.map(({ id, label, icon: Icon }) => {
            const isCurrent = selected === id;
            return (
              <Link
                key={id}
                href={detail ? `${homeHref}#${id}` : `#${id}`}
                onClick={() => setActive(id)}
                aria-current={isCurrent ? "location" : undefined}
                className={cn(
                  "inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold transition-all active:scale-95",
                  isCurrent
                    ? "bg-white text-[#11161C] shadow-sm"
                    : "text-white/75 hover:text-white",
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
