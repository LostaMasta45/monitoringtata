"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowRight, Eye } from "lucide-react";
import { submitAuth } from "@/lib/auth-actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/appearance";

const labels = {
  login: { title: "Masuk ke Dashboard Admin", detail: "Gunakan akun yang diundang oleh Admin AJM.", submit: "Masuk" },
  recover: { title: "Atur ulang kata sandi", detail: "Masukkan email yang terdaftar untuk menerima tautan pemulihan.", submit: "Kirim tautan pemulihan" },
  update: { title: "Buat kata sandi baru", detail: "Gunakan minimal 8 karakter.", submit: "Simpan kata sandi" },
};

export function AuthScreen({ mode, next, issue }: { mode: keyof typeof labels; next?: string; issue?: string }) {
  const [state, action, pending] = useActionState(submitAuth, { message: "" });
  const label = labels[mode];
  return (
    <main className="grid min-h-svh place-items-center bg-background px-4 py-12">
      <div className="w-full max-w-[420px]">
        <div className="mb-6 flex items-center gap-3 font-semibold">
          <Link href="/" className="flex flex-1 items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-lg bg-primary text-xs font-bold tracking-tight text-primary-foreground shadow-xs">
              AJM
            </span>
            <span className="font-bold tracking-tight">AJM Monitoring</span>
          </Link>
          <ThemeToggle />
        </div>
        <Card className="card-surface gap-5 py-6">
          <CardHeader>
            <h1>{label.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{label.detail}</p>
          </CardHeader>
          <CardContent>
            <form action={action} className="grid gap-4">
              <input type="hidden" name="mode" value={mode} />
              <input type="hidden" name="next" value={next ?? "/"} />
              {mode !== "update" && (
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input className="h-11 rounded-lg" id="email" name="email" type="email" autoComplete="email" required />
                </div>
              )}
              {mode !== "recover" && (
                <div className="grid gap-2">
                  <Label htmlFor="password">{mode === "update" ? "Kata sandi baru" : "Kata sandi"}</Label>
                  <Input
                    className="h-11 rounded-lg"
                    id="password"
                    name="password"
                    type="password"
                    autoComplete={mode === "update" ? "new-password" : "current-password"}
                    minLength={mode === "update" ? 8 : undefined}
                    required
                  />
                </div>
              )}
              {(state.message || issue) && (
                <p role="status" className={state.ok ? "text-sm text-paid" : "text-sm text-critical"}>
                  {state.message || issue}
                </p>
              )}
              <Button className="min-h-11 rounded-lg font-semibold" disabled={pending}>
                {pending ? "Memproses…" : label.submit}
              </Button>
            </form>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <Link
                className="inline-flex min-h-10 items-center text-sm font-medium text-primary underline-offset-4 hover:underline"
                href={mode === "login" ? "/reset-password" : "/login"}
              >
                {mode === "login" ? "Lupa kata sandi?" : "Kembali ke halaman masuk"}
              </Link>
            </div>
          </CardContent>
        </Card>

        <div className="mt-4 rounded-xl border bg-card/80 p-3.5 text-center">
          <p className="text-xs text-muted-foreground">Ingin memantau progres proyek tanpa akun?</p>
          <Link
            href="/progress"
            className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-running hover:underline"
          >
            <Eye aria-hidden="true" className="size-3.5" />
            Buka Portal Progres Publik (/progress)
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>
    </main>
  );
}
