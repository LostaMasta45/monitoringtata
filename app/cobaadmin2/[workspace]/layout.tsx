import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AccessError, member } from "@/lib/access";
import { getAdminNavSummary, getProfile } from "@/lib/project-queries";
import { V2Shell } from "@/components/cobaadmin2/shell";

export default async function CobaAdmin2WorkspaceLayout({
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
    if (error instanceof AccessError && error.code === "UNAUTHENTICATED") return children;
    if (error instanceof AccessError && error.code === "FORBIDDEN") redirect("/access-denied");
    throw error;
  }

  const [cookieStore, navSummary, profileRes] = await Promise.all([
    cookies(),
    m.admin
      ? getAdminNavSummary(m)
      : Promise.resolve({ alarmCount: 0, criticalCount: 0, runningCount: 0, totalCount: 0 }),
    getProfile(m),
  ]);

  const showPostLoginIntro = m.admin && cookieStore.get("ajm_dashboard_intro")?.value === "1";
  const displayName =
    profileRes?.display_name?.trim() || (m.user.email ? m.user.email.split("@")[0] : "Admin AJM");

  return (
    <V2Shell
      slug={workspace}
      id={m.workspace.id}
      name={m.workspace.name}
      email={m.user.email ?? "admin@ajm-group.id"}
      displayName={displayName}
      admin={m.admin}
      revision={m.workspace.revision}
      showPostLoginIntro={showPostLoginIntro}
      navSummary={navSummary}
    >
      {children}
    </V2Shell>
  );
}
