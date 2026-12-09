"use client";

import Link, { useLinkStatus } from "next/link";
import { useState, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

function PendingHint() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span role="status" className="pointer-events-none absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-primary">
      <span className="sr-only">Memuat halaman…</span>
    </span>
  ) : null;
}

// Warm only the page the user intends to open, including links inside cards.
export function WorkspaceLink({ href, children, className, onMouseEnter, onFocus, onTouchStart, prefetch, ...props }: ComponentProps<typeof Link>) {
  const [intent, setIntent] = useState<string>();
  const destination = typeof href === "string" ? href : undefined;
  function warm() {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? "")) return;
    const page = destination?.startsWith("/w/") || destination === "/progress" || destination?.startsWith("/progress/");
    if (page && !props.target && props.download === undefined) setIntent(destination);
  }
  return (
    <Link
      {...props}
      href={href}
      className={cn("relative", className)}
      prefetch={prefetch ?? (intent === destination && destination !== undefined)}
      onMouseEnter={event => { onMouseEnter?.(event); warm(); }}
      onFocus={event => { onFocus?.(event); warm(); }}
      onTouchStart={event => { onTouchStart?.(event); warm(); }}
    >
      {children}
      <PendingHint />
    </Link>
  );
}
