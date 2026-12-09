import ProgressRoomPage from "@/components/cobaadmin2/progress-room-page";
import type { Search } from "@/lib/domain";

export default function ProgressPreview({ searchParams }: { searchParams: Promise<Search> }) {
  return <ProgressRoomPage searchParams={searchParams} />;
}
