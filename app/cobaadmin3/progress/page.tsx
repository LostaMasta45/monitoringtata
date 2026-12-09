import type { Search } from "@/lib/domain";
import { V3ProgressRoomPage } from "@/components/cobaadmin3/progress-room-page";

export const metadata = {
  title: "Portal Progres Publik · AJM V3",
  robots: { index: false, follow: false },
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
