"use client";

import { useRef, useState } from "react";
import { Download, FileSpreadsheet, FileText, ImageIcon, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { urlFilters, type Search } from "@/lib/domain-display";

const formats = [
  { value: "pdf", label: "PDF", description: "Dokumen tajam, siap cetak", Icon: FileText },
  { value: "png", label: "PNG", description: "Gambar tanpa kehilangan kualitas", Icon: ImageIcon },
  { value: "jpeg", label: "JPEG", description: "Gambar dengan ukuran lebih kecil", Icon: ImageIcon },
  { value: "csv", label: "CSV", description: "Data lengkap untuk spreadsheet", Icon: FileSpreadsheet },
] as const;
type Format = (typeof formats)[number]["value"];

export function ReportDownload({ base, raw = {}, projectId, disabled = false, compact = false }: {
  base: string; raw?: Search; projectId?: string; disabled?: boolean; compact?: boolean;
}) {
  const [busy, setBusy] = useState<Format>();
  const downloading = useRef(false);

  async function download(format: Format) {
    if (downloading.current) return;
    downloading.current = true;
    setBusy(format);
    try {
      const search = new URLSearchParams(urlFilters(raw, { page: null, size: null, view: null }));
      if (projectId) search.set("project", projectId);
      const url = base.replace("/w/", "/api/w/") + "/exports/" + format + (search.size ? "?" + search : "");
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error?.message ?? "Laporan gagal diunduh. Coba lagi.");
      }
      if (!(response.headers.get("content-type") ?? "").match(/^(application\/(pdf|zip)|image\/(png|jpeg)|text\/csv)/)) {
        throw new Error("Sesi berakhir. Masuk kembali untuk mengunduh laporan.");
      }
      const blob = await response.blob();
      const filename = response.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1] ?? "ajm-laporan." + format;
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl; anchor.download = filename;
      document.body.append(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
      const pages = Number(response.headers.get("x-report-pages"));
      toast.success(pages > 1 ? `Laporan ${pages} halaman diunduh dalam ZIP.` : "Laporan berhasil diunduh.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Koneksi terputus. Coba lagi.");
    } finally {
      downloading.current = false;
      setBusy(undefined);
    }
  }

  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button type="button" variant="outline" className={compact ? "size-10 shrink-0 rounded-lg p-0" : "min-h-11 rounded-lg"} disabled={disabled || Boolean(busy)} aria-label={busy ? "Menyiapkan laporan " + busy.toUpperCase() : "Unduh laporan"} aria-busy={Boolean(busy)}>
        {busy ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" /> : <Download aria-hidden="true" className="size-4" />}
        {!compact && (busy ? "Menyiapkan " + busy.toUpperCase() + "…" : "Unduh Laporan")}
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-72 max-w-[calc(100vw-2rem)]">
      <DropdownMenuLabel>{projectId ? "Laporan PO ini" : "Laporan sesuai filter"}</DropdownMenuLabel>
      <DropdownMenuSeparator />
      {formats.map(({ value, label, description, Icon }) => <DropdownMenuItem key={value} className="min-h-14 gap-3" onSelect={() => void download(value)}>
        <Icon aria-hidden="true" className="size-4" />
        <span className="grid gap-0.5"><span className="font-medium">{label}</span><span className="text-xs text-muted-foreground">{description}</span></span>
      </DropdownMenuItem>)}
      <DropdownMenuSeparator />
      <p className="px-2 py-1.5 text-xs leading-5 text-muted-foreground">Gambar beberapa halaman diunduh sebagai ZIP. Seluruh data tetap disertakan.</p>
    </DropdownMenuContent>
  </DropdownMenu>;
}
