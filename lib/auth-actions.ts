"use server";

import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { appOrigin, configured, limit } from "@/lib/access";
import { safeNext } from "@/lib/domain";
import { createClient } from "@/lib/supabase/server";

type AuthState = { message: string; ok?: boolean };

export async function submitAuth(_state: AuthState, form: FormData): Promise<AuthState> {
  if (!configured()) return { message: "Layanan masuk belum tersedia. Hubungi Admin." };
  const mode = z.enum(["login", "recover", "update"]).safeParse(form.get("mode"));
  const address = z.email().max(254).safeParse(form.get("email"));
  const password = z.string().min(mode.data === "update" ? 8 : 1).max(256).safeParse(form.get("password"));
  if (!mode.success || (mode.data !== "update" && !address.success) || (mode.data !== "recover" && !password.success)) {
    return { message: "Periksa email dan kata sandi. Kata sandi baru minimal 8 karakter." };
  }
  const db = await createClient();
  try {
    const request = await headers();
    const ip = request.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local";
    if (!(await limit("auth-ip", ip, 30)) || (address.data && !(await limit("auth-address", address.data.toLowerCase(), 8)))) {
      return { message: "Terlalu banyak permintaan. Coba lagi nanti." };
    }
    if (mode.data === "recover") {
      await db.auth.resetPasswordForEmail(address.data!, { redirectTo: appOrigin() + "/auth/callback?flow=recovery" });
      return { ok: true, message: "Jika akun terdaftar, kami akan mengirim tautan untuk mengatur ulang kata sandi." };
    }
    if (mode.data === "update") {
      const { error } = await db.auth.updateUser({ password: password.data! });
      if (error) return { message: "Tautan tidak berlaku atau kata sandi tidak dapat disimpan." };
    } else {
      const { error } = await db.auth.signInWithPassword({ email: address.data!, password: password.data! });
      if (error) return { message: "Email atau kata sandi tidak sesuai." };
    }
  } catch {
    return { message: "Layanan masuk belum tersedia. Coba lagi." };
  }

  let destination = safeNext(form.get("next"));
  if (destination === "/") {
    const { data } = await db.from("workspaces").select("slug").order("created_at").limit(1).maybeSingle();
    destination = data ? "/w/" + data.slug : "/access-denied";
  }

  const cookieStore = await cookies();
  cookieStore.set("ajm_dashboard_intro", "1", {
    path: "/",
    maxAge: 60,
    sameSite: "lax",
    httpOnly: false,
  });

  redirect(destination);
}

export async function logout() {
  if (configured()) await (await createClient()).auth.signOut({ scope: "local" });
  redirect("/login");
}
