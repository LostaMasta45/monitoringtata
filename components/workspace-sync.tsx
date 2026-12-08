"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { CloudOff, RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Sync = { connected: boolean; online: boolean; last: string | null };
const SyncContext = createContext<Sync>({ connected: false, online: true, last: null });

function SyncConnection({ id, slug, children }: { id: string; slug: string; children: React.ReactNode }) {
  const [state, setState] = useState<Sync>({ connected: false, online: true, last: null });
  const router = useRouter();
  const cache = useQueryClient();

  useEffect(() => {
    const db = createClient();
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = (reload = true) => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        if (!active || !navigator.onLine) return;
        try {
          const res = await fetch("/api/w/" + slug + "/session", { cache: "no-store" });
          if (!active) return;
          if (res.status === 401 || res.status === 403) {
            cache.clear();
            router.replace(res.status === 401 ? "/login" : "/access-denied");
          } else if (res.ok) {
            if (!reload) return;
            await cache.invalidateQueries({ queryKey: ["workspace", id] });
            if (!active) return;
            router.refresh();
            setState((previous) => ({ ...previous, last: new Date().toISOString() }));
          } else {
            setState((previous) => ({ ...previous, connected: false }));
          }
        } catch {
          if (active) setState((previous) => ({ ...previous, connected: false }));
        }
      }, 175);
    };
    const connectivity = () => {
      setState((previous) => ({ ...previous, online: navigator.onLine }));
      if (navigator.onLine) refresh();
    };
    const refetch = () => refresh();
    const channel = db
      .channel("po:" + id)
      .on("postgres_changes", { event: "*", schema: "public", table: "projects", filter: "workspace_id=eq." + id }, refetch)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "project_documents", filter: "workspace_id=eq." + id }, refetch)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "project_documents", filter: "workspace_id=eq." + id }, refetch)
      .on("postgres_changes", { event: "*", schema: "public", table: "workspace_revisions", filter: "workspace_id=eq." + id }, refetch)
      .subscribe((status) => {
        if (!active) return;
        setState((previous) => ({ ...previous, connected: status === "SUBSCRIBED" }));
        if (status === "SUBSCRIBED") refresh();
      });
    const check = setInterval(() => refresh(false), 60000);
    const midnight = setInterval(() => {
      const now = new Date();
      if ((now.getUTCHours() + 7) % 24 === 0 && now.getUTCMinutes() === 0) refresh();
    }, 30000);
    window.addEventListener("online", connectivity);
    window.addEventListener("offline", connectivity);
    window.addEventListener("focus", refetch);
    connectivity();
    return () => {
      active = false;
      clearTimeout(timer);
      clearInterval(check);
      clearInterval(midnight);
      window.removeEventListener("online", connectivity);
      window.removeEventListener("offline", connectivity);
      window.removeEventListener("focus", refetch);
      void db.removeChannel(channel);
    };
  }, [cache, id, router, slug]);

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

export function SyncProvider({ id, slug, children }: { id: string; slug: string; children: React.ReactNode }) {
  const [cache] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={cache}>
      <SyncConnection id={id} slug={slug}>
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
