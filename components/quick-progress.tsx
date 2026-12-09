"use client";

import { WorkspaceLink as Link } from "@/components/workspace-link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Plus, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NextStage } from "@/components/project-mutations";
import { useOnline } from "@/components/workspace-sync";
import type { Project } from "@/lib/domain";
import { saveProject } from "@/lib/project-actions";

export function QuickProgress({
  slug,
  project,
  detailHref,
}: {
  slug: string;
  project: Project;
  detailHref?: string;
}) {
  const router = useRouter();
  const online = useOnline();
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [next, setNext] = useState(String(project.progress));
  const [conflict, setConflict] = useState(false);

  async function update(progress: number) {
    if (!online || pending) return;
    setPending(true);
    setError("");
    setConflict(false);
    try {
      const res = await saveProject(slug, {
        operation: "progress",
        id: project.id,
        expected: project.version,
        payload: { progress },
      });
      if (!res.ok) {
        setError(res.error.message);
        if (res.error.code === "CONFLICT") {
          setConflict(true);
          router.refresh();
        }
        return;
      }
      toast.success("Progres tersimpan · " + progress + "%");
      setOpen(false);
      router.refresh();
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {project.progress < 100 && (
            <Button
              size="sm"
              variant="outline"
              className="h-8 gap-1 rounded-lg border-running/30 bg-running-surface px-2.5 text-xs font-semibold text-running hover:bg-running hover:text-white"
              disabled={pending || !online}
              onClick={() => void update(Math.min(100, project.progress + 10))}
            >
              <Plus aria-hidden="true" className="size-3.5" />
              10%
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium"
            disabled={pending || !online}
            onClick={() => {
              setNext(String(project.progress));
              setError("");
              setConflict(false);
              setOpen(true);
            }}
          >
            <SlidersHorizontal aria-hidden="true" className="size-3.5 text-muted-foreground" />
            Edit
          </Button>
          {project.progress === 100 && <NextStage slug={slug} project={project} />}
        </div>

        {detailHref && (
          <Button asChild size="sm" variant="ghost" className="h-8 gap-1 rounded-lg px-2 text-xs font-semibold text-primary">
            <Link href={detailHref}>
              Detail
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </Button>
        )}
      </div>

      {!open && error && (
        <p role="alert" className="text-xs text-critical">
          {error}
        </p>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Progres</DialogTitle>
            <DialogDescription>
              {project.po_number} · Saat ini {project.progress}%
            </DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void update(Number(next));
            }}
          >
            <label className="grid gap-2 text-sm font-medium">
              Progres lapangan (%)
              <Input type="number" min={0} max={100} value={next} required onChange={(e) => setNext(e.target.value)} />
            </label>
            {error && (
              <p role="alert" className="text-xs text-critical">
                {error}
              </p>
            )}
            {conflict && (
              <Button type="button" variant="outline" size="sm" onClick={() => setConflict(false)}>
                Terapkan draf setelah meninjau progres tersimpan
              </Button>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button disabled={pending || !online || conflict}>{pending ? "Menyimpan…" : "Simpan"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
