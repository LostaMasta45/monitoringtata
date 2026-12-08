import { publicWorkspace } from "@/lib/access";

export async function GET(_request: Request, { params }: { params: Promise<{ workspace: string }> }) {
  const { workspace } = await params;
  const headers = { "Cache-Control": "public, max-age=5, stale-while-revalidate=15" };
  try {
    const ctx = await publicWorkspace(workspace);
    if (ctx.status !== "OK") {
      return Response.json({ ok: false, status: ctx.status }, { status: ctx.status === "DISABLED" ? 403 : 404, headers });
    }
    return Response.json(
      {
        ok: true,
        revision: ctx.workspace.revision,
        checkedAt: new Date().toISOString(),
      },
      { headers },
    );
  } catch {
    return Response.json({ ok: false }, { status: 503, headers });
  }
}
