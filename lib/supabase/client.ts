import { createBrowserClient } from "@supabase/ssr";
import type { AppDatabase } from "./types/client";
import { authCookieOptions } from "./cookie-options";

export function createClient() {
  return createBrowserClient<AppDatabase>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { cookieOptions: authCookieOptions(typeof window === "undefined" ? "" : window.location.hostname) },
  );
}
