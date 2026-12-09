import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { appOrigin, configured } from "@/lib/access";
import { safeNext } from "@/lib/domain";

export async function GET(request: NextRequest) {
  const input = request.nextUrl.searchParams;
  const code = input.get("code");
  const token = input.get("token_hash");
  const type = input.get("type");
  const flow = input.get("flow");
  const origin = configured() ? appOrigin() : request.nextUrl.origin;
  if (!configured()) return NextResponse.redirect(new URL("/login?error=1", origin));
  const db = await createClient();
  const response =
    token && (type === "invite" || type === "recovery")
      ? await db.auth.verifyOtp({ token_hash: token, type })
      : code
        ? await db.auth.exchangeCodeForSession(code)
        : undefined;

  const passwordFlow = flow === "recovery" || flow === "invite" || type === "invite" || type === "recovery";
  let path = passwordFlow ? "/reset-password?error=expired&flow=" + (flow === "invite" || type === "invite" ? "invite" : "recovery") : "/login?error=1";
  if (passwordFlow) path += "&next=" + encodeURIComponent(safeNext(input.get("next")));
  let setDashboardIntro = false;
  if (response && !response.error) {
    if (flow === "recovery" || flow === "invite" || type === "invite" || type === "recovery") {
      const query = new URLSearchParams({ mode: "update", flow: flow === "invite" || type === "invite" ? "invite" : "recovery", next: safeNext(input.get("next")) });
      path = "/reset-password?" + query;
    } else {
      path = safeNext(input.get("next"));
      if (path === "/") {
        const { data } = await db.from("workspaces").select("slug").order("created_at").limit(1).maybeSingle();
        path = data ? "/w/" + data.slug : "/access-denied";
      }
      setDashboardIntro = path.startsWith("/w/");
    }
  }
  const redirectResponse = NextResponse.redirect(new URL(path, origin));
  if (setDashboardIntro) {
    redirectResponse.cookies.set("ajm_dashboard_intro", "1", {
      path: "/",
      maxAge: 60,
      sameSite: "lax",
      httpOnly: false,
    });
  }
  return redirectResponse;
}
