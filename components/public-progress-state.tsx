import Link from "next/link";
import { ArrowLeft, Database, Lock, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ThemeToggle } from "@/components/appearance";

export function PublicProgressState({
  status,
  workspaceName,
}: {
  status: "DISABLED" | "NOT_FOUND" | "MIGRATION_PENDING";
  workspaceName?: string;
}) {
  const copy =
    status === "DISABLED"
      ? {
          Icon: Lock,
          title: "Portal Progres Publik Dinonaktifkan",
          body: `Admin ${workspaceName ?? "workspace ini"} menonaktifkan akses publik tanpa login. Silakan masuk dengan akun terdaftar untuk melihat progres.`,
        }
      : status === "MIGRATION_PENDING"
        ? {
            Icon: Database,
            title: "Portal Progres Menunggu Upgrade Database",
            body: "Migrasi database public viewer (20261208190000_public_viewer.sql) belum diterapkan di Supabase. Jalankan migrasi tersebut agar portal publik langsung aktif.",
          }
        : {
            Icon: ShieldAlert,
            title: "Workspace Progres Tidak Ditemukan",
            body: "Tautan portal progres yang Anda buka tidak tersedia atau tidak aktif.",
          };

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b bg-card/90 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-semibold">
            <span className="grid size-9 place-items-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
              AJM
            </span>
            <span className="text-sm font-bold">AJM Monitoring</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-lg flex-1 items-center justify-center px-4 py-12">
        <Card className="card-surface w-full items-center gap-3 p-6 text-center sm:p-8">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary-surface text-primary">
            <copy.Icon aria-hidden="true" className="size-6" />
          </span>
          <h1 className="text-xl font-bold">{copy.title}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{copy.body}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2.5">
            <Button asChild variant="outline" className="min-h-11 rounded-lg">
              <Link href="/">
                <ArrowLeft aria-hidden="true" className="size-4" />
                Beranda
              </Link>
            </Button>
            <Button asChild className="min-h-11 rounded-lg">
              <Link href="/login">
                <Lock aria-hidden="true" className="size-4" />
                Login Admin
              </Link>
            </Button>
          </div>
        </Card>
      </main>
    </div>
  );
}
