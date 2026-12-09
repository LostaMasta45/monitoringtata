"use client";

import dynamic from "next/dynamic";
import { WorkspaceLink as Link } from "@/components/workspace-link";
import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ChartColumn,
  ClipboardList,
  ExternalLink,
  Eye,
  Gauge,
  LayoutDashboard,
  PanelLeft,
  Plus,
  Settings,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/appearance";
import { logout } from "@/lib/auth-actions";
import { SyncProvider, SyncStatus } from "@/components/workspace-sync";
import type { NavSummary } from "@/lib/project-queries";
import { cn } from "@/lib/utils";
import { ReportDownload } from "@/components/report-download";

const DashboardPostLoginIntro = dynamic(
  () => import("@/components/page-intro-loaders").then((m) => m.DashboardPostLoginIntro),
  { ssr: false },
);

const nav = [
  { path: "overview", label: "Ringkasan", mobileLabel: "Ringkasan", group: "monitoring", Icon: LayoutDashboard },
  { path: "operations", label: "Progres & Alarm", mobileLabel: "Progres", group: "monitoring", Icon: Gauge },
  { path: "finance", label: "Keuangan", mobileLabel: "Keuangan", group: "monitoring", Icon: ChartColumn },
  { path: "projects", label: "Daftar PO", mobileLabel: "PO", group: "management", Icon: ClipboardList },
  { path: "settings", label: "Pengaturan", mobileLabel: "Setelan", group: "management", Icon: Settings },
] as const;

const viewerHome = { path: "viewer", label: "Portal Viewer", mobileLabel: "Ringkasan", group: "monitoring", Icon: Eye } as const;

type BaseMenuItem = (typeof nav)[number] | typeof viewerHome;
type MenuItem = BaseMenuItem & {
  href: string;
  active: boolean;
  badgeCount?: number;
  badgeTone?: "critical" | "warning" | "neutral";
};

export type SidebarMode = "expanded" | "compact" | "hidden";

const sidebarLabels: Record<SidebarMode, string> = {
  expanded: "Terbuka",
  compact: "Ringkas (Ikon)",
  hidden: "Tersembunyi",
};

function BrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-lg bg-primary font-bold tracking-tight text-primary-foreground shadow-xs",
        size === "sm" ? "size-8 text-[10px]" : "size-9 text-[11px]",
      )}
      aria-hidden="true"
    >
      AJM
    </span>
  );
}

function initialsOf(name: string) {
  const parts = name.trim().split(/[\s._-]+/).filter(Boolean);
  if (!parts.length) return "AD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function DesktopNavigation({
  home,
  name,
  menu,
  mode,
  createHref,
  publicProgressHref,
  displayName,
  email,
}: {
  home: string;
  name: string;
  menu: MenuItem[];
  mode: SidebarMode;
  createHref: string;
  publicProgressHref: string;
  displayName: string;
  email: string;
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  if (mode === "hidden" && !isMobile) return null;

  const monitoringMenu = menu.filter((item) => item.group === "monitoring");
  const managementMenu = menu.filter((item) => item.group === "management");

  function renderItems(items: MenuItem[]) {
    return (
      <SidebarMenu className="gap-0.5">
        {items.map(({ path, label, Icon, href, active, badgeCount, badgeTone }) => (
          <SidebarMenuItem key={path}>
            <SidebarMenuButton
              asChild
              tooltip={label}
              isActive={active}
              className={cn(
                "workspace-menu-link relative h-10 gap-2.5 rounded-lg px-2.5 text-sidebar-foreground transition-colors duration-150",
                "hover:bg-sidebar-accent/75 hover:text-sidebar-accent-foreground",
                "data-[active=true]:bg-sidebar-accent data-[active=true]:font-semibold data-[active=true]:text-sidebar-accent-foreground",
              )}
            >
              <Link href={href} onClick={() => setOpenMobile(false)} aria-current={active ? "page" : undefined}>
                <Icon aria-hidden="true" className="size-[17px] shrink-0" />
                <span className="flex-1 truncate">{label}</span>
                {badgeCount !== undefined && badgeCount > 0 && (
                  <Badge
                    variant="secondary"
                    className={cn(
                      "numeric ml-auto h-5 min-w-5 px-1.5 text-[10px] font-semibold group-data-[collapsible=icon]:hidden",
                      badgeTone === "critical" && "bg-critical-surface text-critical",
                      badgeTone === "warning" && "bg-bap-surface text-bap",
                      badgeTone === "neutral" && "bg-muted text-muted-foreground",
                    )}
                  >
                    {badgeCount > 99 ? "99+" : badgeCount}
                  </Badge>
                )}
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    );
  }

  return (
    <Sidebar collapsible="icon" aria-label="Menu workspace" className="workspace-sidebar border-r border-sidebar-border">
      <SidebarHeader className="workspace-sidebar-header border-b border-sidebar-border px-3.5 py-3.5 group-data-[collapsible=icon]:px-2">
        <Link
          href={home}
          onClick={() => setOpenMobile(false)}
          className="flex min-h-10 items-center gap-2.5 rounded-lg px-1 text-sidebar-accent-foreground transition-colors hover:bg-sidebar-accent/60 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <BrandMark />
          <div className="grid min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="truncate text-sm font-semibold leading-tight tracking-tight">{name}</span>
            <span className="workspace-sidebar-subtitle mt-0.5 truncate text-[11px] text-sidebar-foreground">
              Admin Workspace
            </span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="workspace-sidebar-content shrink-0 flex-none gap-4 overflow-visible px-3 py-4 group-data-[collapsible=icon]:px-2">
        <div className="workspace-sidebar-create">
          <Button
            asChild
            className="h-9 w-full justify-center gap-2 rounded-lg bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:p-0"
          >
            <Link href={createHref} onClick={() => setOpenMobile(false)} title="Tambah PO">
              <Plus aria-hidden="true" className="size-4 shrink-0" />
              <span className="group-data-[collapsible=icon]:hidden">Tambah PO</span>
            </Link>
          </Button>
        </div>

        <SidebarGroup className="p-0">
          <SidebarGroupLabel className="px-2.5 text-[11px] font-medium tracking-wide text-sidebar-foreground/70 uppercase">
            Monitoring
          </SidebarGroupLabel>
          <SidebarGroupContent>{renderItems(monitoringMenu)}</SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator className="workspace-sidebar-divider mx-0 w-full bg-sidebar-border" />

        <SidebarGroup className="p-0">
          <SidebarGroupLabel className="px-2.5 text-[11px] font-medium tracking-wide text-sidebar-foreground/70 uppercase">
            Manajemen
          </SidebarGroupLabel>
          <SidebarGroupContent>{renderItems(managementMenu)}</SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="workspace-sidebar-footer mt-auto border-t border-sidebar-border p-3 group-data-[collapsible=icon]:p-2">
        <Link
          href={publicProgressHref}
          target="_blank"
          rel="noopener noreferrer"
          title="Portal Progres Publik (/progress)"
          className="flex min-h-9 items-center gap-2.5 rounded-lg border border-sidebar-border bg-sidebar-accent/55 px-2.5 py-1.5 text-xs font-medium text-sidebar-accent-foreground transition-colors hover:bg-sidebar-accent group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <Eye aria-hidden="true" className="size-4 shrink-0 text-running" />
          <span className="flex-1 truncate group-data-[collapsible=icon]:hidden">Portal Publik</span>
          <ExternalLink aria-hidden="true" className="size-3.5 shrink-0 text-sidebar-foreground group-data-[collapsible=icon]:hidden" />
        </Link>

        <div className="workspace-sidebar-account mt-2 flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <span
            className="grid size-8 shrink-0 place-items-center rounded-full bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground ring-1 ring-sidebar-border"
            aria-hidden="true"
          >
            {initialsOf(displayName)}
          </span>
          <div className="grid min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
            <span className="truncate text-xs font-semibold text-sidebar-accent-foreground">{displayName}</span>
            <span className="truncate text-[11px] text-sidebar-foreground" title={email}>
              {email}
            </span>
          </div>
          <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-paid group-data-[collapsible=icon]:hidden" />
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function SidebarModeMenu({
  mode,
  onChange,
  menu,
}: {
  mode: SidebarMode;
  onChange: (mode: SidebarMode) => void;
  menu: MenuItem[];
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={"Tampilan sidebar: " + sidebarLabels[mode]}
          title="Tampilan sidebar"
          className={cn("workspace-sidebar-mode hidden size-9 shrink-0 rounded-lg lg:inline-flex", mode === "hidden" && "bg-secondary")}
        >
          <PanelLeft aria-hidden="true" className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-52">
        <DropdownMenuLabel>Tampilan sidebar</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={mode}>
          {(Object.keys(sidebarLabels) as SidebarMode[]).map((option) => (
            <DropdownMenuRadioItem key={option} value={option} onSelect={() => onChange(option)}>
              {sidebarLabels[option]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Navigasi cepat</DropdownMenuLabel>
        {menu.map(({ path, label, Icon, href, active }) => (
          <DropdownMenuItem key={path} asChild>
            <Link href={href} aria-current={active ? "page" : undefined}>
              <Icon aria-hidden="true" />
              {label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileNavigation({ menu }: { menu: MenuItem[] }) {
  return (
    <nav
      aria-label="Navigasi utama ponsel"
      className="mobile-nav fixed inset-x-0 bottom-0 z-30 border-t border-border/80 bg-card/95 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] backdrop-blur-lg md:hidden dark:shadow-[0_-4px_24px_rgba(0,0,0,0.38)]"
    >
      <ul className="mx-auto grid max-w-xl grid-flow-col auto-cols-fr gap-0.5 pt-1.5 pb-1">
        {menu.map(({ path, label, mobileLabel, Icon, href, active, badgeCount, badgeTone }) => (
          <li key={path} className="min-w-0">
            <Link
              href={href}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[11px] leading-4 font-medium transition-all duration-150 active:scale-95",
                active ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "relative grid h-7 w-12 place-items-center rounded-full transition-colors duration-150",
                  active ? "bg-primary-surface text-primary" : "group-hover:bg-muted",
                )}
              >
                <Icon aria-hidden="true" className="size-[18px]" strokeWidth={active ? 2.3 : 1.85} />
                {badgeCount !== undefined && badgeCount > 0 && path === "operations" && (
                  <span
                    className={cn(
                      "numeric absolute -top-0.5 right-1.5 inline-flex min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold leading-4",
                      badgeTone === "critical"
                        ? "bg-critical text-white dark:text-background"
                        : "bg-bap text-white dark:text-background",
                    )}
                  >
                    {badgeCount > 9 ? "9+" : badgeCount}
                  </span>
                )}
              </span>
              <span className={cn("max-w-full truncate", active && "font-semibold")}>{mobileLabel}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function WorkspaceActions({ email, displayName, admin, createHref, base, raw }: { email: string; displayName: string; admin: boolean; createHref: string; base: string; raw: Record<string,string> }) {
  return (
    <>
      <SyncStatus />
      <ReportDownload base={base} raw={raw} compact />
      <div className="ml-1 flex shrink-0 items-center gap-1 md:ml-2 md:border-l md:pl-2">
        <ThemeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" aria-label="Menu akun" className="size-10 shrink-0 rounded-full">
              <span className="grid size-8 place-items-center rounded-full bg-secondary text-xs font-semibold text-foreground ring-1 ring-border">
                {displayName ? initialsOf(displayName) : <UserRound aria-hidden="true" className="size-4" />}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-56">
            <DropdownMenuLabel className="grid gap-1">
              <span className="truncate font-semibold">{displayName}</span>
              <span className="max-w-56 truncate text-xs font-normal text-muted-foreground" title={email}>
                {email}
              </span>
              <Badge variant="secondary" className="mt-0.5 bg-primary-surface text-primary">
                {admin ? "Admin" : "Viewer"}
              </Badge>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {admin && (
              <DropdownMenuItem asChild>
                <Link href={createHref}><Plus aria-hidden="true" className="size-4" />Tambah PO</Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem asChild>
              <Link href="/progress" target="_blank" rel="noopener noreferrer">
                <Eye aria-hidden="true" className="size-4" />
                Portal Publik
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/reset-password">Atur ulang kata sandi</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <form action={logout}>
              <DropdownMenuItem asChild>
                <button type="submit" className="w-full text-critical">
                  Keluar
                </button>
              </DropdownMenuItem>
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}

export function WorkspaceShell({
  slug,
  id,
  name,
  email,
  displayName,
  admin,
  initialSidebarMode,
  showPostLoginIntro = false,
  navSummary,
  revision,
  children,
}: {
  slug: string;
  id: string;
  name: string;
  email: string;
  displayName: string;
  admin: boolean;
  initialSidebarMode: SidebarMode;
  showPostLoginIntro?: boolean;
  navSummary: NavSummary;
  revision: number | null;
  children: React.ReactNode;
}) {
  const [sidebarMode, setSidebarMode] = useState(initialSidebarMode);
  const path = usePathname();
  const params = useSearchParams();
  const current = path.split("/")[3];
  const base = "/w/" + slug;
  const global = new URLSearchParams();
  for (const key of ["year", "plant"]) {
    const value = params.get(key);
    if (value) global.set(key, value);
  }
  const query = global.size ? "?" + global.toString() : "";
  const home = base + (admin ? "/overview" : "/viewer") + query;
  const createHref = base + "/projects/new" + query;
  const publicProgressHref = "/progress";

  const available = admin
    ? nav
    : [viewerHome, ...nav.filter((item) => item.path !== "settings" && item.path !== "overview")];

  const menu: MenuItem[] = available.map((item) => {
    let badgeCount: number | undefined;
    let badgeTone: "critical" | "warning" | "neutral" | undefined;
    if (admin && navSummary && item.path === "operations" && navSummary.alarmCount > 0) {
      badgeCount = navSummary.alarmCount;
      badgeTone = navSummary.criticalCount > 0 ? "critical" : "warning";
    } else if (admin && navSummary && item.path === "projects" && navSummary.runningCount > 0) {
      badgeCount = navSummary.runningCount;
      badgeTone = "neutral";
    }
    return {
      ...item,
      href: base + "/" + item.path + query,
      active: item.path === current,
      badgeCount,
      badgeTone,
    };
  });

  const activeItem = menu.find((item) => item.active);
  const showMobileFab =
    admin && !path.endsWith("/new") && !path.endsWith("/edit") && current !== "settings";

  function changeSidebar(next: SidebarMode) {
    setSidebarMode(next);
    document.cookie = "ajm_sidebar_mode=" + next + "; path=/; max-age=31536000; SameSite=Lax";
  }

  const skipLink = (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-3"
    >
      Lewati ke konten
    </a>
  );
  const content = (
    <main
      id="main"
      tabIndex={-1}
      className="workspace-content mx-auto grid w-full min-w-0 max-w-[1520px] content-start gap-5 px-4 pt-5 pb-8 md:gap-6 md:px-6 md:pt-6 xl:px-8"
    >
      {children}
    </main>
  );
  const actions = <WorkspaceActions email={email} displayName={displayName} admin={admin} createHref={createHref} base={base} raw={Object.fromEntries(params)} />;

  return (
    <SyncProvider id={id} slug={slug} revision={revision} role={admin ? "admin" : "viewer"}>
      {admin && showPostLoginIntro && <DashboardPostLoginIntro initialShow workspaceName={name} />}
      {admin ? (
        <SidebarProvider
          open={sidebarMode === "expanded"}
          onOpenChange={(open) => changeSidebar(open ? "expanded" : "compact")}
          data-sidebar-mode={sidebarMode}
          className="workspace-frame admin-workspace min-w-0"
          style={{ "--sidebar-width": "256px", "--sidebar-width-icon": "64px" } as React.CSSProperties}
        >
          {skipLink}
          <DesktopNavigation
            home={home}
            name={name}
            menu={menu}
            mode={sidebarMode}
            createHref={createHref}
            publicProgressHref={publicProgressHref}
            displayName={displayName}
            email={email}
          />
          <SidebarInset className="min-w-0 bg-background">
            <header className="workspace-topbar sticky top-0 z-20 border-b bg-card/95 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
              <div className="flex min-h-14 min-w-0 items-center gap-2 px-3 md:min-h-15 md:px-6">
                <SidebarTrigger
                  aria-label="Buka atau tutup navigasi"
                  className="hidden size-9 shrink-0 rounded-lg md:inline-flex lg:hidden"
                />
                <SidebarModeMenu mode={sidebarMode} onChange={changeSidebar} menu={menu} />

                <Link href={home} className="flex min-h-10 min-w-0 flex-1 items-center gap-2.5 rounded-lg md:hidden">
                  <BrandMark size="sm" />
                  <div className="grid min-w-0">
                    <span className="truncate text-sm font-semibold leading-tight">
                      {activeItem?.mobileLabel ?? name}
                    </span>
                    <span className="truncate text-[11px] leading-tight text-muted-foreground">{name}</span>
                  </div>
                </Link>

                <Breadcrumb className="hidden min-w-0 flex-1 md:block">
                  <BreadcrumbList>
                    <BreadcrumbItem>
                      <BreadcrumbLink asChild>
                        <Link href={home}>{name}</Link>
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbPage>{activeItem?.label ?? name}</BreadcrumbPage>
                    </BreadcrumbItem>
                  </BreadcrumbList>
                </Breadcrumb>

                {actions}
              </div>
            </header>
            {content}
          </SidebarInset>

          {showMobileFab && (
            <Link
              href={createHref}
              aria-label="Tambah PO"
              className="mobile-fab fixed right-4 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-[0_6px_20px_rgba(200,16,46,0.3)] transition-transform duration-150 hover:bg-primary/95 active:scale-95 md:hidden"
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
              <span>Tambah PO</span>
            </Link>
          )}

          <MobileNavigation menu={menu} />
        </SidebarProvider>
      ) : (
        <div className="workspace-frame min-h-svh min-w-0 bg-background">
          {skipLink}
          <header className="sticky top-0 z-20 border-b border-border/80 bg-card/95 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
            <div className="mx-auto flex min-h-14 max-w-[1520px] min-w-0 items-center gap-2 px-4 md:min-h-15 md:gap-4 md:px-6 xl:px-8">
              <Link href={home} className="flex min-h-10 min-w-0 flex-1 items-center gap-2.5 rounded-lg font-semibold md:flex-none">
                <BrandMark size="sm" />
                <span className="truncate">{name}</span>
              </Link>
              <nav aria-label="Navigasi Viewer" className="hidden min-w-0 flex-1 flex-wrap items-center gap-1 md:flex">
                {menu.map(({ path, label, mobileLabel, href, active }) => (
                  <Link
                    key={path}
                    href={href}
                    aria-label={label}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-9 items-center rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors duration-150",
                      active ? "bg-running-surface font-semibold text-running" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {mobileLabel}
                  </Link>
                ))}
              </nav>
              {actions}
            </div>
          </header>
          {content}
          <MobileNavigation menu={menu} />
        </div>
      )}
    </SyncProvider>
  );
}
