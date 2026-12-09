"use client";

import Link from "next/link";
import { BarChart3, ClipboardList, Factory, LayoutDashboard, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/appearance";
import { PublicSyncBadge } from "@/components/public-sync";
import { ProgressFirstVisitIntro } from "@/components/page-intro-loaders";

const sections = [
  { id: "ringkasan", label: "Ringkasan", Icon: LayoutDashboard },
  { id: "progres", label: "Semua PO", Icon: ClipboardList },
  { id: "plant", label: "Per Plant", Icon: Factory },
  { id: "analitik", label: "Analitik", Icon: BarChart3 },
] as const;

export function PublicViewerShell({
  workspaceName,
  slug,
  revision,
  homeHref = "/progress",
  showSectionNav = true,
  children,
}: {
  workspaceName: string;
  slug: string;
  revision: number;
  homeHref?: string;
  showSectionNav?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="workspace-frame min-h-svh min-w-0 bg-background text-foreground">
      <ProgressFirstVisitIntro workspaceName={workspaceName} />
      <a
        href="#main-public"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-3"
      >
        Lewati ke konten
      </a>

      <header className="sticky top-0 z-20 border-b border-border/80 bg-card/90 backdrop-blur-lg pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex min-h-14 max-w-[1440px] items-center justify-between gap-2 px-4 md:min-h-16 md:gap-4 md:px-6 xl:px-8">
          <Link href={homeHref} className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg">
            <span
              className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-[11px] font-bold tracking-tight text-primary-foreground shadow-xs"
              aria-hidden="true"
            >
              AJM
            </span>
            <div className="grid min-w-0 leading-tight">
              <span className="truncate text-sm font-bold tracking-tight">{workspaceName}</span>
              <span className="truncate text-[11px] text-muted-foreground">Portal Progres</span>
            </div>
          </Link>

          {showSectionNav && (
            <nav aria-label="Navigasi bagian portal progres" className="hidden items-center gap-1 md:flex">
              {sections.map(({ id, label, Icon }) => (
                <a
                  key={id}
                  href={`#${id}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Icon aria-hidden="true" className="size-4" />
                  {label}
                </a>
              ))}
            </nav>
          )}

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <PublicSyncBadge slug={slug} initialRevision={revision} />
            <ThemeToggle />
            <Button asChild variant="outline" size="sm" className="h-9 rounded-lg px-2.5 sm:px-3">
              <Link href="/login">
                <Lock aria-hidden="true" className="size-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main
        id="main-public"
        tabIndex={-1}
        className="workspace-content mx-auto grid w-full min-w-0 max-w-[1440px] content-start gap-5 px-4 pt-5 pb-8 md:gap-6 md:px-6 md:pt-7 xl:px-8"
      >
        {children}
      </main>

      <footer className="hidden border-t bg-card/60 py-4 md:block">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-6 text-xs text-muted-foreground xl:px-8">
          <span>{workspaceName} · Portal Progres</span>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-foreground hover:underline">
              Beranda
            </Link>
            <Link href="/login" className="font-medium text-foreground hover:text-primary hover:underline">
              Admin
            </Link>
          </div>
        </div>
      </footer>

      {showSectionNav && (
        <nav
          aria-label="Navigasi ponsel portal progres"
          className="mobile-nav fixed inset-x-0 bottom-0 z-30 border-t border-border/80 bg-card/90 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] backdrop-blur-lg md:hidden dark:shadow-[0_-4px_24px_rgba(0,0,0,0.35)]"
        >
          <ul className="mx-auto grid max-w-xl grid-cols-4 gap-0.5 pt-1.5 pb-1">
            {sections.map(({ id, label, Icon }) => (
              <li key={id} className="min-w-0">
                <a
                  href={`#${id}`}
                  className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] leading-4 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
                >
                  <span className="grid h-7 w-12 place-items-center rounded-full">
                    <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.9} />
                  </span>
                  <span className="truncate">{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
