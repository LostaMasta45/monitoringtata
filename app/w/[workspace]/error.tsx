"use client";
import { Button } from "@/components/ui/button";

export default function WorkspaceError({reset}: {reset:()=>void}) {
  return <section role="alert" className="mx-auto my-16 max-w-lg p-4">
    <h1>Data workspace gagal dimuat</h1>
    <p className="mt-2 text-muted-foreground">Periksa koneksi dan coba lagi.</p>
    <Button className="mt-4 min-h-11" onClick={reset}>Coba lagi</Button>
  </section>;
}
