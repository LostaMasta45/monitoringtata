import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { AuthSessionMissingError, createClient } from "@supabase/supabase-js";
import type { AppDatabase } from "../lib/supabase/types/client";

const context = vi.hoisted(() => ({ db: undefined as unknown }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => context.db }));

const userId = "11111111-1111-4111-8111-111111111111";
let desiredRole: "admin" | "viewer";
let unavailable: boolean;
let requests: URL[];
let db: ReturnType<typeof createClient<AppDatabase>>;

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://audit.supabase.invalid");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-publishable-key");
  desiredRole = "admin";
  unavailable = false;
  requests = [];
  db = createClient<AppDatabase>("https://audit.supabase.invalid", "test-publishable-key", {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: async input => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
      requests.push(url);
      if (unavailable) return new Response(JSON.stringify({ code: "503", message: "Unavailable" }), { status: 503 });
      const allowed = url.pathname === "/rest/v1/workspace_members" &&
        url.searchParams.get("user_id") === `eq.${userId}` && url.searchParams.get("workspace.slug") === "eq.ajm";
      return new Response(JSON.stringify(allowed ? [{
        role: desiredRole,
        workspace: { id: "22222222-2222-4222-8222-222222222222", slug: "ajm", name: "AJM",
          public_viewer_enabled: true, public_show_finance: true, public_show_documents: false,
          workspace_revisions: { revision: 7 } },
      }] : []), { headers: { "Content-Type": "application/json" } });
    } },
  });
  vi.spyOn(db.auth, "getUser").mockResolvedValue({ data: { user: {
    id: userId, aud: "authenticated", email: "audit@example.invalid", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01",
  } }, error: null });
  context.db = db;
});

afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("workspace access after reducing database round trips", () => {
  it("denies unauthenticated requests before querying workspace data", async () => {
    vi.mocked(db.auth.getUser).mockResolvedValue({ data: { user: null }, error: new AuthSessionMissingError() });
    const { member } = await import("../lib/access");
    await expect(member("ajm")).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    expect(requests).toHaveLength(0);
  });

  it("allows the authorized admin and returns the rendered revision", async () => {
    const { member } = await import("../lib/access");
    const result = await member("ajm", true);
    expect(result).toMatchObject({ admin: true, role: "admin", workspace: { slug: "ajm", revision: 7 } });
    expect(requests).toHaveLength(1);
  });

  it("keeps viewers out of admin pages while allowing viewer access", async () => {
    desiredRole = "viewer";
    const { member } = await import("../lib/access");
    await expect(member("ajm", true)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(member("ajm")).resolves.toMatchObject({ admin: false, role: "viewer" });
  });

  it("does not reuse membership for another workspace", async () => {
    const { member } = await import("../lib/access");
    await expect(member("other-workspace")).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("reports service failure rather than authorizing or returning empty data", async () => {
    unavailable = true;
    const { member } = await import("../lib/access");
    vi.useFakeTimers();
    const assertion = expect(member("ajm")).rejects.toMatchObject({ code: "UNAVAILABLE" });
    await vi.runAllTimersAsync();
    await assertion;
  });
});
