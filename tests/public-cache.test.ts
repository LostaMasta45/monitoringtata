import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicWorkspaceContext } from "../lib/access";
import { readFilters } from "../lib/domain";

const stored = vi.hoisted(() => new Map<string, Promise<unknown>>());
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  unstable_cache: (read: () => Promise<unknown>, keys: string[]) => () => {
    const key = JSON.stringify(keys);
    if (!stored.has(key)) stored.set(key, read().catch(error => { stored.delete(key); throw error; }));
    return stored.get(key);
  },
}));

import { getPublicYears, listPublicProjects } from "../lib/project-queries";

function workspace(id = "workspace-a", revision = 1, finance = true) {
  const rpc = vi.fn(async (name: string) => ({
    data: name === "public_project_years" ? [2026] : { rows: [], totalCount: 0, subtotal: "0" }, error: null,
  }));
  const ctx = { db: { rpc }, workspace: {
    id, revision, public_show_finance: finance, public_show_documents: false,
  } } as unknown as PublicWorkspaceContext;
  return { ctx, rpc };
}

beforeEach(() => stored.clear());
afterEach(() => vi.unstubAllEnvs());

describe("public read cache boundaries", () => {
  it("reuses public reads only within the same workspace revision", async () => {
    const first = workspace();
    await getPublicYears(first.ctx);
    await getPublicYears(first.ctx);
    expect(first.rpc).toHaveBeenCalledTimes(1);
    const updated = workspace("workspace-a", 2);
    await getPublicYears(updated.ctx);
    expect(updated.rpc).toHaveBeenCalledTimes(1);
  });

  it("separates other workspaces and disclosure settings", async () => {
    const initial = workspace();
    const other = workspace("workspace-b");
    const restricted = workspace("workspace-a", 1, false);
    await getPublicYears(initial.ctx);
    await getPublicYears(other.ctx);
    await getPublicYears(restricted.ctx);
    expect(other.rpc).toHaveBeenCalledTimes(1);
    expect(restricted.rpc).toHaveBeenCalledTimes(1);
  });

  it("does not reuse a cloned workspace's cache across database environments", async () => {
    const first = workspace();
    const otherDatabase = workspace();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://first.supabase.invalid");
    await getPublicYears(first.ctx);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://second.supabase.invalid");
    await getPublicYears(otherDatabase.ctx);
    expect(otherDatabase.rpc).toHaveBeenCalledTimes(1);
  });

  it("keeps searches, later pages and full exports outside shared cache", async () => {
    const { ctx, rpc } = workspace();
    const filters = readFilters({ year: "all" });
    for (let i = 0; i < 2; i++) await listPublicProjects(ctx, { ...filters, q: "search" });
    for (let i = 0; i < 2; i++) await listPublicProjects(ctx, { ...filters, page: 2 });
    for (let i = 0; i < 2; i++) await listPublicProjects(ctx, filters, true);
    expect(rpc).toHaveBeenCalledTimes(6);
    for (let i = 0; i < 2; i++) await listPublicProjects(ctx, filters);
    expect(rpc).toHaveBeenCalledTimes(7);
  });

  it("does not keep backend failures as successful cached data", async () => {
    const { ctx, rpc } = workspace();
    rpc.mockResolvedValueOnce({ data: null, error: { message: "Unavailable" } } as never);
    await expect(getPublicYears(ctx)).rejects.toThrow("Pilihan tahun publik");
    await expect(getPublicYears(ctx)).resolves.toEqual([2026]);
    expect(rpc).toHaveBeenCalledTimes(2);
  });
});
