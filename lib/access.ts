import "server-only";
import { cache } from "react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabase } from "@supabase/supabase-js";
import { notFound, redirect } from "next/navigation";
import { role, slugSchema, uuid, type Result } from "@/lib/domain";
import type { AppDatabase } from "@/lib/supabase/types/client";
import { primaryAdminPath } from "@/lib/admin-paths";

export class AccessError extends Error {
  constructor(public code: "UNAUTHENTICATED" | "FORBIDDEN" | "NOT_FOUND" | "UNAVAILABLE") {
    super(code);
  }
}

export function configured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

export const identity = cache(async () => {
  if (!configured()) throw new AccessError("UNAVAILABLE");
  const db = await createClient();
  // Verify JWT locally via cached JWKS first (~1ms) to avoid a redundant Auth HTTP round-trip per request.
  const claimsRes = await db.auth.getClaims();
  const claims = claimsRes.data?.claims;
  if (!claimsRes.error && claims && typeof claims.sub === "string" && claims.sub.length > 0) {
    const email = typeof claims.email === "string" ? claims.email : undefined;
    return { db, user: { id: claims.sub, email } };
  }
  const { data, error } = await db.auth.getUser();
  if (!data.user) {
    if (error && error.status && error.status >= 500) throw new AccessError("UNAVAILABLE");
    throw new AccessError("UNAUTHENTICATED");
  }
  return { db, user: { id: data.user.id, email: data.user.email } };
});

export type WorkspacePublicSettings = {
  public_viewer_enabled: boolean;
  public_show_finance: boolean;
  public_show_documents: boolean;
  public_settings_ready: boolean;
};

const workspaceMember = cache(async (slug: string) => {
  if (!slugSchema.safeParse(slug).success) throw new AccessError("NOT_FOUND");
  const { db, user } = await identity();
  let workspaceData: ({ id: string; slug: string; name: string; revision: number | null } & WorkspacePublicSettings) | null = null;
  let membershipRole: unknown;

  const full = await db
    .from("workspace_members")
    .select("role,workspace:workspaces!inner(id,slug,name,public_viewer_enabled,public_show_finance,public_show_documents,workspace_revisions(revision))")
    .eq("user_id", user.id)
    .eq("workspace.slug", slug)
    .maybeSingle();

  if (!full.error && full.data) {
    workspaceData = { ...full.data.workspace, revision: full.data.workspace.workspace_revisions?.revision ?? null, public_settings_ready: true };
    membershipRole = full.data.role;
  } else if (full.error && (full.error.code === "42703" || full.error.message.includes("public_viewer_enabled"))) {
    const basic = await db.from("workspace_members")
      .select("role,workspace:workspaces!inner(id,slug,name)")
      .eq("user_id", user.id).eq("workspace.slug", slug).maybeSingle();
    if (basic.error) throw new AccessError("UNAVAILABLE");
    if (basic.data) {
      workspaceData = {
        ...basic.data.workspace,
        public_viewer_enabled: true,
        public_show_finance: true,
        public_show_documents: false,
        public_settings_ready: false,
        revision: null,
      };
      membershipRole = basic.data.role;
    }
  } else if (full.error) {
    throw new AccessError("UNAVAILABLE");
  }

  if (!workspaceData) throw new AccessError("FORBIDDEN");

  const parsed = role.safeParse(membershipRole);
  if (!parsed.success) throw new AccessError("FORBIDDEN");
  return { db, user, workspace: workspaceData, role: parsed.data, admin: parsed.data === "admin" };
});
// Deduplicate the authorized lookup across layouts and admin pages per request.
export async function member(slug: string, admin = false) {
  const result = await workspaceMember(slug);
  if (admin && !result.admin) throw new AccessError("FORBIDDEN");
  return result;
}
export type Member = Awaited<ReturnType<typeof member>>;

export async function pageMember(slug: string, path: string, admin = false) {
  try {
    return await member(slug, admin);
  } catch (error) {
    if (error instanceof AccessError) {
      if (error.code === "UNAUTHENTICATED") redirect(new URL("/login?next=" + encodeURIComponent(primaryAdminPath(path)), siteOrigin()).toString());
      if (error.code === "FORBIDDEN") redirect("/access-denied");
      if (error.code === "NOT_FOUND") notFound();
    }
    throw error;
  }
}

export function privilegedClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) throw new AccessError("UNAVAILABLE");
  return createSupabase<AppDatabase>(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
}

const publicConfigSchema = z.object({
  id: uuid,
  slug: z.string(),
  name: z.string(),
  public_viewer_enabled: z.boolean(),
  public_show_finance: z.boolean(),
  public_show_documents: z.boolean(),
  revision: z.number().int().nonnegative(),
});
export type PublicWorkspaceConfig = z.infer<typeof publicConfigSchema>;

export const publicWorkspace = cache(async (slug?: string) => {
  if (slug !== undefined && !slugSchema.safeParse(slug).success) return { status: "NOT_FOUND" as const };
  const db = privilegedClient();
  const res = await db.rpc("public_workspace_config", { workspace_slug: slug ?? null });
  if (res.error) {
    if (res.error.code === "PGRST202" || res.error.code === "42883" || res.error.message.includes("public_workspace_config")) {
      return { status: "MIGRATION_PENDING" as const };
    }
    throw new AccessError("UNAVAILABLE");
  }
  if (!res.data) return { status: "NOT_FOUND" as const };
  const config = publicConfigSchema.parse(res.data);
  if (!config.public_viewer_enabled) return { status: "DISABLED" as const, workspace: config };
  return { status: "OK" as const, db, workspace: config };
});
export type PublicWorkspaceContext = Extract<Awaited<ReturnType<typeof publicWorkspace>>, { status: "OK" }>;

const messages: Record<string, string> = {
  UNAUTHENTICATED: "Masuk untuk melanjutkan.", FORBIDDEN: "Anda tidak memiliki akses.", NOT_FOUND: "Data tidak ditemukan.",
  UNAVAILABLE: "Layanan sedang tidak tersedia. Coba lagi.", VALIDATION: "Periksa kembali data yang dimasukkan.",
  DUPLICATE: "Nomor PO sudah digunakan di workspace ini.",
  CONFLICT: "Data baru saja diubah. Tinjau versi terbaru sebelum menyimpan.",
  LAST_ADMIN: "Workspace harus memiliki setidaknya satu Admin.",
  CORRECTION_REASON: "Isi alasan koreksi untuk perubahan ini.", NEXT_STAGE_ONLY: "Pilih tahap berikutnya, atau gunakan edit PO untuk pencatatan historis.",
  RUNNING_ONLY: "Progres hanya dapat diubah untuk PO Berjalan.", CONFIRM_STAGE: "Konfirmasi perubahan status.",
  FUTURE_DATE: "Tanggal aktual tidak boleh melebihi hari ini.", CONFIRM_ARCHIVE: "Konfirmasi tindakan arsip.",
  TOO_LARGE: "Ukuran file maksimal 10 MiB.", INVALID_FILE: "Pilih file PDF, PNG, JPEG, atau WebP yang valid.",
  REPORT_TOO_LARGE: "Laporan gambar terlalu panjang. Persempit filter atau gunakan PDF/CSV.",
  RATE_LIMIT: "Terlalu banyak permintaan. Coba lagi nanti.", EMPTY: "Tidak ada PO untuk diekspor.",
  MIGRATION_PENDING: "Migrasi database belum diterapkan di Supabase. Jalankan file migrasi public_viewer terlebih dahulu.",
  SERVER: "Permintaan gagal. Coba lagi.",
  EMAIL_DELIVERY: "Email undangan belum dapat dikirim. Konfigurasi pengirim email perlu diperiksa oleh Admin.",
  EMAIL_NOT_AUTHORIZED: "Pengirim email Supabase belum mendukung alamat ini. Hubungkan SMTP khusus agar undangan dapat dikirim ke email pengguna.",
  EMAIL_RATE_LIMIT: "Batas pengiriman email tercapai. Tunggu beberapa saat sebelum mengirim ulang.",
  MEMBER_EXISTS: "Email sudah menjadi anggota. Perubahan Admin atau Viewer dilakukan melalui daftar anggota.",
};

export function fail(code: string, fieldErrors?: Record<string, string[]>): Extract<Result<never>, {ok: false}> {
  return { ok: false, error: { code, message: messages[code] ?? messages.SERVER, fieldErrors, requestId: crypto.randomUUID() } };
}

export function dbFailure(error: { code: string; message: string }) {
  if (error.code.startsWith("PT") && error.message in messages) return fail(error.message);
  if (error.code === "PGRST202" || error.code === "42883") return fail("MIGRATION_PENDING");
  return fail(error.code === "23505" ? "DUPLICATE" : "SERVER");
}

export function handleError(error: unknown) {
  return fail(error instanceof AccessError ? error.code : "SERVER");
}

export function appOrigin() {
  const url = process.env.APP_URL;
  if (!url) throw new AccessError("UNAVAILABLE");
  return new URL(url).origin;
}

export function siteOrigin() {
  const url = new URL(appOrigin());
  if (url.hostname === "app.tatabersama.web.id") url.hostname = "tatabersama.web.id";
  return url.origin;
}

export async function limit(bucket: string, subject: string, ceiling: number) {
  const hashBytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(subject));
  const digest = Buffer.from(hashBytes).toString("hex");
  const { data, error } = await privilegedClient().rpc("consume_rate_limit", { bucket, subject: digest, ceiling });
  if (error) throw new AccessError("UNAVAILABLE");
  return data === true;
}
