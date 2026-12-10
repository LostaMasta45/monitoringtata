import type { Search } from "@/lib/domain";
import { V3ProgressRoomPage } from "@/components/cobaadmin3/progress-room-page";

export const metadata = {
  title: "Portal Progres Publik",
  description: "Pantau perkembangan pekerjaan, progres lapangan, target SLA, dan dokumen proyek AJM secara transparan.",
  robots: { index: true, follow: true },
};

export default function CobaAdmin3ProgressPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  return (
    <V3ProgressRoomPage
      searchParams={searchParams}
      basePath="/cobaadmin3/progress"
      loginPath="/cobaadmin3/login"
    />
  );
}
