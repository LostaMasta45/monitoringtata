"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Eye,
  EyeOff,
  HardHat,
  LockKeyhole,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { submitAuth } from "@/lib/auth-actions";
import { ThemeToggle } from "@/components/appearance";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ConstructionScene } from "@/components/cobaadmin2/construction-scene";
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

export function ProductionAuthResponsive({
  mode,
  next,
  issue,
  loginPath = "/login",
  progressPath = "/progress",
  email,
  invite = false,
}: {
  mode: "login" | "recover" | "update";
  next: string;
  issue?: string;
  loginPath?: string;
  progressPath?: string;
  email?: string;
  invite?: boolean;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const [state, action, pending] = useActionState(submitAuth, { message: "" });
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  // Single email auth bridge instance shared cleanly across mobile & desktop views
  const bridge = useEmailAuthBridge(next);

  const recover = mode === "recover";
  const update = mode === "update";
  const mismatch = update && confirmation.length > 0 && confirmation !== password;
  const matched = update && confirmation.length > 0 && confirmation === password;
  const strength = passwordStrength(password);

  const mobileHeading = recover
    ? "Kembali terhubung."
    : update
      ? invite
        ? "Siapkan akses Anda."
        : "Kata sandi baru."
      : "Selamat datang.";

  const mobileSubtitle = recover
    ? "Masukkan email untuk menerima tautan pemulihan."
    : update
      ? invite
        ? "Buat kata sandi untuk mengaktifkan akun undangan."
        : "Buat kata sandi baru untuk mengamankan akun Anda."
      : "Kelola PO, progres lapangan, dan penagihan Anda.";

  const mobileCardBadge = recover
    ? "Pemulihan Akses Akun"
    : update
      ? invite
        ? "Undangan Admin Terverifikasi"
        : "Atur Ulang Kata Sandi"
      : "Masuk Workspace Admin";

  return (
    <>
      {/* MOBILE V3 FIGCRAFT CURVED CANOPY AUTH (< lg) */}
      <main
        data-v3-curved="true"
        className="flex min-h-svh w-full flex-col lg:hidden"
        data-auth-mode={mode}
        style={{ backgroundColor: "var(--v2-canvas)", color: "var(--v2-ink)" }}
      >
        <header
          className="v3-curved-header px-5 pb-12"
          style={{ paddingTop: "calc(16px + env(safe-area-inset-top, 0px))" }}
        >
          <div className="flex items-center justify-between gap-3">
            <Link href={progressPath} className="flex items-center gap-2.5">
              <span className="v2-teal-grad grid size-10 place-items-center rounded-[13px] border border-white/20 shadow-sm">
                <svg viewBox="0 0 18 18" className="size-4.5" aria-hidden="true">
                  <path d="M9 2 L16.5 16 L12.6 16 L9 9 L5.4 16 L1.5 16 Z" fill="#FFFFFF" />
                </svg>
              </span>
              <div>
                <p
                  className="text-[15px] leading-tight font-bold tracking-[-0.02em]"
                  style={{ color: "var(--v3-header-ink)" }}
                >
                  AJM Monitoring
                </p>
                <p
                  className="mt-0.5 text-[10px] font-semibold tracking-[0.14em] uppercase"
                  style={{ color: "var(--v3-header-muted)" }}
                >
                  Project Workspace
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              title="Ganti tema terang / gelap"
              aria-label="Ganti tema terang atau gelap"
              className="v3-header-chip grid size-10 shrink-0 place-items-center rounded-full transition-transform active:scale-95"
              style={{ color: "var(--v3-header-ink)" }}
            >
              <Moon aria-hidden="true" className="size-[18px] dark:hidden" />
              <Sun aria-hidden="true" className="hidden size-[18px] dark:block" />
            </button>
          </div>

          <div className="mt-5">
            <h1
              className="text-[25px] leading-[1.14] font-bold tracking-[-0.03em]"
              style={{ color: "var(--v3-header-ink)" }}
            >
              {mobileHeading}
            </h1>
            <p
              className="mt-1.5 text-[13px] leading-relaxed"
              style={{ color: "var(--v3-header-muted)" }}
            >
              {mobileSubtitle}
            </p>
          </div>
        </header>

        <section className="relative z-10 -mt-8 flex flex-1 flex-col px-4 pb-5 sm:px-6">
          <div className="v3-mobile-sheet mx-auto w-full max-w-[440px] p-5 sm:p-6">
            <div>
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-semibold"
                style={{
                  backgroundColor: "var(--v2-accent-soft)",
                  color: "var(--v2-accent-soft-txt)",
                }}
              >
                {recover ? (
                  <Mail className="size-3.5" aria-hidden="true" />
                ) : update ? (
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                ) : (
                  <LockKeyhole className="size-3.5" aria-hidden="true" />
                )}
                {mobileCardBadge}
              </span>
            </div>

            {recover && (
              <div
                className="mt-3.5 flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-[12px] leading-relaxed"
                style={{
                  backgroundColor: "var(--v2-warn-bg)",
                  borderColor: "rgba(217, 119, 6, 0.24)",
                  color: "var(--v2-warn-txt)",
                }}
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p>
                  Tautan undangan kedaluwarsa atau lupa kata sandi? Masukkan email terdaftar untuk tautan baru.
                </p>
              </div>
            )}

            {update && email && (
              <div
                className="mt-3.5 flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5"
                style={{
                  backgroundColor: "var(--v2-accent-soft)",
                  borderColor: "rgba(20, 184, 166, 0.28)",
                  color: "var(--v2-accent-soft-txt)",
                }}
              >
                <div className="flex min-w-0 items-center gap-2 text-xs font-semibold">
                  <Mail className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate" style={{ color: "var(--v2-ink)" }}>{email}</span>
                </div>
                <span className="v2-teal-grad inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                  <Check className="size-3" aria-hidden="true" />
                  Aktif
                </span>
              </div>
            )}

            <form action={action} className="mt-4 space-y-4" key={`m-${mode}`}>
              <input type="hidden" name="mode" value={mode} />
              <input type="hidden" name="next" value={next} />

              {!update && (
                <div className="space-y-1.5">
                  <Label htmlFor="m-auth-email" className="text-xs font-semibold" style={{ color: "var(--v2-ink2)" }}>
                    {recover ? "Alamat email terdaftar" : "Alamat email"}
                  </Label>
                  <Input
                    id="m-auth-email"
                    name="email"
                    type="email"
                    placeholder="nama@perusahaan.com"
                    autoComplete="email"
                    maxLength={254}
                    required
                    className="v3-mobile-field h-11.5 rounded-[14px] px-4 text-sm"
                  />
                </div>
              )}

              {!recover && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="m-auth-password" className="text-xs font-semibold" style={{ color: "var(--v2-ink2)" }}>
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
                      id="m-auth-password"
                      name="password"
                      type={visible ? "text" : "password"}
                      placeholder={update ? "Minimal 8 karakter (huruf & angka)" : "Masukkan kata sandi"}
                      autoComplete={update ? "new-password" : "current-password"}
                      minLength={update ? 8 : undefined}
                      maxLength={256}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      className="v3-mobile-field h-11.5 rounded-[14px] pr-11 pl-4 text-sm"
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
                      <div className="flex items-center justify-between gap-2 text-[11.5px]">
                        <span style={{ color: "var(--v2-ink3)" }}>
                          Minimal 8 karakter · Kombinasi huruf &amp; angka
                        </span>
                        <span
                          className="shrink-0 font-semibold"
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
                  <Label htmlFor="m-auth-password-confirm" className="text-xs font-semibold" style={{ color: "var(--v2-ink2)" }}>
                    Ulangi kata sandi baru
                  </Label>
                  <div className="relative">
                    <Input
                      id="m-auth-password-confirm"
                      name="passwordConfirm"
                      type={visible ? "text" : "password"}
                      placeholder="Ketik ulang kata sandi baru"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={256}
                      value={confirmation}
                      onChange={(event) => setConfirmation(event.target.value)}
                      aria-invalid={mismatch}
                      aria-describedby="m-auth-password-match"
                      required
                      className="v3-mobile-field h-11.5 rounded-[14px] pr-10 pl-4 text-sm"
                      style={matched ? { borderColor: "#10B981" } : undefined}
                    />
                    {matched && (
                      <span
                        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      >
                        <Check className="size-4" />
                      </span>
                    )}
                  </div>
                  <p
                    id="m-auth-password-match"
                    className="text-xs font-medium"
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
                        : "✓ Kedua kata sandi sudah sama."
                      : "Ketik kembali kata sandi untuk memastikan tidak ada salah ketik."}
                  </p>
                </div>
              )}

              {mode === "login" && (
                <div className="flex items-center gap-2 pt-0.5 text-[11.5px]" style={{ color: "var(--v2-ink3)" }}>
                  <span className="size-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                  <span>Sesi terenkripsi · Autentikasi Supabase</span>
                </div>
              )}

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
                className="v2-teal-grad inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold text-white shadow-md transition-all hover:opacity-95 active:scale-[0.99] disabled:opacity-50"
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

            {recover && (
              <div
                className="mt-4 flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-[11.5px] leading-relaxed"
                style={{
                  backgroundColor: "var(--v2-accent-soft)",
                  borderColor: "rgba(20, 184, 166, 0.25)",
                  color: "var(--v2-accent-soft-txt)",
                }}
              >
                <Check className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <p>Tautan pemulihan akan dikirim ke email Anda jika terdaftar di workspace.</p>
              </div>
            )}

            {!recover && (
              <>
                <div className="my-4 h-px w-full" style={{ backgroundColor: "var(--v2-divider)" }} />
                <div
                  className="v3-hero-inner flex items-start gap-2.5 border p-3.5 text-xs leading-relaxed"
                  style={{ color: "var(--v2-ink3)", borderColor: "var(--v2-divider)" }}
                >
                  <ShieldCheck className="mt-0.5 size-4 shrink-0" style={{ color: "var(--v2-accent)" }} />
                  <p>
                    {update
                      ? "Kata sandi dibuat oleh Anda dan tidak pernah dikirim melalui email."
                      : "Akses khusus anggota tim yang telah diundang oleh admin workspace AJM."}
                  </p>
                </div>
              </>
            )}

            {(recover || update) && (
              <div className="mt-4 text-center">
                <Link
                  href={loginPath}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold transition-opacity active:opacity-75"
                  style={{ color: "var(--v2-accent-soft-txt)" }}
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  Kembali ke halaman masuk (/login)
                </Link>
              </div>
            )}
          </div>

          {!update && (
            <Link
              href={progressPath}
              className="v2-card mx-auto mt-3.5 flex w-full max-w-[440px] items-center justify-between gap-3 px-4 py-3.5 transition-transform active:scale-[0.99]"
            >
              <div className="min-w-0">
                <p className="text-[11.5px]" style={{ color: "var(--v2-ink3)" }}>
                  {recover
                    ? "Hanya ingin memantau progres pekerjaan?"
                    : "Bukan admin? Pantau progres proyek publik"}
                </p>
                <p
                  className="mt-0.5 text-[13.5px] font-bold"
                  style={{ color: "var(--v2-accent-soft-txt)" }}
                >
                  {recover
                    ? "Buka portal publik (/progress) →"
                    : "Lihat progres proyek (/progress)"}
                </p>
              </div>
              <span
                className="grid size-9 shrink-0 place-items-center rounded-full"
                style={{
                  backgroundColor: "var(--v2-accent-soft)",
                  color: "var(--v2-accent-soft-txt)",
                }}
              >
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </span>
            </Link>
          )}

          <div className="mx-auto mt-auto flex w-full max-w-[440px] flex-col items-center gap-1.5 pt-5 text-center text-[11.5px]">
            <p style={{ color: "var(--v2-ink4)" }}>
              {recover
                ? "Pemulihan Akun · AJM Monitoring Workspace"
                : update
                  ? "Aktivasi Akun Undangan · AJM Monitoring"
                  : "AJM Monitoring · 4 Plant (MF, KF, HO, SB)"}
            </p>
          </div>
        </section>
      </main>

      {/* DESKTOP PRODUCTION AUTH (>= lg — 100% IDENTICAL TO ORIGINAL V2LoginScreen + ConstructionScene) */}
      <div className="hidden lg:block">
        <main className="v2-login-page" data-auth-mode={mode}>
          <section className="v2-login-side">
            <header className="v2-preview-brandbar">
              <Link href={progressPath} className="v2-preview-brand">
                <span className="v2-brand-mark">
                  <HardHat size={23} aria-hidden="true" />
                </span>
                <span>
                  <strong>
                    AJM<span className="v2-brand-light"> Monitoring</span>
                  </strong>
                  <small>PROJECT WORKSPACE</small>
                </span>
              </Link>
              <ThemeToggle />
            </header>
            <div className="v2-login-form-wrap">
              <div className="v2-login-icon">
                {recover ? <Mail size={22} /> : update ? <ShieldCheck size={22} /> : <LockKeyhole size={22} />}
              </div>
              <span className="v2-eyebrow">RUANG KERJA TIM AJM</span>
              <h1>
                {recover ? (
                  "Kembali terhubung."
                ) : update ? (
                  invite ? (
                    "Siapkan akses Anda."
                  ) : (
                    "Kata sandi baru."
                  )
                ) : (
                  <>
                    <span className="v2-login-desktop-title">
                      Selamat datang
                      <br />
                      kembali.
                    </span>
                    <span className="v2-login-mobile-title">Selamat datang.</span>
                  </>
                )}
              </h1>
              <p className="v2-login-intro">
                {recover
                  ? "Masukkan email untuk menerima tautan pemulihan."
                  : update
                    ? invite
                      ? "Buat kata sandi untuk mengaktifkan akun Anda."
                      : "Buat kata sandi baru untuk akun Anda."
                    : "Kelola PO dan progres proyek Anda."}
              </p>
              {update && email && (
                <div className="v2-login-verified">
                  <Mail size={15} />
                  <span>{email}</span>
                  <Check size={15} aria-label="Email terverifikasi" />
                </div>
              )}
              <form action={action} className="v2-login-form" key={`d-${mode}`}>
                <input type="hidden" name="mode" value={mode} />
                <input type="hidden" name="next" value={next} />
                {!update && (
                  <div className="v2-login-field">
                    <Label htmlFor="v2-email">Alamat email</Label>
                    <Input
                      id="v2-email"
                      name="email"
                      type="email"
                      placeholder="nama@perusahaan.com"
                      autoComplete="email"
                      maxLength={254}
                      required
                    />
                  </div>
                )}
                {!recover && (
                  <div className="v2-login-field">
                    <div className="v2-field-label">
                      <Label htmlFor="v2-password">{update ? "Kata sandi baru" : "Kata sandi"}</Label>
                      {!update && (
                        <Link href={loginPath + "?mode=recover&next=" + encodeURIComponent(next)}>
                          Lupa kata sandi?
                        </Link>
                      )}
                    </div>
                    <div className="v2-password-field">
                      <Input
                        id="v2-password"
                        name="password"
                        type={visible ? "text" : "password"}
                        autoComplete={update ? "new-password" : "current-password"}
                        minLength={update ? 8 : undefined}
                        maxLength={256}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setVisible((v) => !v)}
                        aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                        aria-pressed={visible}
                      >
                        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {update && (
                      <small className="v2-login-field-help">
                        Minimal 8 karakter. Kombinasikan huruf dan angka.
                      </small>
                    )}
                  </div>
                )}
                {update && (
                  <div className="v2-login-field">
                    <Label htmlFor="v2-password-confirm">Ulangi kata sandi baru</Label>
                    <Input
                      id="v2-password-confirm"
                      name="passwordConfirm"
                      type={visible ? "text" : "password"}
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={256}
                      value={confirmation}
                      onChange={(event) => setConfirmation(event.target.value)}
                      aria-invalid={mismatch}
                      aria-describedby="v2-password-match"
                      required
                    />
                    <small id="v2-password-match" className="v2-login-field-help" aria-live="polite">
                      {confirmation
                        ? mismatch
                          ? "Kedua kata sandi belum sama."
                          : "Kedua kata sandi sudah sama."
                        : "Ketik kembali kata sandi untuk memastikan tidak ada salah ketik."}
                    </small>
                  </div>
                )}
                {bridge.verifying ? (
                  <p className="v2-login-field-help" role="status">
                    Memverifikasi tautan akun…
                  </p>
                ) : (
                  (state.message || bridge.error || issue) && (
                    <p
                      className={"v2-auth-message" + (state.ok ? " is-success" : "")}
                      role={state.ok ? "status" : "alert"}
                    >
                      {state.message || bridge.error || issue}
                    </p>
                  )
                )}
                <Button className="v2-login-submit" disabled={pending || bridge.verifying || mismatch}>
                  {pending || bridge.verifying
                    ? "Memproses…"
                    : recover
                      ? "Kirim tautan pemulihan"
                      : update
                        ? invite
                          ? "Aktifkan dan masuk"
                          : "Simpan kata sandi baru"
                        : "Masuk ke ruang kerja"}
                  <ArrowRight size={17} aria-hidden="true" />
                </Button>
              </form>
              <div className="v2-login-security">
                <ShieldCheck size={16} aria-hidden="true" />
                <p>Akses khusus anggota tim yang telah diundang oleh admin.</p>
              </div>
              <Link href={recover || update ? loginPath : progressPath} className="v2-login-back">
                <ArrowLeft size={15} />
                {recover || update ? "Kembali ke halaman masuk" : "Lihat progres proyek"}
              </Link>
            </div>
            <footer className="v2-login-footer">
              <span>AJM Monitoring</span>
              <span>PO &amp; Project Workspace</span>
            </footer>
          </section>
          <ConstructionScene />
        </main>
      </div>
    </>
  );
}
