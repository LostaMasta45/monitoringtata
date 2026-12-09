import type { CookieOptions, CookieOptionsWithName } from "@supabase/ssr";

const sharedHosts = new Set(["tatabersama.web.id", "www.tatabersama.web.id", "app.tatabersama.web.id"]);

export function sessionCookieScope(host: string): CookieOptions {
  const hostname = host.toLowerCase().split(":")[0];
  return sharedHosts.has(hostname)
    ? { domain: "tatabersama.web.id", path: "/", secure: true, sameSite: "lax" }
    : { path: "/", sameSite: "lax" };
}

export function authCookieOptions(host: string): CookieOptionsWithName {
  const scope = sessionCookieScope(host);
  // A separate name avoids old host-only cookies shadowing the shared session.
  // Localhost and Vercel preview hosts retain the default isolated cookie name.
  return scope.domain ? { ...scope, name: "sb-ajm-shared-auth" } : scope;
}
