"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, HardHat, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { submitAuth } from "@/lib/auth-actions";
import { ThemeToggle } from "@/components/appearance";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ConstructionScene } from "./construction-scene";
import { useEmailAuthBridge } from "@/components/use-email-auth-bridge";

export function V2LoginScreen({ mode, next, issue, loginPath = "/cobalogin2", progressPath = "/cobaprogress2", email, invite = false }: { mode: "login" | "recover" | "update"; next: string; issue?: string; loginPath?: string; progressPath?: string; email?: string; invite?: boolean }) {
  const [state, action, pending] = useActionState(submitAuth, { message: "" });
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const bridge = useEmailAuthBridge(next);
  const recover = mode === "recover";
  const update = mode === "update";
  const mismatch = update && confirmation.length > 0 && confirmation !== password;
  return <main className="v2-login-page" data-auth-mode={mode}>
    <section className="v2-login-side">
      <header className="v2-preview-brandbar"><Link href={progressPath} className="v2-preview-brand"><span className="v2-brand-mark"><HardHat size={23} aria-hidden="true" /></span><span><strong>AJM<span className="v2-brand-light"> Monitoring</span></strong><small>PROJECT WORKSPACE</small></span></Link><ThemeToggle /></header>
      <div className="v2-login-form-wrap">
        <div className="v2-login-icon">{recover ? <Mail size={22} /> : update ? <ShieldCheck size={22} /> : <LockKeyhole size={22} />}</div>
        <span className="v2-eyebrow">RUANG KERJA TIM AJM</span>
        <h1>{recover ? "Kembali terhubung." : update ? invite ? "Siapkan akses Anda." : "Kata sandi baru." : <>Selamat datang<br />kembali.</>}</h1>
        <p className="v2-login-intro">{recover ? "Masukkan email akun Anda. Kami akan mengirim tautan untuk membuat kata sandi baru." : update ? invite ? "Undangan sudah diverifikasi. Buat kata sandi sendiri untuk mulai menggunakan ruang kerja AJM." : "Simpan kata sandi baru untuk kembali masuk ke ruang kerja AJM." : "Masuk untuk melanjutkan pekerjaan. Semua PO, progres, dan tindak lanjut ada di sini."}</p>
        {update && email && <div className="v2-login-verified"><Mail size={15} /><span>{email}</span><Check size={15} aria-label="Email terverifikasi" /></div>}
        <form action={action} className="v2-login-form" key={mode}>
          <input type="hidden" name="mode" value={mode} /><input type="hidden" name="next" value={next} />
          {!update && <div className="v2-login-field"><Label htmlFor="v2-email">Alamat email</Label><Input id="v2-email" name="email" type="email" placeholder="nama@perusahaan.com" autoComplete="email" maxLength={254} required /></div>}
          {!recover && <div className="v2-login-field"><div className="v2-field-label"><Label htmlFor="v2-password">{update ? "Kata sandi baru" : "Kata sandi"}</Label>{!update && <Link href={loginPath + "?mode=recover&next=" + encodeURIComponent(next)}>Lupa kata sandi?</Link>}</div><div className="v2-password-field"><Input id="v2-password" name="password" type={visible ? "text" : "password"} autoComplete={update ? "new-password" : "current-password"} minLength={update ? 8 : undefined} maxLength={256} value={password} onChange={event => setPassword(event.target.value)} required /><button type="button" onClick={() => setVisible(v => !v)} aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} aria-pressed={visible}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>{update && <small className="v2-login-field-help">Minimal 8 karakter. Kombinasikan huruf dan angka.</small>}</div>}
          {update && <div className="v2-login-field"><Label htmlFor="v2-password-confirm">Ulangi kata sandi baru</Label><Input id="v2-password-confirm" name="passwordConfirm" type={visible ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={256} value={confirmation} onChange={event => setConfirmation(event.target.value)} aria-invalid={mismatch} aria-describedby="v2-password-match" required /><small id="v2-password-match" className="v2-login-field-help" aria-live="polite">{confirmation ? mismatch ? "Kedua kata sandi belum sama." : "Kedua kata sandi sudah sama." : "Ketik kembali kata sandi untuk memastikan tidak ada salah ketik."}</small></div>}
          {bridge.verifying ? <p className="v2-login-field-help" role="status">Memverifikasi tautan akun…</p> : (state.message || bridge.error || issue) && <p className={"v2-auth-message" + (state.ok ? " is-success" : "")} role={state.ok ? "status" : "alert"}>{state.message || bridge.error || issue}</p>}
          <Button className="v2-login-submit" disabled={pending || bridge.verifying || mismatch}>{pending || bridge.verifying ? "Memproses…" : recover ? "Kirim tautan pemulihan" : update ? invite ? "Aktifkan dan masuk" : "Simpan kata sandi baru" : "Masuk ke ruang kerja"}<ArrowRight size={17} aria-hidden="true" /></Button>
        </form>
        <div className="v2-login-security"><ShieldCheck size={16} aria-hidden="true" /><p>Akses khusus anggota tim yang telah diundang oleh admin.</p></div>
        <Link href={recover || update ? loginPath : progressPath} className="v2-login-back"><ArrowLeft size={15} />{recover || update ? "Kembali ke halaman masuk" : "Lihat progres proyek"}</Link>
      </div>
      <footer className="v2-login-footer"><span>AJM Monitoring</span><span>PO &amp; Project Workspace</span></footer>
    </section>
    <ConstructionScene />
  </main>;
}
