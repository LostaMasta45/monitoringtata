"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Eye, EyeOff, HardHat, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { submitAuth } from "@/lib/auth-actions";
import { ThemeToggle } from "@/components/appearance";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ConstructionScene } from "./construction-scene";

export function V2LoginScreen({ mode, next, issue }: { mode: "login" | "recover"; next: string; issue?: string }) {
  const [state, action, pending] = useActionState(submitAuth, { message: "" });
  const [visible, setVisible] = useState(false);
  const recover = mode === "recover";
  return <main className="v2-login-page">
    <section className="v2-login-side">
      <header className="v2-preview-brandbar"><Link href="/cobaprogress2" className="v2-preview-brand"><span className="v2-brand-mark"><HardHat size={23} aria-hidden="true" /></span><span><strong>AJM<span className="v2-brand-light"> Monitoring</span></strong><small>PROJECT WORKSPACE</small></span></Link><ThemeToggle /></header>
      <div className="v2-login-form-wrap">
        <div className="v2-login-icon">{recover ? <Mail size={22} /> : <LockKeyhole size={22} />}</div>
        <span className="v2-eyebrow">RUANG KERJA TIM AJM</span>
        <h1>{recover ? "Kembali terhubung." : <>Selamat datang<br />kembali.</>}</h1>
        <p className="v2-login-intro">{recover ? "Masukkan email akun Anda. Kami akan mengirim tautan untuk membuat kata sandi baru." : "Masuk untuk melanjutkan pekerjaan. Semua PO, progres, dan tindak lanjut ada di sini."}</p>
        <form action={action} className="v2-login-form" key={mode}>
          <input type="hidden" name="mode" value={mode} /><input type="hidden" name="next" value={next} />
          <div className="v2-login-field"><Label htmlFor="v2-email">Alamat email</Label><Input id="v2-email" name="email" type="email" placeholder="nama@perusahaan.com" autoComplete="email" maxLength={254} required /></div>
          {!recover && <div className="v2-login-field"><div className="v2-field-label"><Label htmlFor="v2-password">Kata sandi</Label><Link href={"/cobalogin2?mode=recover&next=" + encodeURIComponent(next)}>Lupa kata sandi?</Link></div><div className="v2-password-field"><Input id="v2-password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" maxLength={256} required /><button type="button" onClick={() => setVisible(v => !v)} aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} aria-pressed={visible}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>}
          {(state.message || issue) && <p className={"v2-auth-message" + (state.ok ? " is-success" : "")} role={state.ok ? "status" : "alert"}>{state.message || issue}</p>}
          <Button className="v2-login-submit" disabled={pending}>{pending ? "Memproses…" : recover ? "Kirim tautan pemulihan" : "Masuk ke ruang kerja"}<ArrowRight size={17} aria-hidden="true" /></Button>
        </form>
        <div className="v2-login-security"><ShieldCheck size={16} aria-hidden="true" /><p>Akses khusus anggota tim yang telah diundang oleh admin.</p></div>
        <Link href={recover ? "/cobalogin2" : "/cobaprogress2"} className="v2-login-back"><ArrowLeft size={15} />{recover ? "Kembali ke halaman masuk" : "Lihat progres proyek"}</Link>
      </div>
      <footer className="v2-login-footer"><span>AJM Monitoring</span><span>PO &amp; Project Workspace</span></footer>
    </section>
    <ConstructionScene />
  </main>;
}
