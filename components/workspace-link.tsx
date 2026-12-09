"use client";

import Link, { useLinkStatus } from "next/link";
import { useState, type ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { useAdminPreviewPath } from "@/components/admin-preview-context";
import { isShortAdminPath } from "@/lib/admin-paths";

function PendingHint() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span role="status" className="pointer-events-none absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-primary">
      <span className="sr-only">Memuat halaman…</span>
    </span>
  ) : null;
}

// Warm only the page the user intends to open, including links inside cards.
export function WorkspaceLink({ href, children, className, onClick, onMouseEnter, onFocus, onTouchStart, prefetch, ...props }: ComponentProps<typeof Link>) {
  const [intent, setIntent] = useState<string>();
  const previewPath = useAdminPreviewPath();
  const destination = typeof href === "string" ? previewPath(href) : undefined;
  // The intercepted PO detail route can treat "new" as an ID during soft navigation.
  // Enter creation through its canonical page from every shared create link.
  const canonicalCreate = destination !== undefined && (/^\/(?:w|cobaadmin[23]?)\/[^/]+\/projects\/new\/?(?:[?#]|$)/.test(destination) || /^\/po\/new\/?(?:[?#]|$)/.test(destination));
  function warm() {
    if (canonicalCreate) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? "")) return;
    const page = (destination !== undefined && isShortAdminPath(destination)) || destination?.startsWith("/w/") || destination?.startsWith("/cobaadmin/") || destination?.startsWith("/cobaadmin2/") || destination?.startsWith("/cobaadmin3/") || destination === "/progress" || destination?.startsWith("/progress/");
    if (page && !props.target && props.download === undefined) setIntent(destination);
  }
  return (
    <Link
      {...props}
      href={destination ?? href}
      className={cn("relative", className)}
      prefetch={canonicalCreate ? false : (prefetch ?? (intent === destination && destination !== undefined))}
      onClick={event => {
        onClick?.(event);
        if (!canonicalCreate || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || (props.target && props.target !== "_self") || props.download !== undefined) return;
        event.preventDefault();
        window.location.assign(destination!);
      }}
      onMouseEnter={event => { onMouseEnter?.(event); warm(); }}
      onFocus={event => { onFocus?.(event); warm(); }}
      onTouchStart={event => { onTouchStart?.(event); warm(); }}
    >
      {children}
      <PendingHint />
    </Link>
  );
}
