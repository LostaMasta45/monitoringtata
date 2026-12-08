import { WorkspaceShell } from "@/components/workspace-shell";
import { AccessError, member } from "@/lib/access";
import { getAdminNavSummary } from "@/lib/project-queries";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ workspace: string }>;
}) {
  const { workspace } = await params;
  let m;
  try {
    m = await member(workspace, false);
  } catch (error) {
    // The page handles the login redirect so the complete deep link survives.
    if (error instanceof AccessError && error.code === "UNAUTHENTICATED") return children;
    if (error instanceof AccessError && error.code === "FORBIDDEN") redirect("/access-denied");
    throw error;
  }

  const [cookieStore, navSummary, profileRes] = await Promise.all([
    cookies(),
    m.admin ? getAdminNavSummary(m) : Promise.resolve({ alarmCount: 0, criticalCount: 0, runningCount: 0, totalCount: 0 }),
    m.db.from("profiles").select("display_name").eq("id", m.user.id).maybeSingle(),
  ]);

  const cookie = m.admin ? cookieStore.get("ajm_sidebar_mode")?.value : undefined;
  const initialSidebarMode = cookie === "hidden" || cookie === "compact" ? cookie : "expanded";
  const displayName = profileRes.data?.display_name?.trim() || (m.user.email ? m.user.email.split("@")[0] : "Admin AJM");

  return (
    <WorkspaceShell
      slug={workspace}
      id={m.workspace.id}
      name={m.workspace.name}
      email={m.user.email ?? "Akun AJM"}
      displayName={displayName}
      admin={m.admin}
      initialSidebarMode={initialSidebarMode}
      navSummary={navSummary}
    >
      {children}
    </WorkspaceShell>
  );
}
