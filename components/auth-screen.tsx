"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Check, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { submitAuth } from "@/lib/auth-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/appearance";
import { useEmailAuthBridge } from "@/components/use-email-auth-bridge";
import "./auth-screen.css";

const labels = {
  login: { title: "Masuk ke dashboard", detail: "Kelola PO, pantau pekerjaan, dan tindak lanjuti proyek AJM.", submit: "Masuk ke dashboard" },
  recover: { title: "Pulihkan akses akun", detail: "Kami akan mengirim tautan untuk membuat kata sandi baru ke email yang terdaftar.", submit: "Kirim tautan pemulihan" },
  update: { title: "Buat kata sandi baru", detail: "Gunakan kata sandi yang mudah Anda ingat dan sulit ditebak.", submit: "Simpan kata sandi" },
};

export function AuthScreen({ mode, next, issue, email, invite = false }: {
  mode: keyof typeof labels; next?: string; issue?: string; email?: string; invite?: boolean;
}) {
  const [state, action, pending] = useActionState(submitAuth, { message: "" });
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const bridge = useEmailAuthBridge(next ?? "/");
  const label = labels[mode];
  const activating = mode === "update" && invite;
  const matched = confirmation.length > 0 && confirmation === password;
  const Icon = mode === "recover" ? Mail : mode === "update" ? ShieldCheck : LockKeyhole;
  return <main className="auth-workspace" data-auth-theme="graphite-amber">
    <div className="auth-frame">
      <header className="auth-brandbar"><Link href="/" className="auth-brand"><span>AJM</span><div><strong>AJM Monitoring</strong><small>PO & Project Workspace</small></div></Link><ThemeToggle /></header>
      <section className="auth-panel" aria-labelledby="auth-title">
        <div className="auth-heading"><span className="auth-heading-icon"><Icon aria-hidden="true" className="size-5" /></span><h1 id="auth-title">{activating ? "Aktifkan akun Anda" : label.title}</h1><p>{activating ? "Undangan Anda sudah diverifikasi. Buat kata sandi untuk mulai menggunakan akun AJM." : label.detail}</p></div>
        {email && mode === "update" && <div className="auth-verified-email"><Mail aria-hidden="true" className="size-4" /><span>{email}</span><Check aria-label="Email terverifikasi" className="size-4" /></div>}
        <form action={action} className="auth-form">
          <input type="hidden" name="mode" value={mode} /><input type="hidden" name="next" value={next ?? "/"} />
          {mode !== "update" && <div className="auth-field"><Label htmlFor="email">Alamat email</Label><Input id="email" name="email" type="email" autoComplete="email" placeholder="nama@perusahaan.com" maxLength={254} required /></div>}
          {mode !== "recover" && <div className="auth-field"><div className="auth-label-row"><Label htmlFor="password">{mode === "update" ? "Kata sandi baru" : "Kata sandi"}</Label>{mode === "login" && <Link href="/reset-password">Lupa kata sandi?</Link>}</div><div className="auth-password"><Input id="password" name="password" type={visible ? "text" : "password"} autoComplete={mode === "update" ? "new-password" : "current-password"} minLength={mode === "update" ? 8 : undefined} maxLength={256} required value={password} onChange={event => setPassword(event.target.value)} /><button type="button" aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} aria-pressed={visible} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}</button></div>{mode === "update" && <p className="auth-field-help">Minimal 8 karakter. Kombinasikan huruf dan angka.</p>}</div>}
          {mode === "update" && <div className="auth-field"><Label htmlFor="passwordConfirm">Ulangi kata sandi baru</Label><Input id="passwordConfirm" name="passwordConfirm" type={visible ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={256} required value={confirmation} onChange={event => setConfirmation(event.target.value)} aria-invalid={confirmation.length > 0 && !matched} aria-describedby="password-match" /><p id="password-match" className={"auth-field-help" + (matched ? " auth-match" : "")} aria-live="polite">{confirmation ? matched ? "Kedua kata sandi sudah sama." : "Kedua kata sandi belum sama." : "Ketik kembali kata sandi untuk memastikan tidak ada salah ketik."}</p></div>}
          {bridge.verifying ? <p role="status" className="auth-field-help">Memverifikasi tautan dan menyiapkan akun…</p> : (state.message || bridge.error || issue) && <p role={state.ok ? "status" : "alert"} className={"auth-message" + (state.ok ? " auth-message-success" : "")}>{state.message || bridge.error || issue}</p>}
          <Button className="auth-submit" disabled={pending || bridge.verifying || (mode === "update" && confirmation.length > 0 && !matched)}>{pending || bridge.verifying ? "Memproses…" : activating ? "Aktifkan dan masuk" : label.submit}{!pending && !bridge.verifying && <ArrowRight aria-hidden="true" className="size-4" />}</Button>
        </form>
        {mode !== "login" && <Link className="auth-back" href="/login">Kembali ke halaman masuk</Link>}
        <div className="auth-panel-note"><ShieldCheck aria-hidden="true" className="size-4" /><span>{mode === "update" ? "Kata sandi dibuat oleh Anda dan tidak dikirim melalui email." : "Akses diberikan melalui undangan Admin AJM."}</span></div>
      </section>
      <footer className="auth-footer"><span>Hanya ingin memantau pekerjaan?</span><Link href="/progress">Buka portal progres<ArrowRight aria-hidden="true" className="size-3.5" /></Link></footer>
    </div>
  </main>;
}
