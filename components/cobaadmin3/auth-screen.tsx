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
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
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
  const { resolvedTheme, setTheme } = useTheme();
  const [state, action, pending] = useActionState(submitAuth, { message: "" });
  const [visible, setVisible] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const bridge = useEmailAuthBridge(next);

  const recover = mode === "recover";
  const update = mode === "update";
  const mismatch = update && confirmation.length > 0 && confirmation !== password;
  const matched = update && confirmation.length > 0 && confirmation === password;
  const strength = passwordStrength(password);

  const heading = recover
    ? "Kembali terhubung."
    : update
      ? invite
        ? "Siapkan akses Anda."
        : "Kata sandi baru."
      : "Selamat datang kembali.";

  const mobileHeading = recover
    ? "Kembali terhubung."
    : update
      ? invite
        ? "Siapkan akses Anda."
        : "Kata sandi baru."
      : "Selamat datang.";

  const subtitle = recover
    ? "Masukkan alamat email terdaftar untuk menerima tautan pemulihan kata sandi."
    : update
      ? invite
        ? "Buat kata sandi baru untuk mengaktifkan akun undangan tim AJM."
        : "Buat kata sandi baru yang kuat untuk mengamankan akun Anda."
      : "Masuk ke ruang kerja monitoring PO, progres lapangan, dan penagihan.";

  const mobileSubtitle = recover
    ? "Masukkan email untuk menerima tautan pemulihan."
    : update
      ? invite
        ? "Buat kata sandi untuk mengaktifkan akun undangan."
        : "Buat kata sandi baru untuk mengamankan akun Anda."
      : "Kelola PO, progres lapangan, dan penagihan Anda.";

  const badgeText = recover
    ? "PEMULIHAN AKUN"
    : update
      ? invite
        ? "AKTIVASI UNDANGAN ADMIN"
        : "ATUR ULANG KATA SANDI"
      : "RUANG KERJA TIM AJM";

  const mobileCardBadge = recover
    ? "Pemulihan Akses Akun"
    : update
      ? invite
        ? "Undangan Admin Terverifikasi"
        : "Atur Ulang Kata Sandi"
      : "Masuk Workspace Admin";

  return (
    <main
      className="flex min-h-svh w-full flex-col lg:grid lg:grid-cols-12"
      data-auth-mode={mode}
      style={{ backgroundColor: "var(--v2-canvas)", color: "var(--v2-ink)" }}
    >
      {/* MOBILE CURVED CANOPY HEADER (< lg) — FigCraft M1 / M2 / M3 + Admin Mobile Light/Dark Style */}
      <header
        className="v3-curved-header px-5 pb-12 lg:hidden"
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

      {/* FORM COLUMN (Left on Desktop untouched, Interlocking Curved Sheet on Mobile) */}
      <section className="relative z-10 -mt-8 flex flex-1 flex-col px-4 pb-5 sm:px-6 lg:col-span-6 lg:mt-0 lg:justify-between lg:px-12 lg:py-8 xl:col-span-5 xl:px-14">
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

        {/* Main Auth Card — FigCraft M1_Card / M2_Card / M3_Card on Mobile, borderless on Desktop */}
        <div className="v3-mobile-sheet mx-auto w-full max-w-[440px] p-5 sm:p-6 lg:my-auto lg:p-0">
          {/* Mobile-only Card Badge Pill (M1_Bdg / M2_Bdg / M3_Bdg) */}
          <div className="lg:hidden">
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

          {/* Desktop Heading Block (>= lg — untouched) */}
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
              className="text-xs font-semibold tracking-[0.12em] uppercase"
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

          {/* Mobile-only Recover Info Callout (M3_Inf) */}
          {recover && (
            <div
              className="mt-3.5 flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-[12px] leading-relaxed lg:hidden"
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

          {/* Verified Email Pill (Update / Invite Mode — FigCraft M2_Ver) */}
          {update && email && (
            <div
              className="mt-3.5 flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 lg:mt-6 lg:border-transparent"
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

          {previewOnly && (
            <div
              className="mt-3 rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed"
              style={{ backgroundColor: "var(--v2-warn-bg)", color: "var(--v2-warn-txt)" }}
            >
              Mode pratinjau desain aktivasi undangan. Untuk menyimpan kata sandi sungguhan, buka halaman ini lewat tautan undangan email resmi.
            </div>
          )}

          <form action={action} className="mt-4 space-y-4 lg:mt-6" key={mode}>
            <input type="hidden" name="mode" value={mode} />
            <input type="hidden" name="next" value={next} />

            {!update && (
              <div className="space-y-1.5">
                <Label htmlFor="v3-email" className="text-xs font-semibold" style={{ color: "var(--v2-ink2)" }}>
                  {recover ? "Alamat email terdaftar" : "Alamat email"}
                </Label>
                <Input
                  id="v3-email"
                  name="email"
                  type="email"
                  placeholder="nama@perusahaan.com"
                  autoComplete="email"
                  maxLength={254}
                  required
                  className="v3-mobile-field h-11.5 rounded-[14px] px-4 text-sm lg:h-11 lg:rounded-2xl"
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
                    className="v3-mobile-field h-11.5 rounded-[14px] pr-11 pl-4 text-sm lg:h-11 lg:rounded-2xl"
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

                {/* Live 4-Bar Strength Meter for Invite / Password Update (M2_St1..4) */}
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
                <Label htmlFor="v3-password-confirm" className="text-xs font-semibold" style={{ color: "var(--v2-ink2)" }}>
                  Ulangi kata sandi baru
                </Label>
                <div className="relative">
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
                    className="v3-mobile-field h-11.5 rounded-[14px] pr-10 pl-4 text-sm lg:h-11 lg:rounded-2xl"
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
                  id="v3-password-match"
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

            {/* Mobile-only Live Encrypted Session Indicator (FigCraft M1_SD + M1_ST) */}
            {mode === "login" && (
              <div className="flex items-center gap-2 pt-0.5 text-[11.5px] lg:hidden" style={{ color: "var(--v2-ink3)" }}>
                <span className="size-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                <span>Sesi terenkripsi · Autentikasi Supabase</span>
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
              className="v2-teal-grad inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold text-white shadow-md transition-all hover:opacity-95 active:scale-[0.99] disabled:opacity-50 lg:rounded-full"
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

          {/* Mobile-only Recover Confirmation Hint (FigCraft M3_Ok) */}
          {recover && (
            <div
              className="mt-4 flex items-start gap-2.5 rounded-2xl border px-3.5 py-3 text-[11.5px] leading-relaxed lg:hidden"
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

          {/* Hairline Divider on Mobile (M1_Div) */}
          {!recover && (
            <div className="my-4 h-px w-full lg:hidden" style={{ backgroundColor: "var(--v2-divider)" }} />
          )}

          {/* Security Footer Box (M1_Sec / M2_Sec) */}
          {!recover && (
            <div
              className="v3-hero-inner flex items-start gap-2.5 border p-3.5 text-xs leading-relaxed lg:v2-tile lg:mt-5 lg:border-transparent"
              style={{ color: "var(--v2-ink3)", borderColor: "var(--v2-divider)" }}
            >
              <ShieldCheck className="mt-0.5 size-4 shrink-0" style={{ color: "var(--v2-accent)" }} />
              <p>
                {update
                  ? "Kata sandi dibuat oleh Anda dan tidak pernah dikirim melalui email."
                  : "Akses khusus anggota tim yang telah diundang oleh admin workspace AJM."}
              </p>
            </div>
          )}

          {/* Mobile-only Back to Login link inside Card for Recover & Update modes (M2_Bk / M3_Bk) */}
          {(recover || update) && (
            <div className="mt-4 text-center lg:hidden">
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

          {/* Desktop Footer Links (>= lg — untouched) */}
          <div className="mt-5 hidden flex-wrap items-center justify-between gap-2 text-xs lg:flex">
            <Link
              href={recover || update ? loginPath : progressPath}
              className="inline-flex items-center gap-1.5 font-semibold transition-opacity hover:opacity-80"
              style={{ color: "var(--v2-ink2)" }}
            >
              <ArrowLeft className="size-3.5" />
              {recover || update ? "Kembali ke halaman masuk" : "Lihat portal progres publik"}
            </Link>

            {mode === "login" && loginPath.startsWith("/cobaadmin3") && (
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

        {/* MOBILE STANDALONE PUBLIC PORTAL CARD (FigCraft M1_Pub / M3_Pub — < lg) */}
        {!update && (
          <Link
            href={progressPath}
            className="v2-card mx-auto mt-3.5 flex w-full max-w-[440px] items-center justify-between gap-3 px-4 py-3.5 transition-transform active:scale-[0.99] lg:hidden"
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

        {/* Mobile Subtle Footer Caption anchored cleanly at bottom (< lg) */}
        <div className="mx-auto mt-auto flex w-full max-w-[440px] flex-col items-center gap-1.5 pt-5 text-center text-[11.5px] lg:hidden">
          {mode === "login" && loginPath.startsWith("/cobaadmin3") && (
            <Link
              href="/cobaadmin3/reset-password?preview=invite"
              className="font-semibold"
              style={{ color: "var(--v2-accent-soft-txt)" }}
            >
              Pratinjau halaman undangan admin →
            </Link>
          )}
          <p style={{ color: "var(--v2-ink4)" }}>
            {recover
              ? "Pemulihan Akun · AJM Monitoring Workspace"
              : update
                ? "Aktivasi Akun Undangan · AJM Monitoring"
                : "AJM Monitoring · 4 Plant (MF, KF, HO, SB)"}
          </p>
        </div>

        <footer
          className="mt-8 hidden items-center justify-between text-xs lg:flex"
          style={{ color: "var(--v2-ink4)" }}
        >
          <span>AJM Monitoring</span>
          <span>PO &amp; Project Workspace · V3 Calm Teal</span>
        </footer>
      </section>

      {/* DESKTOP RIGHT OBSIDIAN SHOWCASE PANEL (>= lg) — D1 / D2 (100% untouched) */}
      <aside className="relative hidden overflow-hidden p-5 lg:col-span-6 lg:flex xl:col-span-7">
        <div
          className="v3-blueprint-grid relative flex w-full flex-col justify-between overflow-hidden rounded-[32px] p-10 text-white xl:p-12"
          style={{
            background:
              "radial-gradient(110% 90% at 86% 12%, rgba(20, 184, 166, 0.24) 0%, rgba(20, 184, 166, 0) 56%), linear-gradient(155deg, #11161C 0%, #151F29 52%, #0C1117 100%)",
          }}
        >
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-teal-200">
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
