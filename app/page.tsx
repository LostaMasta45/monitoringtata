import Link from "next/link";
import { ArrowRight, BarChart3, Clock3, Factory, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/appearance";

export const metadata = {
  title: "Segera Hadir | AJM",
  description: "Website utama AJM sedang disiapkan. Pantau progres proyek secara real-time di Portal Progres.",
};

const highlights = [
  {
    title: "Progres Real-Time",
    body: "Persentase pekerjaan, tahapan PO, dan target BAP tersaji langsung.",
    icon: BarChart3,
    tone: "bg-running-surface text-running",
  },
  {
    title: "Cakupan Multi-Plant",
    body: "Filter cepat per lokasi plant dan tahun PO dalam satu tampilan.",
    icon: Factory,
    tone: "bg-paid-surface text-paid",
  },
  {
    title: "Akses Publik Hanya-Baca",
    body: "Buka /progress tanpa login, responsif di desktop maupun ponsel.",
    icon: ShieldCheck,
    tone: "bg-invoicing-surface text-invoicing",
  },
] as const;

export default function Home() {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border/80 bg-card/85 backdrop-blur-lg pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-semibold">
            <span className="grid size-9 place-items-center rounded-lg bg-primary text-xs font-bold tracking-tight text-primary-foreground shadow-xs">
              AJM
            </span>
            <div className="grid leading-tight">
              <span className="text-sm font-bold tracking-tight">AJM Monitoring</span>
              <span className="text-[11px] font-normal text-muted-foreground">Project &amp; PO Control</span>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="outline" size="sm" className="h-9 rounded-lg">
              <Link href="/login">
                <Lock aria-hidden="true" className="size-3.5" />
                Login Admin
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-8 px-4 py-12 sm:px-6 sm:py-16">
        <section className="mx-auto grid max-w-2xl justify-items-center gap-4 text-center">
          <Badge variant="outline" className="gap-1.5 rounded-full border-primary/25 bg-primary-surface px-3 py-1 text-xs font-medium text-primary">
            <Clock3 aria-hidden="true" className="size-3.5" />
            Coming Soon
          </Badge>

          <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl md:text-5xl">
            Website Utama AJM <span className="text-primary">Segera Hadir</span>
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Sementara halaman utama disiapkan, pantau status PO dan progres pekerjaan secara langsung melalui Portal Progres publik.
          </p>

          <div className="mt-2 flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row">
            <Button asChild size="lg" className="h-11 rounded-lg px-6 text-sm font-semibold">
              <Link href="/progress">
                Buka Portal Progres
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-11 rounded-lg px-6 text-sm font-semibold">
              <Link href="/login">
                <ShieldCheck aria-hidden="true" className="size-4" />
                Dashboard Admin
              </Link>
            </Button>
          </div>
        </section>

        <section aria-label="Layanan aktif" className="grid gap-4 sm:grid-cols-3">
          {highlights.map(({ title, body, icon: Icon, tone }) => (
            <Card key={title} className="card-surface gap-3 py-5">
              <CardHeader className="gap-2.5 pb-0">
                <span className={`grid size-9 place-items-center rounded-lg ${tone}`}>
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <CardTitle className="text-sm font-semibold">{title}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs leading-relaxed text-muted-foreground">{body}</CardContent>
            </Card>
          ))}
        </section>
      </main>

      <footer className="border-t bg-card/60 py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:px-6">
          <span>© {new Date().getFullYear()} AJM Monitoring</span>
          <div className="flex items-center gap-4">
            <Link href="/progress" className="font-medium text-foreground hover:text-primary hover:underline">
              Portal Progres
            </Link>
            <Link href="/login" className="hover:text-foreground hover:underline">
              Admin Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
