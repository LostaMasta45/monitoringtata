"use client";

import dynamic from "next/dynamic";
import NextLink from "next/link";
import { WorkspaceLink as Link } from "@/components/workspace-link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useTheme } from "next-themes";
import {
  Bell,
  ChevronDown,
  Clock,
  ExternalLink,
  Globe,
  Info,
  KeyRound,
  LayoutGrid,
  ListChecks,
  LockKeyhole,
  LogOut,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Wallet,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SyncProvider, SyncStatus } from "@/components/workspace-sync";
import { logout } from "@/lib/auth-actions";
import type { NavSummary } from "@/lib/project-queries";
import { initialsOf } from "@/components/cobaadmin2/format";
import { cn } from "@/lib/utils";
import { useAdminPreviewPath, useAdminRoutePrefix } from "@/components/admin-preview-context";
import { primaryAdminPath, workspaceAdminPath } from "@/lib/admin-paths";

const DashboardPostLoginIntro = dynamic(
  () => import("@/components/page-intro-loaders").then((m) => m.DashboardPostLoginIntro),
  { ssr: false },
);

type V3NavItem = {
  key: "overview" | "operations" | "finance" | "projects" | "portal" | "settings";
  label: string;
  mobileLabel: string;
  title: string;
  href: (base: string) => string;
  icon: typeof LayoutGrid;
  match: (pathname: string, base: string) => boolean;
  inMobileBar: boolean;
};

const NAV_ITEMS: V3NavItem[] = [
  {
    key: "overview",
    label: "Ringkasan",
    mobileLabel: "Ringkasan",
    title: "Ringkasan",
    href: (b) => `${b}/overview`,
    icon: LayoutGrid,
    match: (p, b) => p === b || p === `${b}/overview` || p.startsWith(`${b}/overview/`),
    inMobileBar: true,
  },
  {
    key: "operations",
    label: "Progres",
    mobileLabel: "Progres",
    title: "Progres & Alarm",
    href: (b) => `${b}/operations`,
    icon: Clock,
    match: (p, b) => p.startsWith(`${b}/operations`),
    inMobileBar: true,
  },
  {
    key: "finance",
    label: "Keuangan",
    mobileLabel: "Keuangan",
    title: "Keuangan",
    href: (b) => `${b}/finance`,
    icon: Wallet,
    match: (p, b) => p.startsWith(`${b}/finance`),
    inMobileBar: true,
  },
  {
    key: "projects",
    label: "Daftar PO",
    mobileLabel: "PO",
    title: "Daftar PO",
    href: (b) => `${b}/projects`,
    icon: ListChecks,
    match: (p, b) => p.startsWith(`${b}/projects`),
    inMobileBar: true,
  },
  {
    key: "portal",
    label: "Portal",
    mobileLabel: "Portal",
    title: "Portal Publik",
    href: (b) => `${b}/portal`,
    icon: Globe,
    match: (p, b) => p.startsWith(`${b}/portal`) || p.startsWith(`${b}/viewer`),
    inMobileBar: false,
  },
  {
    key: "settings",
    label: "Pengaturan",
    mobileLabel: "Setelan",
    title: "Pengaturan",
    href: (b) => `${b}/settings`,
    icon: Settings,
    match: (p, b) => p.startsWith(`${b}/settings`),
    inMobileBar: false,
  },
];

export type V3ShellProps = {
  slug: string;
  id: string;
  name: string;
  email: string;
  displayName: string;
  admin: boolean;
  revision: number | null;
  showPostLoginIntro?: boolean;
  navSummary: NavSummary;
  children: React.ReactNode;
};

export function V3Shell({
  slug,
  id,
  name,
  email,
  displayName,
  admin,
  revision,
  showPostLoginIntro = false,
  navSummary,
  children,
}: V3ShellProps) {
  const currentPathname = usePathname();
  const pathname = workspaceAdminPath(currentPathname);
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mounted, setMounted] = useState(false);
  const [prefetchReady, setPrefetchReady] = useState(false);
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  // One-shot post-login intro latch: plays strictly once after login, never on menu switches.
  const [introActive, setIntroActive] = useState(showPostLoginIntro);
  const handleIntroComplete = useCallback(() => setIntroActive(false), []);

  const route = useAdminPreviewPath();
  const prefix = useAdminRoutePrefix();
  const base = `${prefix}/${slug}`;
  const isPrimary = base.startsWith("/w/");

  // Clear optimistic tab highlight once real pathname arrives
  useEffect(() => {
    setPendingPath(null);
  }, [pathname]);

  const effectivePath = pendingPath ?? pathname;

  const viewerItems = NAV_ITEMS.filter((i) => i.key === "portal").map((item) =>
    isPrimary
      ? {
          ...item,
          label: "Progres",
          mobileLabel: "Progres",
          title: "Portal Viewer",
          href: (b: string) => `${b}/viewer`,
          match: (p: string, b: string) => p.startsWith(`${b}/viewer`),
        }
      : item,
  );
  const visibleItems = admin ? NAV_ITEMS : viewerItems;
  const mobileBarItems = admin ? NAV_ITEMS.filter((i) => i.inMobileBar) : viewerItems;
  const leftDockItems = mobileBarItems.slice(0, 2);
  const rightDockItems = mobileBarItems.slice(2, 4);
  const activeItem =
    visibleItems.find((item) => item.match(effectivePath, base)) ?? visibleItems[0];
  const isSettingsActive = effectivePath.startsWith(`${base}/settings`);
  const initials = initialsOf(displayName);
  const alarmCount = navSummary?.alarmCount ?? 0;

  useEffect(() => {
    setMounted(true);
    try {
      const savedAccent = localStorage.getItem("ajm-v2-accent");
      const root = document.querySelector('[data-admin-preview="calm-teal"]');
      if (root && savedAccent && ["teal", "coral", "blue"].includes(savedAccent)) {
        root.setAttribute("data-v2-accent", savedAccent);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Warm ALL sibling workspace routes once during idle (using full <Link prefetch={true}> + router.prefetch)
  // so switching between Ringkasan, Progres, Keuangan, Daftar PO, Tambah PO, Portal, and Pengaturan is instant (0ms).
  useEffect(() => {
    const conn = (
      navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    ).connection;
    if (conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType ?? "")) return;

    const rawRoutes = admin
      ? [...NAV_ITEMS.map((item) => item.href(base)), `${base}/projects/new`]
      : [`${base}/portal`];
    const routes = rawRoutes.map((href) => (prefix === "/w" ? primaryAdminPath(href) : href));

    const warm = () => {
      setPrefetchReady(true);
      routes.forEach((href) => {
        router.prefetch(href);
      });
    };

    const ric = (
      window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      }
    ).requestIdleCallback;

    if (typeof ric === "function") {
      const handle = ric(warm, { timeout: 500 });
      return () => {
        (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(handle);
      };
    }

    const timer = window.setTimeout(warm, 150);
    return () => window.clearTimeout(timer);
  }, [admin, base, prefix, router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setSearchQuery("");
    router.push(
      route(q ? `${base}/projects?q=${encodeURIComponent(q)}&year=all` : `${base}/projects`),
    );
  }

  const isDark = mounted && resolvedTheme === "dark";

  const prefetchRoutes = admin
    ? [...NAV_ITEMS.map((i) => i.href(base)), `${base}/projects/new`]
    : [`${base}/portal`];

  function renderDockLink(item: V3NavItem) {
    const targetHref = item.href(base);
    const active = item.match(effectivePath, base);
    const Icon = item.icon;
    return (
      <Link
        key={item.key}
        href={targetHref}
        prefetch={true}
        hidePendingHint
        onClick={() => {
          if (!item.match(pathname, base)) setPendingPath(targetHref);
        }}
        aria-label={item.title}
        aria-current={active ? "page" : undefined}
        className="flex h-full flex-1 flex-col items-center justify-center gap-0.5 transition-transform duration-150 active:scale-95"
        style={{ color: active ? "var(--v3-dock-active)" : "var(--v3-dock-ink)" }}
      >
        <span className="relative grid size-7 place-items-center">
          <Icon aria-hidden="true" className="size-[20px]" strokeWidth={active ? 2.3 : 1.8} />
          {item.key === "operations" && alarmCount > 0 && (
            <span
              className="v2-num absolute -top-0.5 -right-1.5 inline-flex min-w-4 items-center justify-center rounded-full px-1 text-[9px] leading-4 font-bold text-white"
              style={{ backgroundColor: "var(--v2-danger)" }}
            >
              {alarmCount > 9 ? "9+" : alarmCount}
            </span>
          )}
        </span>
        <span className={cn("text-[10.5px] leading-none", active ? "font-semibold" : "font-medium")}>
          {item.mobileLabel}
        </span>
      </Link>
    );
  }

  return (
    <SyncProvider id={id} slug={slug} revision={revision} role={admin ? "admin" : "viewer"}>
      {introActive && (
        <DashboardPostLoginIntro
          initialShow={true}
          workspaceName={name}
          onComplete={handleIntroComplete}
        />
      )}

      {/* Invisible viewport-mounted full RSC prefetchers (only mounted after idle so LCP/FCP = 0 impact) */}
      {prefetchReady && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed bottom-0 left-0 size-px overflow-hidden opacity-0"
        >
          {prefetchRoutes.map((href) => (
            <NextLink
              key={href}
              href={prefix === "/w" ? primaryAdminPath(href) : href}
              prefetch={true}
              tabIndex={-1}
            >
              .
            </NextLink>
          ))}
        </div>
      )}

      <div
        className="min-h-svh w-full"
        style={{ backgroundColor: "var(--v2-canvas)", color: "var(--v2-ink)" }}
      >
        {/* Seamless Adaptive Mobile Sticky Header (< lg) — merges seamlessly into .v3-curved-header below */}
        <header className="v3-adaptive-topbar sticky top-0 z-30 lg:hidden">
          <div className="flex h-14 items-center justify-between gap-2 px-4">
            <Link
              href={`${base}/overview`}
              prefetch={true}
              hidePendingHint
              onClick={() => {
                if (pathname !== `${base}/overview`) setPendingPath(`${base}/overview`);
              }}
              className="flex min-w-0 items-center gap-2.5 active:opacity-80"
            >
              <span
                className="grid size-8 shrink-0 place-items-center rounded-full shadow-xs"
                style={{
                  backgroundColor: "var(--v3-topbar-avatar-bg)",
                  color: "var(--v3-topbar-avatar-ink)",
                }}
              >
                <svg viewBox="0 0 18 18" className="size-3.5" aria-hidden="true">
                  <path d="M9 2 L16.5 16 L12.6 16 L9 9 L5.4 16 L1.5 16 Z" fill="currentColor" />
                </svg>
              </span>
              <span
                className="truncate text-[15px] leading-none font-semibold tracking-[-0.02em]"
                style={{ color: "var(--v3-header-ink)" }}
              >
                {activeItem?.title ?? name}
              </span>
            </Link>

            {/* Right Header Cluster: Search, Theme, Settings + Account */}
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Cari PO"
                className="grid size-9 place-items-center rounded-full transition-colors hover:bg-[var(--v3-topbar-hover)] active:scale-95"
                style={{ color: "var(--v3-header-ink)" }}
              >
                <Search className="size-[18px]" />
              </button>

              <button
                type="button"
                onClick={() => setTheme(isDark ? "light" : "dark")}
                aria-label={isDark ? "Mode terang" : "Mode gelap"}
                className="grid size-9 place-items-center rounded-full transition-colors hover:bg-[var(--v3-topbar-hover)] active:scale-95"
                style={{ color: "var(--v3-header-ink)" }}
              >
                {isDark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
              </button>

              {/* Settings + Account grouped neatly in top-right corner */}
              <div
                className="ml-0.5 flex items-center gap-0.5 rounded-full border p-0.5"
                style={{
                  backgroundColor: "var(--v3-topbar-pill)",
                  borderColor: "var(--v3-header-chip-border)",
                }}
              >
                {admin && (
                  <Link
                    href={`${base}/settings`}
                    prefetch={true}
                    hidePendingHint
                    onClick={() => {
                      if (!isSettingsActive) setPendingPath(`${base}/settings`);
                    }}
                    aria-label="Pengaturan"
                    aria-current={isSettingsActive ? "page" : undefined}
                    className="grid size-8 place-items-center rounded-full transition-colors hover:bg-[var(--v3-topbar-hover)] active:scale-95"
                    style={
                      isSettingsActive
                        ? {
                            backgroundColor: "var(--v3-topbar-avatar-bg)",
                            color: "var(--v3-topbar-avatar-ink)",
                          }
                        : { color: "var(--v3-header-ink)" }
                    }
                  >
                    <Settings className="size-[16px]" />
                  </Link>
                )}

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label="Menu akun"
                      className="grid size-8 place-items-center rounded-full transition-transform active:scale-95"
                    >
                      <span
                        className="grid size-7 place-items-center rounded-full text-[10.5px] font-bold"
                        style={{
                          backgroundColor: "var(--v3-topbar-avatar-bg)",
                          color: "var(--v3-topbar-avatar-ink)",
                        }}
                      >
                        {initials}
                      </span>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64 rounded-2xl p-1.5">
                    <div className="px-2.5 py-2">
                      <p className="truncate text-xs font-semibold">{displayName}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{email}</p>
                      <div className="mt-2">
                        <SyncStatus />
                      </div>
                    </div>
                    <DropdownMenuSeparator />
                    {admin && (
                      <DropdownMenuItem asChild className="min-h-10 rounded-xl">
                        <Link href={`${base}/settings`} prefetch={true} hidePendingHint>
                          <Settings className="size-4" />
                          Pengaturan Workspace
                        </Link>
                      </DropdownMenuItem>
                    )}
                    {admin && (
                      <DropdownMenuItem asChild className="min-h-10 rounded-xl">
                        <Link href={`${base}/portal`} prefetch={true} hidePendingHint>
                          <Globe className="size-4" />
                          Kelola Portal Publik
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild className="min-h-10 rounded-xl">
                      <Link href={isPrimary ? "/progress" : "/cobaadmin3/progress"} target="_blank" rel="noopener noreferrer" hidePendingHint>
                        <ExternalLink className="size-4" />
                        {isPrimary ? "Buka Portal Publik" : "Buka /progress (V3)"}
                      </Link>
                    </DropdownMenuItem>
                    {!isPrimary && (
                      <>
                        <DropdownMenuItem asChild className="min-h-10 rounded-xl">
                          <Link href="/cobaadmin3/login" hidePendingHint>
                            <LockKeyhole className="size-4" />
                            Halaman Login (V3)
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild className="min-h-10 rounded-xl">
                          <Link href="/cobaadmin3/reset-password?preview=invite" hidePendingHint>
                            <KeyRound className="size-4" />
                            Aktivasi Undangan (V3)
                          </Link>
                        </DropdownMenuItem>
                      </>
                    )}
                    {!isPrimary && (
                      <DropdownMenuItem asChild className="min-h-10 rounded-xl">
                        <Link href={`/w/${slug}/overview`} hidePendingHint>
                          <Info className="size-4" />
                          Dashboard Utama
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="min-h-10 rounded-xl text-destructive focus:text-destructive"
                      onClick={() => void logout()}
                    >
                      <LogOut className="size-4" />
                      Keluar Akun
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </header>

        {/* Main Shell Container */}
        <div className="mx-auto flex w-full max-w-[1920px] flex-col pb-28 lg:px-5 lg:pt-4 lg:pb-8">
          {/* Desktop Top Floating Bar */}
          <header className="mb-5 hidden h-12 items-center justify-between gap-3 xl:gap-4 lg:flex">
            <div className="flex shrink-0 items-center gap-2.5">
              <Link
                href={`${base}/overview`}
                prefetch={true}
                hidePendingHint
                onClick={() => {
                  if (pathname !== `${base}/overview`) setPendingPath(`${base}/overview`);
                }}
                className="flex items-center gap-2.5 transition-opacity hover:opacity-90"
              >
                <span className="grid w-12 shrink-0 place-items-center">
                  <span className="v2-teal-grad grid size-10 place-items-center rounded-full shadow-sm">
                    <svg viewBox="0 0 18 18" className="size-4.5" aria-hidden="true">
                      <path d="M9 2 L16.5 16 L12.6 16 L9 9 L5.4 16 L1.5 16 Z" fill="#FFFFFF" />
                    </svg>
                  </span>
                </span>
                <span
                  className="text-[17px] font-bold tracking-[-0.03em] whitespace-nowrap"
                  style={{ color: "var(--v2-ink)" }}
                >
                  AJM
                </span>
              </Link>
            </div>

            <nav
              aria-label="Navigasi utama"
              className="v2-pill flex h-12 shrink-0 items-center gap-0.5 px-1.5 xl:gap-1"
            >
              {visibleItems.map((item) => {
                const targetHref = item.href(base);
                const active = item.match(effectivePath, base);
                return (
                  <Link
                    key={item.key}
                    href={targetHref}
                    prefetch={true}
                    hidePendingHint
                    onClick={() => {
                      if (!item.match(pathname, base)) setPendingPath(targetHref);
                    }}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "shrink-0 whitespace-nowrap rounded-full px-2.5 py-2 text-[12.5px] leading-none transition-colors xl:px-4 xl:text-[13px]",
                      active
                        ? "v2-dark-btn font-semibold"
                        : "font-medium hover:bg-[var(--v2-tile)]",
                    )}
                    style={active ? undefined : { color: "var(--v2-ink2)" }}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-2 xl:gap-2.5">
              <div className="v2-pill flex h-12 shrink-0 items-center gap-0.5 px-1.5 xl:gap-1">
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  title="Cari PO (Ctrl+K)"
                  aria-label="Cari PO"
                  className="grid size-9 place-items-center rounded-full transition-colors hover:bg-[var(--v2-tile)]"
                  style={{ color: "var(--v2-ink)" }}
                >
                  <Search className="size-4" />
                </button>
                <Link
                  href={`${base}/operations`}
                  prefetch={true}
                  hidePendingHint
                  onClick={() => {
                    if (!pathname.startsWith(`${base}/operations`)) setPendingPath(`${base}/operations`);
                  }}
                  title={alarmCount > 0 ? `${alarmCount} PO dalam antrean alarm` : "Semua jadwal aman"}
                  aria-label="Antrean alarm"
                  className="relative grid size-9 place-items-center rounded-full transition-colors hover:bg-[var(--v2-tile)]"
                  style={{ color: "var(--v2-ink)" }}
                >
                  <Bell className="size-4" />
                  {alarmCount > 0 && (
                    <span
                      className="absolute top-2 right-2 size-2 rounded-full"
                      style={{ backgroundColor: "var(--v2-accent)" }}
                    />
                  )}
                </Link>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      title="Status sinkronisasi & info workspace"
                      aria-label="Info workspace"
                      className="grid size-9 place-items-center rounded-full transition-colors hover:bg-[var(--v2-tile)]"
                      style={{ color: "var(--v2-ink)" }}
                    >
                      <Info className="size-4" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64 rounded-2xl p-3">
                    <p className="text-xs font-semibold" style={{ color: "var(--v2-ink)" }}>
                      {name}
                    </p>
                    <p className="mt-0.5 text-[11px]" style={{ color: "var(--v2-ink3)" }}>
                      {isPrimary ? "Ruang kerja proyek & PO" : "V3 Calm Teal Preview"}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <SyncStatus />
                      {!isPrimary && (
                        <Link
                          href={`/w/${slug}/overview`}
                          hidePendingHint
                          className="shrink-0 whitespace-nowrap text-[11px] font-semibold hover:underline"
                          style={{ color: "var(--v2-accent)" }}
                        >
                          Dashboard utama ↗
                        </Link>
                      )}
                    </div>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="v2-pill flex h-12 shrink-0 items-center gap-2.5 pr-3.5 pl-1.5 text-left transition-opacity hover:opacity-95"
                  >
                    <span className="v2-dark-btn grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold">
                      {initials}
                    </span>
                    <span className="min-w-0">
                      <span
                        className="block max-w-[132px] truncate text-[12.5px] leading-tight font-semibold"
                        style={{ color: "var(--v2-ink)" }}
                      >
                        {displayName}
                      </span>
                      <span
                        className="block max-w-[132px] truncate text-[10.5px] leading-tight"
                        style={{ color: "var(--v2-ink3)" }}
                      >
                        {email}
                      </span>
                    </span>
                    <ChevronDown className="size-3.5 shrink-0" style={{ color: "var(--v2-ink3)" }} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60 rounded-2xl p-1.5">
                  <div className="px-2.5 py-2">
                    <p className="truncate text-xs font-semibold">{displayName}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild className="rounded-xl">
                    <Link href={`${base}/settings`} prefetch={true} hidePendingHint>
                      <Settings className="size-4" />
                      Pengaturan Workspace
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="rounded-xl">
                    <Link href={isPrimary ? "/progress" : "/cobaadmin3/progress"} target="_blank" rel="noopener noreferrer" hidePendingHint>
                      <ExternalLink className="size-4" />
                      {isPrimary ? "Buka Portal Publik" : "Buka Portal Publik (V3)"}
                    </Link>
                  </DropdownMenuItem>
                  {!isPrimary && (
                    <>
                      <DropdownMenuItem asChild className="rounded-xl">
                        <Link href="/cobaadmin3/login" hidePendingHint>
                          <LockKeyhole className="size-4" />
                          Halaman Login (V3)
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild className="rounded-xl">
                        <Link href="/cobaadmin3/reset-password?preview=invite" hidePendingHint>
                          <KeyRound className="size-4" />
                          Aktivasi Undangan (V3)
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuItem
                    className="rounded-xl"
                    onClick={() => setTheme(isDark ? "light" : "dark")}
                  >
                    {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
                    {isDark ? "Mode Terang" : "Mode Gelap"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="rounded-xl text-destructive focus:text-destructive"
                    onClick={() => void logout()}
                  >
                    <LogOut className="size-4" />
                    Keluar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {/* Body: Slim Icon Rail (Desktop only) + Main Canvas */}
          <div className="flex min-w-0 flex-1 items-start lg:gap-5">
            <aside
              aria-label="Pintasan samping"
              className="sticky top-4 hidden w-12 shrink-0 flex-col items-center justify-between gap-4 self-start lg:flex"
              style={{ minHeight: "calc(100svh - 104px)" }}
            >
              <div className="flex flex-col items-center gap-4">
                <div className="v2-pill flex flex-col items-center gap-1 p-1.5">
                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    aria-label="Mode terang"
                    title="Mode terang"
                    className={cn(
                      "grid size-9 place-items-center rounded-full transition-colors",
                      !isDark && "bg-[var(--v2-tile)]",
                    )}
                    style={{ color: !isDark ? "var(--v2-ink)" : "var(--v2-ink3)" }}
                  >
                    <Sun className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    aria-label="Mode gelap"
                    title="Mode gelap"
                    className={cn(
                      "grid size-9 place-items-center rounded-full transition-colors",
                      isDark && "bg-[var(--v2-tile)]",
                    )}
                    style={{ color: isDark ? "var(--v2-ink)" : "var(--v2-ink3)" }}
                  >
                    <Moon className="size-4" />
                  </button>
                </div>

                <div className="v2-pill flex flex-col items-center gap-1 p-1.5">
                  {visibleItems.map((item) => {
                    const targetHref = item.href(base);
                    const active = item.match(effectivePath, base);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.key}
                        href={targetHref}
                        prefetch={true}
                        hidePendingHint
                        onClick={() => {
                          if (!item.match(pathname, base)) setPendingPath(targetHref);
                        }}
                        title={item.title}
                        aria-label={item.title}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "relative grid size-9 place-items-center rounded-full transition-colors",
                          active ? "v2-dark-btn" : "hover:bg-[var(--v2-tile)]",
                        )}
                        style={active ? undefined : { color: "var(--v2-ink3)" }}
                      >
                        <Icon className="size-4" />
                        {item.key === "operations" && alarmCount > 0 && !active && (
                          <span
                            className="absolute top-1.5 right-1.5 size-1.5 rounded-full"
                            style={{ backgroundColor: "var(--v2-danger)" }}
                          />
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="v2-pill mt-auto flex flex-col items-center gap-1 p-1.5">
                <Link
                  href={isPrimary ? "/progress" : "/cobaadmin3/progress"}
                  target="_blank"
                  rel="noopener noreferrer"
                  hidePendingHint
                  title={isPrimary ? "Buka Portal Progres Publik" : "Buka Portal Progres Publik (V3)"}
                  aria-label={isPrimary ? "Buka Portal Progres Publik" : "Buka Portal Progres Publik (V3)"}
                  className="grid size-9 place-items-center rounded-full transition-colors hover:bg-[var(--v2-tile)]"
                  style={{ color: "var(--v2-ink3)" }}
                >
                  <ExternalLink className="size-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  title="Keluar akun"
                  aria-label="Keluar akun"
                  className="grid size-9 place-items-center rounded-full transition-colors hover:bg-[var(--v2-tile)]"
                  style={{ color: "var(--v2-ink3)" }}
                >
                  <LogOut className="size-4" />
                </button>
              </div>
            </aside>

            {/* Main Content Canvas */}
            <main className="min-w-0 flex-1">{children}</main>
          </div>
        </div>

        {/* Concave Inward-Curved Mobile Bottom Bar with Centered + Tambah PO Cradle (< lg) */}
        <nav
          aria-label="Navigasi utama ponsel"
          className="v3-dock-shell fixed inset-x-0 bottom-0 z-30 lg:hidden"
        >
          {admin ? (
            <div className="relative mx-auto w-full max-w-lg">
              {/* Centered Circular + Button nestled inside the concave inward curve */}
              <Link
                href={`${base}/projects/new`}
                prefetch={true}
                hidePendingHint
                onClick={() => setPendingPath(`${base}/projects/new`)}
                aria-label="Tambah PO"
                title="Tambah PO"
                className="v2-teal-grad v3-dock-fab absolute -top-[22px] left-1/2 z-20 grid size-[54px] -translate-x-1/2 place-items-center rounded-full text-white transition-transform duration-150 active:scale-92"
              >
                <Plus aria-hidden="true" className="size-6" strokeWidth={2.5} />
              </Link>

              {/* 3-Part Seamless Curved Dock (Left flex + Fixed 96px SVG Concave Notch + Right flex) */}
              <div className="flex h-[64px] w-full items-stretch">
                {/* Left Wing: Ringkasan & Progres */}
                <div
                  className="flex flex-1 items-center rounded-tl-[22px] border-t pl-1"
                  style={{
                    backgroundColor: "var(--v3-dock-bg)",
                    borderColor: "var(--v3-dock-border)",
                  }}
                >
                  {leftDockItems.map(renderDockLink)}
                </div>

                {/* Fixed-Width Concave Inward Notch SVG (never stretches/distorts) */}
                <div className="relative h-[64px] w-[96px] shrink-0">
                  <svg
                    viewBox="0 0 96 64"
                    className="block h-full w-full"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M0 0.5 H8 C18 0.5 20 38 48 38 C76 38 78 0.5 88 0.5 H96 V64 H0 Z"
                      fill="var(--v3-dock-bg)"
                    />
                    <path
                      d="M0 0.5 H8 C18 0.5 20 38 48 38 C76 38 78 0.5 88 0.5 H96"
                      stroke="var(--v3-dock-border)"
                      strokeWidth="1"
                    />
                  </svg>
                  <span
                    className="pointer-events-none absolute inset-x-0 bottom-1.5 text-center text-[10px] leading-none font-medium"
                    style={{ color: "var(--v3-dock-ink)" }}
                  >
                    Tambah
                  </span>
                </div>

                {/* Right Wing: Keuangan & Daftar PO */}
                <div
                  className="flex flex-1 items-center rounded-tr-[22px] border-t pr-1"
                  style={{
                    backgroundColor: "var(--v3-dock-bg)",
                    borderColor: "var(--v3-dock-border)",
                  }}
                >
                  {rightDockItems.map(renderDockLink)}
                </div>
              </div>

              {/* iOS Safe-Area Bottom Cushion */}
              <div
                style={{
                  height: "env(safe-area-inset-bottom, 0px)",
                  backgroundColor: "var(--v3-dock-bg)",
                }}
              />
            </div>
          ) : (
            <div
              className="mx-auto flex h-16 max-w-lg items-center justify-around rounded-t-[22px] border-t px-4"
              style={{
                backgroundColor: "var(--v3-dock-bg)",
                borderColor: "var(--v3-dock-border)",
                paddingBottom: "env(safe-area-inset-bottom, 0px)",
              }}
            >
              {mobileBarItems.map(renderDockLink)}
            </div>
          )}
        </nav>

        {/* Quick Search Dialog (Ctrl+K / Mobile Search) */}
        <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
          <DialogContent className="max-w-md rounded-3xl p-5">
            <DialogHeader>
              <DialogTitle className="text-base font-semibold">Cari Purchase Order</DialogTitle>
            </DialogHeader>
            <form onSubmit={submitSearch} className="mt-1 flex items-center gap-2">
              <Input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ketik nomor PO, deskripsi pekerjaan, atau plant..."
                className="h-11 rounded-full px-4 text-base sm:text-sm"
              />
              <button
                type="submit"
                className="v2-dark-btn h-11 shrink-0 whitespace-nowrap rounded-full px-5 text-xs font-semibold transition-opacity hover:opacity-90"
              >
                Cari
              </button>
            </form>
            <p className="text-[11px] text-muted-foreground">
              Tekan <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">Enter</kbd> untuk
              membuka hasil di Daftar PO.
            </p>
          </DialogContent>
        </Dialog>
      </div>
    </SyncProvider>
  );
}
