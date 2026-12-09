import type { Search } from "@/lib/domain";
import { V3ProgressRoomDetail } from "@/components/cobaadmin3/progress-room-detail";

export const metadata = {
  title: "Detail Proyek Publik · AJM V3",
  robots: { index: false, follow: false },
};

export default function CobaAdmin3ProgressProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Search>;
}) {
  return (
    <V3ProgressRoomDetail
      params={params}
      searchParams={searchParams}
      basePath="/cobaadmin3/progress"
      loginPath="/cobaadmin3/login"
    />
  );
}
