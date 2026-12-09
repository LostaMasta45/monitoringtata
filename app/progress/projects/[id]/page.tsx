import ProgressRoomDetail from "@/components/cobaadmin2/progress-room-detail";
import type { Search } from "@/lib/domain";

export const metadata = { title: "Detail Progres PO" };

export default function ProgressDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  return <ProgressRoomDetail params={params} searchParams={searchParams} basePath="/progress" loginPath="/login" />;
}
