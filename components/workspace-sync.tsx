"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { CloudOff, RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Sync = { connected: boolean; online: boolean; last: string | null };
const SyncContext = createContext<Sync>({ connected: false, online: true, last: null });

type SyncProps = { id: string; slug: string; revision: number | null; role: "admin" | "viewer"; children: React.ReactNode };

function SyncConnection({ id, slug, revision, role, children }: SyncProps) {
  const [state, setState] = useState<Sync>({ connected: false, online: true, last: null });
  const router = useRouter();
  const cache = useQueryClient();
  const renderedRevision = useRef(revision);
  useEffect(() => { renderedRevision.current = revision; }, [revision]);

  useEffect(() => {
    let active = true;
    let inFlight = false;
    let forceRequested = false;
    let timer: ReturnType<typeof setTimeout>;
    let bootTimer: ReturnType<typeof setTimeout> | undefined;
    let check: ReturnType<typeof setInterval> | undefined;
    let midnight: ReturnType<typeof setInterval> | undefined;
    let cleanupChannel: (() => void) | undefined;

    const refresh = (force = false) => {
      forceRequested ||= force;
      clearTimeout(timer);
      timer = setTimeout(async () => {
        if (!active || !navigator.onLine) return;
        if (inFlight) { refresh(); return; }
        const forceReload = forceRequested;
        forceRequested = false;
        inFlight = true;
        try {
          const res = await fetch("/api/w/" + slug + "/session", { cache: "no-store" });
          if (!active) return;
          if (res.status === 401 || res.status === 403) {
            cache.clear();
            router.replace(res.status === 401 ? "/login" : "/access-denied");
          } else if (res.ok) {
            const snapshot: { role: string; revision: number | null } = await res.json();
            if (!active) return;
            if (forceReload || (snapshot.revision !== null && snapshot.revision !== renderedRevision.current) || snapshot.role !== role) {
              await cache.invalidateQueries({ queryKey: ["workspace", id] });
              if (!active) return;
              router.refresh();
            }
            setState((previous) => ({ ...previous, last: new Date().toISOString() }));
          } else {
            setState((previous) => ({ ...previous, connected: false }));
          }
        } catch {
          if (active) setState((previous) => ({ ...previous, connected: false }));
        } finally {
          inFlight = false;
        }
      }, 175);
    };

    const connectivity = () => {
      setState((previous) => ({ ...previous, online: navigator.onLine }));
      if (navigator.onLine) refresh(false);
    };
    const onFocus = () => {
      // Only refresh if revision actually changed so prefetched Router Cache stays instant
      if (navigator.onLine) refresh(false);
    };
    const refetch = () => refresh(true);

    const startRealtime = () => {
      if (!active) return;
      const db = createClient();
      const channel = db
        .channel("po:" + id)
        .on("postgres_changes", { event: "*", schema: "public", table: "projects", filter: "workspace_id=eq." + id }, refetch)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "project_documents", filter: "workspace_id=eq." + id }, refetch)
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "project_documents", filter: "workspace_id=eq." + id }, refetch)
        .on("postgres_changes", { event: "*", schema: "public", table: "workspace_revisions", filter: "workspace_id=eq." + id }, refetch)
        .subscribe((status) => {
          if (!active) return;
          setState((previous) => ({ ...previous, connected: status === "SUBSCRIBED" }));
          if (status === "SUBSCRIBED") refresh(false);
        });
      cleanupChannel = () => { void db.removeChannel(channel); };
      check = setInterval(() => {
        if (document.visibilityState === "visible") refresh(false);
      }, 60000);
      midnight = setInterval(() => {
        const now = new Date();
        if ((now.getUTCHours() + 7) % 24 === 0 && now.getUTCMinutes() === 0) refresh(true);
      }, 30000);
    };

    window.addEventListener("online", connectivity);
    window.addEventListener("offline", connectivity);
    window.addEventListener("focus", onFocus);

    // Defer Realtime WebSocket & session check until idle so initial paint / TBT stays 0ms
    const ric = (window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    }).requestIdleCallback;
    let idleHandle: number | undefined;
    if (typeof ric === "function") {
      idleHandle = ric(startRealtime, { timeout: 1200 });
    } else {
      bootTimer = setTimeout(startRealtime, 800);
    }

    return () => {
      active = false;
      clearTimeout(timer);
      if (bootTimer) clearTimeout(bootTimer);
      if (idleHandle !== undefined) {
        (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(idleHandle);
      }
      if (check) clearInterval(check);
      if (midnight) clearInterval(midnight);
      window.removeEventListener("online", connectivity);
      window.removeEventListener("offline", connectivity);
      window.removeEventListener("focus", onFocus);
      cleanupChannel?.();
    };
  }, [cache, id, role, router, slug]);

  return (
    <SyncContext.Provider value={state}>
      {!state.online && (
        <div role="status" className="border-b bg-bap-surface px-4 py-2 text-xs font-medium text-bap">
          Koneksi terputus. Perubahan belum dapat disimpan hingga tersambung kembali.
        </div>
      )}
      {children}
    </SyncContext.Provider>
  );
}

export function SyncProvider({ children, ...props }: SyncProps) {
  const [cache] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={cache}>
      <SyncConnection {...props}>
        {children}
      </SyncConnection>
    </QueryClientProvider>
  );
}
export function useOnline() {
  return useContext(SyncContext).online;
}

export function SyncStatus() {
  const { connected, online, last } = useContext(SyncContext);
  const synced = online && connected && Boolean(last);
  const label = !online ? "Offline" : synced ? "Tersinkron" : last ? "Menyambung" : "Sinkronisasi";
  const time =
    last &&
    new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(
      new Date(last),
    );
  const fullLabel = label + (time ? " · " + time + " WIB" : "");
  const Icon = !online ? CloudOff : RefreshCw;

  return (
    <span
      role="status"
      title={fullLabel}
      aria-label={fullLabel}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        !online
          ? "border-bap/30 bg-bap-surface text-bap"
          : synced
            ? "border-paid/25 bg-paid-surface text-paid"
            : "border-border bg-muted text-muted-foreground",
      )}
    >
      {synced ? (
        <span className="size-2 shrink-0 rounded-full bg-paid" aria-hidden="true" />
      ) : (
        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      <span className="hidden lg:inline">{fullLabel}</span>
    </span>
  );
}
