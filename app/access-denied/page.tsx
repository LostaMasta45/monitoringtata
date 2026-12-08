import { Button } from "@/components/ui/button";
import { logout } from "@/lib/auth-actions";

export default function AccessDenied() {
  return <main className="grid min-h-svh place-content-center gap-4 px-4">
    <h1>Akses workspace ditolak</h1>
    <p className="text-muted-foreground">Hubungi Admin AJM untuk memeriksa undangan atau hak akses akun Anda.</p>
    <form action={logout}><Button variant="outline" className="min-h-11">Kembali ke halaman masuk</Button></form>
  </main>;
}
