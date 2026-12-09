"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { submitAuth } from "@/lib/auth-actions";
import { ThemeToggle } from "@/components/appearance";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useEmailAuthBridge } from "@/components/use-email-auth-bridge";

function passwordStrength(pw: string) {
  if (!pw) return { score: 0, label: "Belum diisi", color: "var(--v2-tile-deep)" };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[a-zA-Z]/.test(pw) && /\d/.test(pw)) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (pw.length >= 12 || /[^a-zA-Z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: "Lemah", color: "#EF4444" };
  if (score === 2) return { score: 2, label: "Cukup", color: "#F59E0B" };
  if (score === 3) return { score: 3, label: "Kuat", color: "#14B8A6" };
  return { score: 4, label: "Sangat kuat", color: "#10B981" };
}

export function V3AuthScreen({
  mode,
  next,
  issue,
  loginPath = "/cobaadmin3/login",
  progressPath = "/cobaadmin3/progress",
  email,
  invite = false,
  previewOnly = false,
}: {
  mode: "login" | "recover" | "update";
  next: string;
  issue?: string;
  loginPath?: string;
  progressPath?: string;
  email?: string;
  invite?: boolean;
  previewOnly?: boolean;
}) {
  const [state, action, pending] = useActionState(submitAuth, { message: "" });
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const bridge = useEmailAuthBridge(next);

  const recover = mode === "recover";
  const update = mode === "update";
  const mismatch = update && confirmation.length > 0 && confirmation !== password;
  const strength = passwordStrength(password);

  const heading = recover
    ? "Kembali terhubung."
    : update
      ? invite
        ? "Siapkan akses Anda."
        : "Kata sandi baru."
      : "Selamat datang kembali.";

  const subtitle = recover
    ? "Masukkan alamat email terdaftar untuk menerima tautan pemulihan kata sandi."
    : update
      ? invite
        ? "Buat kata sandi baru untuk mengaktifkan akun undangan tim AJM."
        : "Buat kata sandi baru yang kuat untuk mengamankan akun Anda."
      : "Masuk ke ruang kerja monitoring PO, progres lapangan, dan penagihan.";

  const badgeText = recover
    ? "PEMULIHAN AKUN"
    : update
      ? invite
        ? "AKTIVASI UNDANGAN ADMIN"
        : "ATUR ULANG KATA SANDI"
      : "RUANG KERJA TIM AJM";

  return (
    <main
      className="min-h-svh w-full lg:grid lg:grid-cols-12"
      data-auth-mode={mode}
      style={{ backgroundColor: "var(--v2-canvas)", color: "var(--v2-ink)" }}
    >
      {/* MOBILE CURVED OBSIDIAN HEADER (< lg) — M1 / M2 / M3 */}
      <header className="v3-curved-header v3-blueprint-grid px-5 pt-4 pb-11 lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <Link href={progressPath} className="flex items-center gap-2.5">
            <span className="v2-teal-grad grid size-9 place-items-center rounded-full shadow-sm">
              <svg viewBox="0 0 18 18" className="size-4" aria-hidden="true">
                <path d="M9 2 L16.5 16 L12.6 16 L9 9 L5.4 16 L1.5 16 Z" fill="#FFFFFF" />
              </svg>
            </span>
            <div>
              <p className="text-[14px] leading-tight font-bold tracking-[-0.02em] text-white">
                AJM <span className="font-normal text-white/75">Monitoring</span>
              </p>
              <p className="text-[9.5px] font-semibold tracking-[0.14em] text-teal-300 uppercase">
                Project Workspace
              </p>
            </div>
          </Link>
          <div className="rounded-full bg-white/10 p-0.5 text-white">
            <ThemeToggle />
          </div>
        </div>

        <div className="mt-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-[0.1em] text-teal-200 uppercase">
            {recover ? (
              <Mail className="size-3" />
            ) : update ? (
              <ShieldCheck className="size-3" />
            ) : (
              <LockKeyhole className="size-3" />
            )}
            {badgeText}
          </span>
          <h1 className="mt-3 text-[26px] leading-tight font-bold tracking-[-0.03em] text-white">
            {heading}
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-white/75">{subtitle}</p>
        </div>
      </header>

      {/* FORM COLUMN (Left on Desktop, Floating Sheet overlap on Mobile) */}
      <section className="relative z-10 -mt-7 flex flex-col justify-between px-4 pb-8 sm:px-6 lg:col-span-6 lg:mt-0 lg:px-12 lg:py-8 xl:col-span-5 xl:px-14">
        {/* Desktop Top Brand Bar */}
        <header className="hidden items-center justify-between gap-4 lg:flex">
          <Link href={progressPath} className="flex items-center gap-3 transition-opacity hover:opacity-90">
            <span className="v2-teal-grad grid size-10 place-items-center rounded-full shadow-sm">
              <svg viewBox="0 0 18 18" className="size-4.5" aria-hidden="true">
                <path d="M9 2 L16.5 16 L12.6 16 L9 9 L5.4 16 L1.5 16 Z" fill="#FFFFFF" />
              </svg>
            </span>
            <div>
              <p className="text-[15px] leading-tight font-bold tracking-[-0.02em]" style={{ color: "var(--v2-ink)" }}>
                AJM <span className="font-normal" style={{ color: "var(--v2-ink3)" }}>Monitoring</span>
              </p>
              <p className="text-[10px] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--v2-accent)" }}>
                Project Workspace
              </p>
            </div>
          </Link>
          <ThemeToggle />
        </header>

        {/* Main Auth Card */}
        <div className="v2-card mx-auto w-full max-w-[440px] p-6 sm:p-8 lg:my-auto lg:border-none lg:bg-transparent lg:p-0 lg:shadow-none">
          <div className="hidden lg:block">
            <div
              className="mb-4 inline-flex size-12 items-center justify-center rounded-2xl"
              style={{ backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }}
            >
              {recover ? (
                <Mail className="size-5" />
              ) : update ? (
                <ShieldCheck className="size-5" />
              ) : (
                <LockKeyhole className="size-5" />
              )}
            </div>
            <p
              className="text-[11px] font-semibold tracking-[0.12em] uppercase"
              style={{ color: "var(--v2-accent)" }}
            >
              {badgeText}
            </p>
            <h1
              className="mt-2 text-[32px] leading-[1.12] font-bold tracking-[-0.035em]"
              style={{ color: "var(--v2-ink)" }}
            >
              {heading}
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: "var(--v2-ink3)" }}>
              {subtitle}
            </p>
          </div>

          {/* Verified Email Pill (Update / Invite Mode) */}
          {update && email && (
            <div
              className="mt-1 flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 lg:mt-6"
              style={{ backgroundColor: "var(--v2-accent-soft)", color: "var(--v2-accent-soft-txt)" }}
            >
              <div className="flex min-w-0 items-center gap-2 text-xs font-semibold">
                <Mail className="size-4 shrink-0" />
                <span className="truncate">{email}</span>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10.5px] font-semibold text-teal-800 dark:bg-black/25 dark:text-teal-200">
                <Check className="size-3" />
                Terverifikasi
              </span>
            </div>
          )}

          {previewOnly && (
            <div
              className="mt-3 rounded-2xl px-3.5 py-2.5 text-[11.5px] leading-relaxed"
              style={{ backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }}
            >
              Mode pratinjau desain aktivasi undangan. Untuk menyimpan kata sandi sungguhan, buka halaman ini lewat tautan undangan email resmi.
            </div>
          )}

          <form action={action} className="mt-5 space-y-4 lg:mt-6" key={mode}>
            <input type="hidden" name="mode" value={mode} />
            <input type="hidden" name="next" value={next} />

            {!update && (
              <div className="space-y-1.5">
                <Label htmlFor="v3-email" className="text-xs font-semibold" style={{ color: "var(--v2-ink2)" }}>
                  Alamat email
                </Label>
                <Input
                  id="v3-email"
                  name="email"
                  type="email"
                  placeholder="nama@perusahaan.com"
                  autoComplete="email"
                  maxLength={254}
                  required
                  className="h-11 rounded-2xl px-4 text-sm"
                />
              </div>
            )}

            {!recover && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="v3-password" className="text-xs font-semibold" style={{ color: "var(--v2-ink2)" }}>
                    {update ? "Kata sandi baru" : "Kata sandi"}
                  </Label>
                  {!update && (
                    <Link
                      href={`${loginPath}?mode=recover&next=${encodeURIComponent(next)}`}
                      className="text-xs font-semibold hover:underline"
                      style={{ color: "var(--v2-accent)" }}
                    >
                      Lupa kata sandi?
                    </Link>
                  )}
                </div>

                <div className="relative">
                  <Input
                    id="v3-password"
                    name="password"
                    type={visible ? "text" : "password"}
                    placeholder={update ? "Minimal 8 karakter (huruf & angka)" : "Masukkan kata sandi"}
                    autoComplete={update ? "new-password" : "current-password"}
                    minLength={update ? 8 : undefined}
                    maxLength={256}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    className="h-11 rounded-2xl pr-11 pl-4 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    aria-pressed={visible}
                    className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full transition-colors hover:bg-[var(--v2-tile)]"
                    style={{ color: "var(--v2-ink3)" }}
                  >
                    {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>

                {/* Live 4-Bar Strength Meter for Invite / Password Update */}
                {update && (
                  <div className="space-y-1.5 pt-1">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className="h-1.5 rounded-full transition-colors"
                          style={{
                            backgroundColor:
                              strength.score >= step ? strength.color : "var(--v2-tile-deep)",
                          }}
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span style={{ color: "var(--v2-ink3)" }}>
                        Minimal 8 karakter, kombinasi huruf &amp; angka.
                      </span>
                      <span
                        className="font-semibold"
                        style={{ color: strength.score > 0 ? strength.color : "var(--v2-ink4)" }}
                      >
                        {strength.label}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {update && (
              <div className="space-y-1.5">
                <Label htmlFor="v3-password-confirm" className="text-xs font-semibold" style={{ color: "var(--v2-ink2)" }}>
                  Ulangi kata sandi baru
                </Label>
                <Input
                  id="v3-password-confirm"
                  name="passwordConfirm"
                  type={visible ? "text" : "password"}
                  placeholder="Ketik ulang kata sandi baru"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={256}
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  aria-invalid={mismatch}
                  aria-describedby="v3-password-match"
                  required
                  className="h-11 rounded-2xl px-4 text-sm"
                />
                <p
                  id="v3-password-match"
                  className="text-[11.5px] font-medium"
                  aria-live="polite"
                  style={{
                    color: !confirmation
                      ? "var(--v2-ink3)"
                      : mismatch
                        ? "var(--v2-danger-txt)"
                        : "var(--v2-success-txt)",
                  }}
                >
                  {confirmation
                    ? mismatch
                      ? "Kedua kata sandi belum sama."
                      : "Kedua kata sandi sudah sama."
                    : "Ketik kembali kata sandi untuk memastikan tidak ada salah ketik."}
                </p>
              </div>
            )}

            {/* Status / Error Feedback */}
            {bridge.verifying ? (
              <p
                className="rounded-2xl px-3.5 py-2.5 text-xs font-medium"
                style={{ backgroundColor: "var(--v2-tile)", color: "var(--v2-ink2)" }}
                role="status"
              >
                Memverifikasi tautan akun…
              </p>
            ) : (state.message || bridge.error || issue) ? (
              <p
                className="rounded-2xl px-3.5 py-2.5 text-xs font-medium leading-relaxed"
                style={{
                  backgroundColor: state.ok ? "var(--v2-success-bg)" : "var(--v2-danger-bg)",
                  color: state.ok ? "var(--v2-success-txt)" : "var(--v2-danger-txt)",
                }}
                role={state.ok ? "status" : "alert"}
              >
                {state.message || bridge.error || issue}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={pending || bridge.verifying || mismatch}
              className="v2-teal-grad inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-white shadow-md transition-opacity hover:opacity-95 disabled:opacity-50"
            >
              <span>
                {pending || bridge.verifying
                  ? "Memproses…"
                  : recover
                    ? "Kirim tautan pemulihan"
                    : update
                      ? invite
                        ? "Aktifkan dan masuk"
                        : "Simpan kata sandi baru"
                      : "Masuk ke ruang kerja"}
              </span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </form>

          {/* Security Footer Box */}
          <div
            className="v2-tile mt-5 flex items-start gap-2.5 p-3.5 text-[11.5px] leading-relaxed"
            style={{ color: "var(--v2-ink3)" }}
          >
            <ShieldCheck className="mt-0.5 size-4 shrink-0" style={{ color: "var(--v2-accent)" }} />
            <p>Akses khusus anggota tim AJM yang telah diundang dan diverifikasi oleh Admin.</p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <Link
              href={recover || update ? loginPath : progressPath}
              className="inline-flex items-center gap-1.5 font-semibold transition-opacity hover:opacity-80"
              style={{ color: "var(--v2-ink2)" }}
            >
              <ArrowLeft className="size-3.5" />
              {recover || update ? "Kembali ke halaman masuk" : "Lihat portal progres publik"}
            </Link>

            {mode === "login" && (
              <Link
                href="/cobaadmin3/reset-password?preview=invite"
                className="font-semibold hover:underline"
                style={{ color: "var(--v2-accent)" }}
              >
                Pratinjau undangan →
              </Link>
            )}
          </div>
        </div>

        <footer
          className="mt-8 hidden items-center justify-between text-[11.5px] lg:flex"
          style={{ color: "var(--v2-ink4)" }}
        >
          <span>AJM Monitoring</span>
          <span>PO &amp; Project Workspace · V3 Calm Teal</span>
        </footer>
      </section>

      {/* DESKTOP RIGHT OBSIDIAN SHOWCASE PANEL (>= lg) — D1 / D2 */}
      <aside className="relative hidden overflow-hidden p-5 lg:col-span-6 lg:flex xl:col-span-7">
        <div
          className="v3-blueprint-grid relative flex w-full flex-col justify-between overflow-hidden rounded-[32px] p-10 text-white xl:p-12"
          style={{
            background:
              "radial-gradient(110% 90% at 86% 12%, rgba(20, 184, 166, 0.24) 0%, rgba(20, 184, 166, 0) 56%), linear-gradient(155deg, #11161C 0%, #151F29 52%, #0C1117 100%)",
          }}
        >
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-teal-200">
              <Sparkles className="size-3.5" />
              {update && invite ? "Undangan Admin Terverifikasi" : "Satu Ruang Kerja Terpadu"}
            </span>
            <span className="v2-num text-xs font-medium text-white/55">AJM · 2026</span>
          </div>

          <div className="my-auto max-w-xl py-8">
            <h2 className="text-[36px] leading-[1.12] font-bold tracking-[-0.035em] text-white xl:text-[42px]">
              {update && invite
                ? "Kendali penuh proyek lapangan, dimulai dari sini."
                : "Setiap PO, dokumen, dan pembayaran terpantau presisi."}
            </h2>
            <p className="mt-4 text-[14.5px] leading-relaxed text-white/75">
              Pantau progres fisik lintas plant secara real-time, kelola kelengkapan dokumen PO, BAP, Invoice, dan Faktur Pajak, serta bagikan progres transparan ke klien lewat portal publik.
            </p>

            {/* Architectural Feature Cards */}
            <div className="mt-8 grid grid-cols-2 gap-3.5">
              <div className="rounded-[20px] border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
                <span className="inline-flex size-8 items-center justify-center rounded-xl bg-teal-400/20 text-teal-200">
                  <CheckCircle2 className="size-4" />
                </span>
                <p className="mt-3 text-sm font-semibold text-white">Alarm SLA Otomatis</p>
                <p className="mt-1 text-xs leading-relaxed text-white/65">
                  Deteksi dini PO mendekati H-7 dan keterlambatan target BAP per plant.
                </p>
              </div>
              <div className="rounded-[20px] border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
                <span className="inline-flex size-8 items-center justify-center rounded-xl bg-amber-400/20 text-amber-200">
                  <ShieldCheck className="size-4" />
                </span>
                <p className="mt-3 text-sm font-semibold text-white">Jejak Audit &amp; Arsip</p>
                <p className="mt-1 text-xs leading-relaxed text-white/65">
                  Setiap pembaruan progres, tahap, dan berkas tercatat rapi dengan hak akses tim.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-5 text-xs text-white/60">
            <span>4 Lokasi Plant · Dokumen PO / BAP / INV / FP</span>
            <Link
              href={progressPath}
              className="inline-flex items-center gap-1 font-semibold text-teal-300 hover:underline"
            >
              Portal Publik /progress ↗
            </Link>
          </div>
        </div>
      </aside>
    </main>
  );
}
