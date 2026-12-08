"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PublicSyncBadge({ slug, initialRevision }: { slug: string; initialRevision: number }) {
  const router = useRouter();
  const revRef = useRef(initialRevision);
  const [refreshing, setRefreshing] = useState(false);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);

  useEffect(() => {
    revRef.current = initialRevision;
  }, [initialRevision]);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      if (!active || document.visibilityState !== "visible" || !navigator.onLine) return;
      try {
        const res = await fetch(`/api/public/${slug}/revision`, { cache: "no-store" });
        if (!active || !res.ok) return;
        const json = (await res.json()) as { ok?: boolean; revision?: number; checkedAt?: string };
        if (json.checkedAt) setCheckedAt(json.checkedAt);
        if (typeof json.revision === "number" && json.revision !== revRef.current) {
          revRef.current = json.revision;
          router.refresh();
        }
      } catch {
        // Silent retry on next interval
      }
    };

    const timer = setInterval(() => void poll(), 45_000);
    const onFocus = () => void poll();
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [router, slug]);

  function manualRefresh() {
    setRefreshing(true);
    router.refresh();
    setCheckedAt(new Date().toISOString());
    setTimeout(() => setRefreshing(false), 600);
  }

  const time =
    checkedAt &&
    new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(
      new Date(checkedAt),
    );

  return (
    <div className="flex items-center gap-1.5">
      <span
        className="hidden items-center gap-1.5 rounded-full border border-paid/25 bg-paid-surface px-2.5 py-1 text-xs font-medium text-paid sm:inline-flex"
        title={time ? `Diperbarui ${time} WIB` : "Pemantauan langsung"}
      >
        <span className="size-2 rounded-full bg-paid" aria-hidden="true" />
        <span>Live{time ? ` · ${time} WIB` : ""}</span>
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={manualRefresh}
        aria-label="Segarkan data progres"
        title="Segarkan data progres"
        className="size-10 rounded-lg"
      >
        <RefreshCw aria-hidden="true" className={cn("size-4", refreshing && "animate-spin")} />
      </Button>
    </div>
  );
}
